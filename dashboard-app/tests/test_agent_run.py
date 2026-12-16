"""The Orca entry point only calls the dashboard runner; it refuses without a job id."""

import importlib.util
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from fastapi.testclient import TestClient  # noqa: E402
import app as module  # noqa: E402
from routes import runs as run_routes  # noqa: E402

SCRIPT = Path(__file__).resolve().parent.parent / "scripts" / "agent_run.py"
spec = importlib.util.spec_from_file_location("agent_run", SCRIPT)
agent_run = importlib.util.module_from_spec(spec)
spec.loader.exec_module(agent_run)

CSRF = {"X-Requested-With": "XMLHttpRequest"}
FREE = [{"id": "opencode/some-model-free", "label": "x", "efforts": ["default"]}]
# The live catalogue can list account-billed models first; they must never be picked.
CATALOG = [{"id": "openai/gpt-6-sol", "label": "x", "efforts": ["default"]}, *FREE]


@pytest.fixture
def tmp_tracker(tmp_path, monkeypatch):
    from core import config

    jobs = tmp_path / "job-applications.yml"
    jobs.write_text(
        "active_applications:\n"
        "  - company: Acme\n"
        "    role: Support Engineer\n"
        "    status: new_lead\n",
        encoding="utf-8",
    )
    monkeypatch.setattr(config, "JOBS_FILE", jobs)
    return jobs


@pytest.fixture
def calls(monkeypatch):
    """Record dashboard calls instead of making HTTP requests."""
    seen = []

    def fake_call(method, path, body=None):
        seen.append((method, path, body))
        if path == "/api/skills/catalog":
            return {"provider_available": {"opencode": True}, "provider_models": {"opencode": CATALOG}}
        if method == "POST":
            return {"run": {"id": "r1", "label": "L", "status": "running", "model": "m", "output": None}}
        return {}

    monkeypatch.setattr(agent_run, "_call", fake_call)
    return seen


def _posted(calls):
    return next(body for method, path, body in calls if method == "POST")


def test_scout_posts_scout_scan_on_a_free_model(calls, capsys):
    assert agent_run.main(["scout"]) == 0
    assert _posted(calls) == {"skill": "scout-scan", "model": "opencode:opencode/some-model-free"}


def test_account_billed_model_is_refused_before_any_run(calls):
    with pytest.raises(SystemExit, match="not a free model"):
        agent_run.main(["scout", "--model", "openai/gpt-6-sol"])
    assert not [c for c in calls if c[0] == "POST"]


def test_job_reader_sends_job_id_and_url(calls, tmp_tracker):
    agent_run.main(["job-reader", "Acme", "Support Engineer", "https://example.com/job/1"])
    assert _posted(calls)["skill"] == "job-reader"
    assert _posted(calls)["input"] == "acme-support-engineer https://example.com/job/1"


def test_cv_tailor_sends_job_id(calls, tmp_tracker):
    agent_run.main(["cv-adapter", "tailor", "acme-support-engineer"])
    assert _posted(calls)["skill"] == "cv-tailor"
    assert _posted(calls)["input"] == "acme-support-engineer"


def test_underived_or_unknown_job_id_is_refused_before_any_run(calls, tmp_tracker):
    with pytest.raises(SystemExit, match="needs COMPANY ROLE URL"):
        agent_run.main(["job-reader", "acme-support-1"])
    with pytest.raises(SystemExit, match="not a job id"):
        agent_run.main(["job-reader", "Nope", "Role", "https://example.com/job/1"])
    with pytest.raises(SystemExit, match="not a job id"):
        agent_run.main(["job-reader", "--id", "nope-1", "https://example.com/job/1"])
    with pytest.raises(SystemExit, match="not a job id"):
        agent_run.main(["cv-adapter", "tailor", "nope-1"])
    assert calls == [c for c in calls if c[1] == "/api/skills/catalog"]


def test_wait_reads_the_final_status_from_runs_log_after_a_restart(calls, tmp_path, monkeypatch, capsys):
    log = tmp_path / "runs.log"
    log.write_text(json.dumps({"id": "r1", "status": "done", "exit_code": 0}) + "\n")
    monkeypatch.setattr(agent_run, "RUNS_LOG", log)
    monkeypatch.setattr(agent_run, "POLL_SECONDS", 0)
    seen = []

    def fake_call(method, path, body=None):
        seen.append(path)
        if path == "/api/skills/catalog":
            return {"provider_available": {"opencode": True}, "provider_models": {"opencode": CATALOG}}
        if method == "POST":
            return {"run": {"id": "r1", "label": "L", "status": "running", "model": "m", "output": None}}
        return {"runs": []}  # the dashboard restarted; memory is empty

    monkeypatch.setattr(agent_run, "_call", fake_call)
    assert agent_run.main(["scout", "--wait"]) == 0
    assert "done" in capsys.readouterr().out


def test_job_reader_refuses_without_job_id_or_url_before_any_call(calls):
    with pytest.raises(SystemExit) as exc:
        agent_run.main(["job-reader"])
    assert "Nothing ran." in str(exc.value.code)
    with pytest.raises(SystemExit):
        agent_run.main(["cv-adapter", "tailor"])
    assert calls == []


def test_forge_has_no_runner_and_calls_nothing(calls):
    with pytest.raises(SystemExit, match="no dashboard runner"):
        agent_run.main(["forge"])
    assert calls == []


def test_server_refuses_job_reader_without_input(monkeypatch):
    """The server-side gate holds even when a caller skips the wrapper."""
    monkeypatch.setattr(run_routes, "_load_opencode_models", lambda: (FREE, True, None))
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()
    with TestClient(module.app) as client:
        resp = client.post(
            "/api/skills/run",
            json={"skill": "job-reader", "model": "opencode:opencode/some-model-free"},
            headers=CSRF,
        )
    assert resp.status_code == 400
    assert "required" in resp.json()["error"]
    assert run_routes._RUNS == {}
