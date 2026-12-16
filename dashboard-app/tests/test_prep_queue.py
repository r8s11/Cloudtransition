"""Prep kit queue: starts after a rendered, recorded tailoring run; isolated from it; no CLI or network."""

import json
import subprocess
import sys
import threading
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import agents, config, cv_documents, prep_kit
from routes import runs

JID = "acme-it-support"
SECRET_PROMPT = "PROMPT with me@example.com and 212-555-0100"
PARENT_ARGV = ["claude", "-p", "tailor", "--model", "claude-haiku-5-5"]


@pytest.fixture
def env(tmp_path, monkeypatch):
    state = tmp_path / "workspace/agents"
    outputs = state / "cv-adapter/outputs"
    outputs.mkdir(parents=True)
    (state / "job-reader/outputs").mkdir(parents=True)
    sources = [outputs / "base-cv.json", outputs / f"tailored-{JID}.json", state / "job-reader/outputs" / f"{JID}.json"]
    for path in sources:
        path.write_text('{"keep": "me"}\n')
    for key, value in {"WORKSPACE": tmp_path, "RUNS_DIR": tmp_path / "runs", "RUNS_LOG": tmp_path / "runs.log"}.items():
        monkeypatch.setattr(config, key, value)
    monkeypatch.setattr(agents, "AGENT_STATE", state)
    monkeypatch.setattr(runs, "_RUNS", {})
    monkeypatch.setattr(runs.ai_usage, "refusal", lambda account: None)
    monkeypatch.setattr(cv_documents, "capture", lambda jid: {})
    monkeypatch.setattr(cv_documents, "render", lambda jid, launch, run_id: (True, "rendered"))
    monkeypatch.setattr(prep_kit, "prompt", lambda jid: SECRET_PROMPT)

    prep_done = threading.Event()
    log_run = runs._log_run

    def record(entry):
        log_run(entry)
        if entry["skill"] == "prep-kit" and entry["status"] != "running":
            prep_done.set()

    monkeypatch.setattr(runs, "_log_run", record)
    return sources, prep_done


def parent(provider="claude", model="claude-haiku-5-5", effort="default"):
    run_id = "parent1"
    entry = {"id": run_id, "skill": "cv-tailor", "label": "Tailor CV", "provider": provider, "model": model,
             "effort": effort, "status": "running", "started": "2026-11-29 09:00:00", "command": "x",
             "output": None, "duration": None, "preview": None}
    runs._RUNS[run_id] = entry
    return run_id, {"kind": "claude", "argv": list(PARENT_ARGV), "cv_documents": JID}


def prep_run():
    return next(r for r in runs._RUNS.values() if r["skill"] == "prep-kit")


def fake_cli(monkeypatch, raw, calls, gate=None):
    def execute(argv, **kwargs):
        calls.append((argv, kwargs))
        if argv == PARENT_ARGV:
            return subprocess.CompletedProcess(argv, 0, "tailored", "")
        if gate:
            assert gate.wait(5), "prep run was not released"
        return subprocess.CompletedProcess(argv, 0, raw, "")

    monkeypatch.setattr(runs.subprocess, "run", execute)
    monkeypatch.setattr(runs._BatchRun, "run", lambda self, argv, **kw: execute(argv, **kw))


def test_prep_queues_after_parent_done_without_waiting_for_model(env, monkeypatch):
    _, prep_done = env
    calls, published, gate = [], [], threading.Event()
    monkeypatch.setattr(prep_kit, "publish", lambda jid, raw: published.append((jid, raw)))
    fake_cli(monkeypatch, '{"pitch": "p"}', calls, gate)
    run_id, spec = parent()
    try:
        runs._execute_run(run_id, spec)  # returns while the prep model call is still blocked
        assert runs._RUNS[run_id]["status"] == "done"
        assert prep_run()["status"] == "running" and not published
    finally:
        gate.set()
    assert prep_done.wait(5)
    prep = prep_run()
    assert prep["status"] == "done" and prep["parent"] == run_id and published == [(JID, '{"pitch": "p"}')]
    argv, kwargs = calls[1]
    assert argv[argv.index("--tools") + 1] == "" and "--strict-mcp-config" in argv
    assert not any("Edit" in part or "Write" in part for part in argv)
    assert kwargs["input"] == SECRET_PROMPT
    assert SECRET_PROMPT not in " ".join(argv) and "example.com" not in prep["command"] and "prompt withheld" in prep["command"]
    assert "example.com" not in config.RUNS_LOG.read_text()
    log = [json.loads(line) for line in config.RUNS_LOG.read_text().splitlines()]
    assert [e["status"] for e in log if e["skill"] == "cv-tailor"] == ["done"]


def test_malformed_output_fails_prep_only_and_leaves_sources_untouched(env, monkeypatch):
    sources, prep_done = env
    before = [p.read_bytes() for p in sources]
    fake_cli(monkeypatch, "Sure! here you go me@example.com", [])  # real publish validates
    run_id, spec = parent()
    runs._execute_run(run_id, spec)
    assert prep_done.wait(5)
    assert runs._RUNS[run_id]["status"] == "done"
    prep = prep_run()
    assert prep["status"] == "failed" and "rejected" in prep["preview"] and "example.com" not in prep["preview"]
    assert prep_kit.load(JID) is None
    assert [p.read_bytes() for p in sources] == before


def test_prompt_failure_and_usage_refusal_are_recorded_and_isolated(env, monkeypatch):
    _, prep_done = env
    calls = []
    fake_cli(monkeypatch, "{}", calls)

    def broken(jid):
        raise ValueError("Job Reader output is missing or unreadable")

    monkeypatch.setattr(prep_kit, "prompt", broken)
    run_id, spec = parent()
    runs._execute_run(run_id, spec)
    assert prep_done.wait(5)
    assert runs._RUNS[run_id]["status"] == "done" and "Job Reader output" in prep_run()["preview"]
    assert [argv for argv, _ in calls] == [PARENT_ARGV]

    prep_done.clear()
    runs._RUNS.clear()
    monkeypatch.setattr(runs.ai_usage, "refusal", lambda account: "Claude usage exhausted; no request was sent.")
    run_id, spec = parent()
    runs._execute_run(run_id, spec)
    assert prep_done.wait(5)
    assert prep_run()["status"] == "failed" and "usage exhausted" in prep_run()["preview"]
    assert [argv for argv, _ in calls] == [PARENT_ARGV, PARENT_ARGV]


def test_queue_failure_never_changes_parent(env, monkeypatch):
    fake_cli(monkeypatch, "{}", [])

    def boom(jid, entry):
        raise OSError("runs.log is read-only")

    monkeypatch.setattr(runs, "_queue_prep_kit", boom)
    run_id, spec = parent()
    runs._execute_run(run_id, spec)
    assert runs._RUNS[run_id]["status"] == "done"


@pytest.mark.parametrize("render_ok, exit_code", [(False, 0), (True, 1)])
def test_no_prep_unless_render_succeeded_and_parent_done(env, monkeypatch, render_ok, exit_code):
    monkeypatch.setattr(cv_documents, "render", lambda jid, launch, run_id: (render_ok, "x"))
    monkeypatch.setattr(runs.subprocess, "run", lambda argv, **kw: subprocess.CompletedProcess(argv, exit_code, "", ""))
    monkeypatch.setattr(runs._BatchRun, "run", lambda self, argv, **kw: subprocess.CompletedProcess(argv, exit_code, "", ""))
    run_id, spec = parent()
    runs._execute_run(run_id, spec)
    assert all(r["skill"] != "prep-kit" for r in runs._RUNS.values())


def test_opencode_parent_still_uses_claude_default_model(env, monkeypatch):
    _, prep_done = env
    monkeypatch.setattr(prep_kit, "publish", lambda jid, raw: None)
    fake_cli(monkeypatch, "{}", [])
    run_id, spec = parent(provider="opencode", model="opencode/beam-free")
    runs._execute_run(run_id, spec)
    assert prep_done.wait(5)
    assert (prep_run()["provider"], prep_run()["model"]) == ("claude", runs.PREP_KIT_MODEL)
