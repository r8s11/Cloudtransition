"""Auto engine pick: Claude first, then Codex, by usage left; refuse when neither has room."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

import app as module  # noqa: E402
from core import ai_usage, config  # noqa: E402
from routes import runs as run_routes  # noqa: E402

CSRF = {"X-Requested-With": "XMLHttpRequest"}


@pytest.fixture
def usage(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(config, "RUNS_DIR", tmp_path / "runs")
    monkeypatch.setattr(config, "RUNS_LOG", tmp_path / "runs.log")
    monkeypatch.setattr(run_routes, "_execute_run", lambda *a: None)
    monkeypatch.setattr(run_routes, "_load_codex_models", lambda: ([{"id": "gpt-fixture", "efforts": ["low", "high"]}], True, None))
    state = {"claude": 40, "chatgpt": 10}

    def fake_usage(force=False):
        return {"checked_at": "fixture", "accounts": [
            {"id": aid, "label": {"claude": "Claude", "chatgpt": "ChatGPT"}[aid], "plan": None,
             "windows": [{"label": "5h", "used_percent": pct, "resets_at": None}],
             "available": pct < 100, "error": None, "reason": None}
            for aid, pct in state.items()
        ]}

    monkeypatch.setattr(ai_usage, "usage", fake_usage)
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()
    yield state
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()


def test_both_free_uses_claude(usage):
    model, reason = run_routes._auto_pick(config.SKILL_RUNNERS["plan-today"])
    assert model == "claude:claude-sonnet-5-5"
    assert reason == "Claude at 40%; using Claude."


def test_claude_full_falls_back_to_codex_and_run_starts(usage):
    usage["claude"] = 100
    with TestClient(module.app) as client:
        preview = client.get("/api/skills/auto", params={"skill": "ui-ux-review"}).json()
        assert preview == {"model": "codex:gpt-fixture", "reason": "Claude at 100%, ChatGPT at 10%; using ChatGPT (Codex)."}
        r = client.post("/api/skills/run", headers=CSRF, json={"skill": "ui-ux-review", "model": "auto"})
    assert r.status_code == 200, r.text
    run = r.json()["run"]
    assert (run["provider"], run["model"], run["effort"]) == ("codex", "gpt-fixture", "low")
    assert run["auto_reason"].startswith("Claude at 100%")


def test_both_full_refuses_with_reason_and_records_nothing(usage):
    usage.update(claude=100, chatgpt=100)
    with TestClient(module.app) as client:
        r = client.post("/api/skills/run", headers=CSRF, json={"skill": "ui-ux-review", "model": "auto"})
        assert r.status_code == 429
        assert r.json()["error"] == "Claude at 100% and ChatGPT at 100%; no account has room, so no request was sent."
        assert client.get("/api/skills/runs").json()["runs"] == []
    assert not config.RUNS_LOG.exists()


def test_manual_pick_ignores_auto(usage):
    usage["claude"] = 100
    with TestClient(module.app) as client:
        r = client.post("/api/skills/run", headers=CSRF, json={"skill": "ui-ux-review", "model": "codex:gpt-fixture", "effort": "high"})
    assert r.status_code == 200, r.text
    assert "auto_reason" not in r.json()["run"]
