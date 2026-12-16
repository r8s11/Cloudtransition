"""Night-gig track: its own scan, its own tracker rows, never in the IT counts."""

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
from core import agents, config  # noqa: E402
from core import interview_editor as ie  # noqa: E402
from core.interview_view import build_interview_view  # noqa: E402

CSRF = {"X-Requested-With": "XMLHttpRequest"}
TRACKER = """active_applications:
  - company: Acme
    role: IT Support
    status: applied
    priority: high
"""


def _scan(path: Path, jobs: list, mtime: float) -> None:
    path.write_text(json.dumps({"scan_id": path.stem, "jobs": jobs}))
    os.utime(path, (mtime, mtime))


@pytest.fixture
def outputs(tmp_path, monkeypatch):
    out = tmp_path / "workspace" / "agents" / "scout" / "outputs"
    out.mkdir(parents=True)
    monkeypatch.setattr(agents, "WORKSPACE", tmp_path)
    monkeypatch.setattr(agents, "SCOUT_OUTPUTS", out)
    return out


def test_gig_and_it_scans_never_read_each_other(outputs):
    # The gig file is newer, so a shared glob would pick it for the IT scan.
    _scan(outputs / "scan-2026-11-20.json", [{"title": "Helpdesk", "company": "A"}], 1_000)
    _scan(outputs / "gig-scan-2026-11-21.json", [{"title": "Barback", "company": "B", "track": "gig"}], 2_000)

    assert agents.load_latest_scan()["scan"]["scan_id"] == "scan-2026-11-20"
    gig = agents.load_latest_scan("gig-scan")
    assert gig["scan"]["scan_id"] == "gig-scan-2026-11-21"
    assert gig["files"]["json"] == "workspace/agents/scout/outputs/gig-scan-2026-11-21.json"


def test_missing_gig_scan_is_named(outputs):
    _scan(outputs / "scan-2026-11-20.json", [], 1_000)
    assert agents.load_latest_scan("gig-scan") == {"scan": None, "files": {}, "error": "No gig scan yet."}


def test_gig_leads_carry_track_shift_pay_and_commute():
    scan = {"jobs": [{"title": "Host", "company": "Bar", "pay": "$20/hr", "shift": "evening", "commute": "20 min"}]}
    [lead] = agents.scout_leads(scan, set(), gig=True)
    assert lead["track"] == "gig"
    assert lead["salary"] == "$20/hr"
    assert (lead["shift"], lead["commute"]) == ("evening", "20 min")
    assert "track" not in agents.scout_leads(scan, set())[0]


def test_gig_rows_stay_out_of_it_groups_and_counts():
    text = ie.add_application(TRACKER, company="Bar", role="Barback", status="applied", priority="high", track="gig")
    view = build_interview_view(yaml.safe_load(text))

    assert [r["company"] for r in view["interview_gigs"]] == ["Bar"]
    assert view["interview_gigs"][0]["track"] == "gig"
    for group in ("interview_active", "interview_leads", "interview_waiting"):
        assert all(r["track"] == "it" for r in view[group])
    counts = view["interview_counts"]
    assert (counts["tracked"], counts["waiting"], counts["high"], counts["gigs"]) == (1, 1, 1, 1)


def test_add_application_writes_track_only_for_gigs():
    gig = ie.add_application(TRACKER, company="Bar", role="Host", track="gig")
    assert yaml.safe_load(gig)["active_applications"][-1]["track"] == "gig"
    it = ie.add_application(TRACKER, company="Beta", role="Admin")
    assert "track" not in yaml.safe_load(it)["active_applications"][-1]
    with pytest.raises(ie.InterviewEditError):
        ie.add_application(TRACKER, company="Bar", role="Host", track="night")


def test_create_endpoint_accepts_gig_track(tmp_path, monkeypatch):
    target = tmp_path / "job-applications.yml"
    target.write_text(TRACKER)
    monkeypatch.setattr(config, "JOBS_FILE", target)
    with TestClient(module.app) as client:
        ok = client.post("/api/interviews/create", headers=CSRF, json={"company": "Bar", "role": "Busser", "track": "gig"})
        bad = client.post("/api/interviews/create", headers=CSRF, json={"company": "Bar", "role": "Host", "track": "x"})
    assert ok.status_code == 200, ok.text
    assert ok.json()["row"]["track"] == "gig"
    assert ok.json()["counts"]["gigs"] == 1
    assert bad.status_code == 400
    assert yaml.safe_load(target.read_text())["active_applications"][-1] == {
        "company": "Bar", "role": "Busser", "status": "new_lead", "priority": "medium", "track": "gig",
    }
