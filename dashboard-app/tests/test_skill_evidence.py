"""Session 21: user-linked skill examples, shown beside matching requirements only."""

import json

from fastapi.testclient import TestClient

from core import config, skill_gaps
from routes.interviews import router
from fastapi import FastAPI

app = FastAPI()
app.include_router(router)
client = TestClient(app)


def test_linked_example_is_labeled_and_scoped_to_its_skill(tmp_path, monkeypatch):
    store = tmp_path / "skill-evidence.json"
    monkeypatch.setattr(config, "SKILL_EVIDENCE_FILE", store)
    r = client.post(
        "/api/interviews/skill-evidence",
        json={"skill": "Active Directory", "kind": "lab", "example": "Built a lab with two DCs"},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert r.status_code == 200, r.text
    assert r.json()["entry"]["kind"] == "lab"
    assert json.loads(store.read_text())["entries"][0]["skill"] == "Active Directory"

    linked = skill_gaps.load_skill_evidence()
    assert linked["active directory"][0]["kind"] == "lab"
    # A different skill sees nothing.
    assert "exchange" not in linked


def test_evidence_post_refuses_cross_site_and_empty_input(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SKILL_EVIDENCE_FILE", tmp_path / "skill-evidence.json")
    assert client.post("/api/interviews/skill-evidence", json={"skill": "X", "example": "y"}).status_code == 403
    r = client.post(
        "/api/interviews/skill-evidence",
        json={"skill": "X", "example": "  "},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert r.status_code == 400