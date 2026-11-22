import json
import sys
from pathlib import Path

import pytest
from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.utils import RendererState
from fastapi.responses import JSONResponse
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app
from core import agents, job_card
from routes import job_cards

CSRF = {"X-Requested-With": "XMLHttpRequest"}
JOB = {
    "job_id": "acme-it-support",
    "title": 'IT Support "Tier 2"',
    "company": "Acme",
    "source_url": "https://example.com/1",
    "responsibilities": ["Image laptops", "Run the queue", "Own AV", "Fourth item"],
    "required_skills": ["Intune"],
    "preferred_skills": [],
    "language_requirements": [],
}


@pytest.fixture
def state_dir(tmp_path, monkeypatch):
    out = tmp_path / "job-reader" / "outputs"
    out.mkdir(parents=True)
    (out / "acme-it-support.json").write_text(json.dumps(JOB))
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path)
    return tmp_path


def _action(name, jid="acme-it-support", surface=None):
    return {"version": "1.0", "action": {
        "name": name, "surfaceId": surface or job_card.surface_id(jid), "sourceComponentId": "btn",
        "timestamp": "2026-11-22T12:00:00Z", "context": {"jobId": jid}}}


def _renderer():
    return RendererState([BasicCatalog(ProtocolVersion.V1_0)])


def test_card_is_valid_a2ui_and_keeps_posting_text_in_the_data_model(state_dir):
    body = TestClient(app).get("/api/jobs/acme-it-support/a2ui").json()
    [message] = body["messages"]
    renderer = _renderer()
    renderer.apply(message)
    renderer.check_topology([job_card.surface_id("acme-it-support")])
    surface = message["createSurface"]
    assert surface["dataModel"]["title"] == 'IT Support "Tier 2"'
    assert surface["dataModel"]["sections"][0]["items"] == ["Image laptops", "Run the queue", "Own AV"]
    assert "Tier 2" not in json.dumps(surface["components"])
    events = {c["action"]["event"]["name"] for c in surface["components"] if c["component"] == "Button"}
    assert events == {job_card.TAILOR, job_card.SKIP}


@pytest.mark.parametrize("jid", ["missing-job", "Bad_Id"])
def test_unknown_or_invalid_job_is_rejected(state_dir, jid):
    assert TestClient(app).get(f"/api/jobs/{jid}/a2ui").status_code in (400, 404)


def test_skip_deletes_the_surface(state_dir):
    client = TestClient(app)
    created = client.get("/api/jobs/acme-it-support/a2ui").json()["messages"]
    replies = client.post("/api/jobs/a2ui", headers=CSRF, json=_action(job_card.SKIP)).json()["messages"]
    renderer = _renderer()
    renderer.apply(created + replies)
    assert replies == [{"version": "1.0", "deleteSurface": {"surfaceId": "job-acme-it-support"}}]


def test_tailor_starts_cv_tailor_and_reports_status(state_dir, monkeypatch):
    started = []

    def fake_run(req, x_requested_with=""):
        started.append((req.skill, req.input, x_requested_with))
        return JSONResponse({"ok": True, "run": {"id": "abc123"}})

    monkeypatch.setattr(job_cards.run_routes, "api_skill_run", fake_run)
    client = TestClient(app)
    created = client.get("/api/jobs/acme-it-support/a2ui").json()["messages"]
    replies = client.post("/api/jobs/a2ui", headers=CSRF, json=_action(job_card.TAILOR)).json()["messages"]
    _renderer().apply(created + replies)
    assert started == [("cv-tailor", "acme-it-support", "XMLHttpRequest")]
    assert replies[0]["updateDataModel"]["path"] == "/status"
    assert "abc123" in replies[0]["updateDataModel"]["value"]


def test_tailor_failure_is_shown_not_raised(state_dir, monkeypatch):
    monkeypatch.setattr(job_cards.run_routes, "api_skill_run",
                        lambda req, x_requested_with="": JSONResponse({"error": "Already running"}, status_code=409))
    replies = TestClient(app).post("/api/jobs/a2ui", headers=CSRF, json=_action(job_card.TAILOR)).json()["messages"]
    assert replies[0]["updateDataModel"]["value"] == "CV Adapter not started: Already running"


@pytest.mark.parametrize("payload,status", [
    (_action(job_card.SKIP, surface="job-other"), 400),  # context and surface disagree
    (_action("delete_everything"), 422),
    ({"version": "1.0", "action": {"name": "skip_job"}}, 400),
    (_action(job_card.SKIP, jid="../etc"), 400),
])
def test_bad_actions_are_rejected(state_dir, payload, status):
    assert TestClient(app).post("/api/jobs/a2ui", headers=CSRF, json=payload).status_code == status


def test_action_requires_csrf_header(state_dir):
    assert TestClient(app).post("/api/jobs/a2ui", json=_action(job_card.SKIP)).status_code == 403
