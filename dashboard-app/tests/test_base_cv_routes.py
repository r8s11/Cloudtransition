import json
import shutil
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app
from core import agents, config, master_resume, resume_export

CSRF = {"X-Requested-With": "XMLHttpRequest"}
FIXTURES = Path(__file__).parent / "fixtures/base_cv/resume"
DOCKER = {"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Docker", "to_building": False}


@pytest.fixture
def ws(tmp_path, monkeypatch):
    shutil.copytree(FIXTURES, tmp_path / "resume")
    (tmp_path / "agents/cv-adapter/outputs").mkdir(parents=True)
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path / "agents")
    exports = []

    def fake_export(md_text, stem, out_dir, *, publish=True):
        exports.append((stem, publish))
        return {"ok": True, "docx": None, "pdf": None, "pages": pages[0], "error": None}

    pages = [2]
    monkeypatch.setattr(resume_export, "export", fake_export)
    return tmp_path, exports, pages


def master_hash(root):
    return master_resume.content_hash((root / "resume/master.md").read_text(encoding="utf-8"))


def save(client, root, edit):
    return client.post("/api/base-cv/save", headers=CSRF, json={"base_hash": master_hash(root), "edit": edit})


def test_save_rebuilds_agent_copy_and_previews_every_resume(ws):
    root, _, _ = ws
    client = TestClient(app)
    assert client.post("/api/base-cv/save", json={"base_hash": master_hash(root), "edit": DOCKER}).status_code == 403
    response = save(client, root, DOCKER)
    assert response.status_code == 200, response.text
    body = response.json()
    assert "Bash, Docker; currently building: Python, Terraform" in (root / "resume/master.md").read_text()
    base = json.loads((root / "agents/cv-adapter/outputs/base-cv.json").read_text())
    assert body["rebuild"]["ok"] and base["source"]["sha256"] == body["hash"] == master_hash(root)
    previews = body["previews"]
    assert previews["systems-infra"]["status"] == "applicable" and previews["it-support-tech"]["row"] == "__new__"
    assert previews["devops-cloud"]["status"] == "missing" and "op" not in previews["systems-infra"]


def test_stale_and_invalid_saves_write_nothing(ws):
    root, _, _ = ws
    before = (root / "resume/master.md").read_bytes()
    client = TestClient(app)
    stale = client.post("/api/base-cv/save", headers=CSRF, json={"base_hash": "0" * 64, "edit": DOCKER})
    assert stale.status_code == 409
    bad = save(client, root, {"type": "skill_add", "category": "Nope", "item": "X", "building": False})
    assert bad.status_code == 400
    assert (root / "resume/master.md").read_bytes() == before


def test_apply_writes_one_resume_and_asks_before_three_pages(ws):
    root, exports, pages = ws
    client = TestClient(app)
    body = save(client, root, DOCKER).json()
    preview = body["previews"]["systems-infra"]
    support_before = (root / "resume/it-support-tech/resume-2026-10-it-support-tech.md").read_bytes()
    systems = root / "resume/systems-infra/resume-2026-10-systems-infra.md"
    request = {"variant": "systems-infra", "change": body["change"], "choice": {}, "variant_hash": preview["variant_hash"]}
    pages[0] = 3
    asked = client.post("/api/base-cv/apply", headers=CSRF, json=request)
    assert asked.json() == {"needs_confirmation": True, "pages": 3, "error": None}
    assert master_resume.content_hash(systems.read_text()) == preview["variant_hash"]
    applied = client.post("/api/base-cv/apply", headers=CSRF, json={**request, "confirm_pages": True})
    assert applied.status_code == 200 and applied.json()["ok"] and applied.json()["pages"] == 3
    assert "JavaScript, Git, Bash, Docker; currently building: Python" in systems.read_text()
    assert (root / "resume/it-support-tech/resume-2026-10-it-support-tech.md").read_bytes() == support_before
    assert exports[-1] == ("resume-2026-10-systems-infra", True)
    again = client.post("/api/base-cv/apply", headers=CSRF, json={**request, "confirm_pages": True})
    assert again.status_code == 409


def test_apply_refuses_forged_or_unchecked_changes(ws):
    root, _, _ = ws
    client = TestClient(app)
    body = save(client, root, DOCKER).json()
    systems = root / "resume/systems-infra/resume-2026-10-systems-infra.md"
    before = systems.read_bytes()
    forged = {**body["change"], "item": "Kubernetes"}
    response = client.post("/api/base-cv/apply", headers=CSRF, json={
        "variant": "systems-infra", "change": forged, "choice": {}, "variant_hash": body["previews"]["systems-infra"]["variant_hash"]})
    assert response.status_code == 422 and systems.read_bytes() == before
    assert client.post("/api/base-cv/apply", headers=CSRF, json={"variant": "../master", "change": body["change"],
                                                                 "variant_hash": "x"}).status_code == 400


def test_master_only_bullet_is_offered_nowhere(ws):
    root, _, _ = ws
    body = save(TestClient(app), root, {"type": "bullet_add", "role_key": "Desktop Support Engineer|Two Sigma|Feb 2026",
                                        "text": "Ran floor walks", "bold": False}).json()
    assert {p["status"] for p in body["previews"].values()} == {"not_offered", "missing"}
