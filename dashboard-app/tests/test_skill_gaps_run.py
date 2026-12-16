import json
import subprocess
import sys
import threading
from datetime import datetime, timezone
from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import agents, config, skill_gaps
from routes import runs
from test_skill_gaps import post

CSRF = {"X-Requested-With": "XMLHttpRequest"}


@pytest.fixture
def workspace(tmp_path, monkeypatch):
    skills = tmp_path / "skills"
    skills.mkdir()
    tracker = tmp_path / "jobs.yml"
    tracker.write_text("active_applications: []\n")
    inventory = skills / "skills-inventory.yml"
    inventory.write_text("{}\n")
    agents_root = tmp_path / "workspace/agents"
    reader = agents_root / "job-reader"
    (reader / "outputs").mkdir(parents=True)
    (reader / "memory").mkdir()
    cv = agents_root / "cv-adapter/outputs/base-cv.json"
    cv.parent.mkdir(parents=True)
    cv.write_text("{}\n")
    for key, value in {"WORKSPACE": tmp_path, "SKILLS_FILE": inventory, "JOBS_FILE": tracker,
                       "RUNS_DIR": tmp_path / "runs", "RUNS_LOG": tmp_path / "runs.log"}.items():
        monkeypatch.setattr(config, key, value)
    monkeypatch.setattr(agents, "AGENT_STATE", agents_root)
    monkeypatch.setattr(runs, "_RUNS", {})
    return reader, skills / "job-skill-demand.generated.md", cv


def test_report_refresh_preserves_last_good_output_and_inputs(workspace, monkeypatch):
    reader, report, cv = workspace
    post(reader / "outputs", "acme-admin", "https://example.com/one", ["Intune"], preferred=["PowerShell"])
    post(reader / "outputs", "beta-admin", "https://example.com/path(a)", ["Intune"])
    reading = reader / "outputs" / "acme-admin.json"
    data = json.loads(reading.read_text())
    data["company"] = "<script>Acme & Co</script>"
    reading.write_text(json.dumps(data))
    sources = [config.SKILLS_FILE, cv, config.JOBS_FILE, reading]
    before = [path.read_bytes() for path in sources]

    skill_gaps.refresh_report(report)
    original = report.read_text()
    assert "| Intune | 2 | 0 | 0 |" in original
    assert "| PowerShell | 0 | 1 | 0 |" in original
    assert "https://example.com/path%28a%29" in original
    assert "<script>" not in original
    assert [path.read_bytes() for path in sources] == before

    def cannot_write(*args):
        raise OSError("simulated read-only volume")

    monkeypatch.setattr(skill_gaps, "_atomic_write", cannot_write)
    with pytest.raises(OSError):
        skill_gaps.refresh_report(report)
    assert report.read_text() == original
    assert [path.read_bytes() for path in sources] == before


def _publish(reader, jid, *, valid=True):
    run_id = f"reader-{jid}"
    staging = reader / "staging" / run_id
    staging.mkdir(parents=True)
    if valid:
        post(staging, jid, f"https://example.com/{jid}", ["Intune"])
    stamp = datetime(2026, 11, 21, tzinfo=timezone.utc)
    return runs._finish_job_reading(run_id, {"job_id": jid, "run_id": run_id, "url": f"https://example.com/{jid}"},
                                    {"body": "Read", "exit_code": 0, "status": "done"}, stamp, stamp)


def test_published_read_coalesces_with_manual_requests_even_after_failed_run(workspace, monkeypatch):
    reader, _, _ = workspace
    first_started, unblock, second_done = (threading.Event() for _ in range(3))
    specs = []
    log_run = runs._log_run

    def record(entry):
        log_run(entry)
        if entry["status"] == "done" and entry["skill"] == "skill-gaps":
            second_done.set()

    def execute(argv, **kwargs):
        specs.append((argv, kwargs["cwd"]))
        if len(specs) == 1:
            first_started.set()
            assert unblock.wait(5), "first run was not released"
            return subprocess.CompletedProcess(argv, 1, "", "report write failed")
        return subprocess.CompletedProcess(argv, 0, "report refreshed", "")

    monkeypatch.setattr(runs, "_log_run", record)
    monkeypatch.setattr(runs.subprocess, "run", execute)
    monkeypatch.setattr(runs._BatchRun, "run", lambda self, argv, **kw: execute(argv, **kw))
    app = FastAPI()
    app.include_router(runs.router)
    client = TestClient(app)
    body = {"skill": "skill-gaps"}
    assert client.post("/api/skills/run", json=body).status_code == 403
    assert client.post("/api/skills/run", headers=CSRF, json={**body, "model": "sonnet"}).status_code == 400
    assert _publish(reader, "fail-admin", valid=False)["status"] == "failed"
    assert client.get("/api/skills/runs").json()["runs"] == []

    try:
        assert _publish(reader, "acme-admin")["status"] == "done"
        assert first_started.wait(5), "Reader did not queue the local job"
        assert _publish(reader, "beta-admin")["status"] == "done"
        for _ in range(2):
            launch = client.post("/api/skills/run", headers=CSRF, json=body)
            assert launch.status_code == 200 and launch.json()["coalesced"] is True
    finally:
        unblock.set()
    assert second_done.wait(5), "fresh pass did not complete"
    events = client.get("/api/skills/runs").json()["runs"]
    assert [event["status"] for event in events] == ["done", "failed"]
    command = [sys.executable, "dashboard-app/scripts/skill_gaps.py"]
    assert specs == [(command, config.WORKSPACE)] * 2
    assert all(event["provider"] is None and event["model"] is None for event in events)
    assert (reader / "outputs" / "acme-admin.json").is_file()
    assert (reader / "outputs" / "beta-admin.json").is_file()
