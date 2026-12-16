"""Session 19: the résumé actually sent is snapshotted, private, and per-application."""

import sys
from pathlib import Path

import pytest
import yaml
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import app as module  # noqa: E402
from core import agents, config, cv_documents  # noqa: E402

CSRF = {"X-Requested-With": "XMLHttpRequest"}
TRACKER = """active_applications:
  - company: Acme
    role: IT Support
    status: applied
  - company: Beta
    role: Help Desk
    status: applied
"""


@pytest.fixture
def env(tmp_path, monkeypatch):
    jobs = tmp_path / "job-applications.yml"
    jobs.write_text(TRACKER)
    monkeypatch.setattr(config, "JOBS_FILE", jobs)
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path / "workspace" / "agents")
    jid = agents.job_id("Acme", "IT Support")
    out = agents.AGENT_STATE / "cv-adapter" / "outputs"
    out.mkdir(parents=True)
    export = out / f"tailored-{jid}.pdf"
    export.write_bytes(b"PDF-ONE")
    return jobs, jid, export


def test_recorded_snapshot_survives_a_rerendered_export(env):
    jobs, jid, export = env
    with TestClient(module.app) as client:
        files = client.get("/api/interviews/sent-files", params={"company": "Acme", "role": "IT Support"})
        assert files.status_code == 200 and files.json()["files"][0]["format"] == "pdf"
        rec = client.post("/api/interviews/sent", headers=CSRF,
                          json={"company": "Acme", "role": "IT Support", "path": str(export)})
        assert rec.status_code == 200 and rec.json()["sent_resume"].startswith("workspace/agents/.cv-exports/sent/")
        export.write_bytes(b"PDF-TWO")  # the latest draft is rerendered
        got = client.get("/api/interviews/sent", params={"company": "Acme", "role": "IT Support"})
    assert got.status_code == 200 and got.content == b"PDF-ONE"
    row = next(a for a in yaml.safe_load(jobs.read_text())["active_applications"] if a["company"] == "Acme")
    assert row["sent_resume"].endswith(f"sent-{jid}.pdf")


def test_skipping_leaves_not_recorded_and_other_rows_get_nothing(env):
    jobs, jid, export = env
    with TestClient(module.app) as client:
        client.post("/api/interviews/sent", headers=CSRF,
                    json={"company": "Acme", "role": "IT Support", "path": str(export)})
        missing = client.get("/api/interviews/sent", params={"company": "Beta", "role": "Help Desk"})
        assert missing.status_code == 404 and "No sent résumé recorded" in missing.json()["error"]
        page = client.get("/").text
        beta = page[page.index('data-company="Beta"'):]
        assert "Not recorded. A download is not evidence of submission." in beta[:4000]


def test_only_this_rows_exports_can_be_recorded(env):
    jobs, jid, export = env
    with TestClient(module.app) as client:
        outside = client.post("/api/interviews/sent", headers=CSRF,
                              json={"company": "Acme", "role": "IT Support", "path": "/etc/hosts"})
        assert outside.status_code == 400
        other = client.post("/api/interviews/sent", headers=CSRF,
                            json={"company": "Beta", "role": "Help Desk", "path": str(export)})
        assert other.status_code == 400  # Acme's export is not Beta's
        assert client.post("/api/interviews/sent", json={"company": "Acme", "role": "IT Support", "path": str(export)}).status_code == 403


def test_snapshot_is_private_to_the_sent_route(env):
    jobs, jid, export = env
    with TestClient(module.app) as client:
        rec = client.post("/api/interviews/sent", headers=CSRF,
                          json={"company": "Acme", "role": "IT Support", "path": str(export)})
        rel = rec.json()["sent_resume"]
        assert client.get("/api/file", params={"path": rel}).status_code == 403
        assert client.get("/workspace-file/" + rel).status_code in (403, 404)
