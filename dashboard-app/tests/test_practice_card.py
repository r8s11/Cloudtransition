"""Today Practice card: newest eligible kit, answered skipping, and append-only answer saves."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import app as module  # noqa: E402
from core import agents, config, prep_kit  # noqa: E402
from core.interview_view import build_interview_view  # noqa: E402
from datetime import date  # noqa: E402

CSRF = {"X-Requested-With": "XMLHttpRequest"}
PITCH = " ".join(["word"] * 150)


def kit(*questions):
    return {"pitch": PITCH, "questions": list(questions)}


QS = ["How do you triage?", "Describe an Intune rollout.", "Tell me about a hard ticket."]
TRACKER = """active_applications:
  - company: Acme
    role: IT Support
    status: applied
    notes: Human job-fit note.
    interview_notes: |
      Earlier note.
  - company: Beta
    role: Help Desk
    status: applied
  - company: Gamma
    role: Closed Role
    status: rejected
"""


@pytest.fixture
def env(tmp_path, monkeypatch):
    jobs = tmp_path / "job-applications.yml"
    jobs.write_text(TRACKER)
    monkeypatch.setattr(config, "JOBS_FILE", jobs)
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path)
    out = tmp_path / "cv-adapter" / "outputs"
    out.mkdir(parents=True)
    return jobs, out


def put(out, jid, data, mtime):
    path = out / f"prep-{jid}.json"
    path.write_text(json.dumps(data))
    os.utime(path, (mtime, mtime))


def rows(jobs):
    return build_interview_view(yaml.safe_load(jobs.read_text()), date.today())["interview_rows"]


def notes(jobs):
    return yaml.safe_load(jobs.read_text())["active_applications"][0]["interview_notes"]


def test_missing_kit_gives_no_card(env):
    jobs, _ = env
    assert prep_kit.practice_card(rows(jobs)) is None


def test_newest_eligible_kit_wins_and_skips_closed_untracked_and_invalid(env):
    jobs, out = env
    put(out, "acme-it-support", kit(*QS), 100)
    put(out, "beta-help-desk", kit(*QS), 200)
    put(out, "gamma-closed-role", kit(*QS), 300)  # closed row
    put(out, "nobody-nothing", kit(*QS), 400)  # untracked
    card = prep_kit.practice_card(rows(jobs))
    assert (card["company"], card["questions"]) == ("Beta", QS)
    (out / "prep-beta-help-desk.json").write_text("{bad")  # newest is invalid: fall back to next
    assert prep_kit.practice_card(rows(jobs))["company"] == "Acme"


def test_answered_questions_are_dropped_and_fully_answered_kit_is_skipped(env):
    jobs, out = env
    put(out, "acme-it-support", kit(*QS), 100)
    put(out, "beta-help-desk", kit(*QS), 200)
    text = jobs.read_text().replace(
        "  - company: Beta\n    role: Help Desk\n    status: applied\n",
        "  - company: Beta\n    role: Help Desk\n    status: applied\n    interview_notes: |\n"
        + "".join(f"      Practice Q: {q}\n      A: x\n" for q in QS),
    )
    jobs.write_text(text)
    card = prep_kit.practice_card(rows(jobs))
    assert card["company"] == "Acme"
    assert card["notes"] == "Earlier note."
    jobs.write_text(text.replace("      Earlier note.\n", f"      Earlier note.\n      Practice Q: {QS[0]}\n      A: y\n"))
    assert prep_kit.practice_card(rows(jobs))["company"] == "Acme"
    assert prep_kit.practice_card(rows(jobs))["questions"] == QS[1:]


def test_save_appends_preserves_notes_and_rejects_stale(env):
    jobs, _ = env
    body = {"company": "Acme", "role": "IT Support", "field": "interview_notes", "append": True}
    with TestClient(module.app) as client:
        first = client.post("/api/interviews/text", headers=CSRF, json={
            **body, "text": f"Practice Q: {QS[0]}\nA: Triage first.", "expected": "Earlier note."})
        assert first.status_code == 200, first.text
        stored = notes(jobs).strip("\n")
        assert stored == f"Earlier note.\n\nPractice Q: {QS[0]}\nA: Triage first."
        # Second tab still holds the old notes: refused, nothing lost or duplicated.
        stale = client.post("/api/interviews/text", headers=CSRF, json={
            **body, "text": f"Practice Q: {QS[0]}\nA: dup", "expected": "Earlier note."})
        assert stale.status_code == 409
        second = client.post("/api/interviews/text", headers=CSRF, json={
            **body, "text": f"Practice Q: {QS[1]}\nA: Imaged.", "expected": first.json()["row"]["notes"].strip("\n")})
        assert second.status_code == 200
    assert notes(jobs).strip("\n").count("Practice Q:") == 2
    assert yaml.safe_load(jobs.read_text())["active_applications"][0]["notes"] == "Human job-fit note."


def test_plain_text_post_still_replaces(env):
    jobs, _ = env
    r = TestClient(module.app).post("/api/interviews/text", headers=CSRF, json={
        "company": "Acme", "role": "IT Support", "field": "interview_notes", "text": "new"})
    assert r.status_code == 200 and notes(jobs).strip() == "new"


def test_today_page_renders_card_only_with_a_kit(env):
    jobs, out = env
    client = TestClient(module.app)
    assert "data-practice-form" not in client.get("/").text
    put(out, "acme-it-support", kit(*QS), 100)
    html = client.get("/").text
    assert "data-practice-form" in html and QS[0] in html


def test_full_notes_stop_the_kit_with_a_clear_message(env):
    """Session 40: at the notes cap the card says so and never repeats a question it cannot save."""
    from core.interview_editor import MAX_TEXT

    jobs, out = env
    jobs.write_text(TRACKER.replace("      Earlier note.\n", "      " + "x" * (MAX_TEXT - 60) + "\n", 1))
    put(out, agents.job_id("Acme", "IT Support"), kit(*QS), 2000)
    rows = build_interview_view(yaml.safe_load(jobs.read_text()), date.today())["interview_rows"]
    card = prep_kit.practice_card(rows)
    assert card["capped"] is True and "full" in card["message"] and "questions" not in card
    with TestClient(module.app) as client:
        html = client.get("/").text
    assert "are full, so no more practice answers fit" in html and 'data-practice-form' not in html


def test_unverified_and_outdated_kits_are_labelled(env):
    jobs, out = env
    put(out, agents.job_id("Beta", "Help Desk"), kit(*QS), 2000)  # written before sources were recorded
    rows = build_interview_view(yaml.safe_load(jobs.read_text()), date.today())["interview_rows"]
    assert prep_kit.practice_card(rows)["state"] == "unverified"
    put(out, agents.job_id("Beta", "Help Desk"), {**kit(*QS), "sources": {"reading_sha256": "old", "tailored_sha256": None}}, 2000)
    assert prep_kit.practice_card(rows)["state"] == "outdated"
    with TestClient(module.app) as client:
        assert "Out of date" in client.get("/").text
