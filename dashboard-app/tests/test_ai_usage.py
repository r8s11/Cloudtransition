"""Subscription usage reader and the run gate: no real CLI, Keychain or network."""

import sys
import urllib.error
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app as module
from core import ai_usage, config
from routes import runs as run_routes

CSRF = {"X-Requested-With": "XMLHttpRequest"}


def _windows(used):
    return [{"label": "7d", "used_percent": used, "resets_at": "2026-11-20T05:21:33+00:00"}]


def test_full_window_refuses_with_reset_time():
    acct = ai_usage._account("chatgpt", "ChatGPT", lambda: {"plan": "plus", "windows": _windows(100.0), "allowed": True})
    assert acct["available"] is False
    assert "7d window 100%" in acct["reason"] and "resets" in acct["reason"]


def test_service_says_limit_reached_even_below_100():
    acct = ai_usage._account("chatgpt", "ChatGPT", lambda: {"plan": "plus", "windows": _windows(40.0), "allowed": False})
    assert acct["available"] is False and acct["reason"]


def test_signed_out_and_unreachable_are_unavailable_not_crashes():
    def signed_out():
        raise LookupError("not signed in to the codex CLI with a ChatGPT account")

    acct = ai_usage._account("chatgpt", "ChatGPT", signed_out)
    assert acct["available"] is False and "not signed in" in acct["reason"]

    def unreachable():
        raise urllib.error.URLError("connection refused")

    acct = ai_usage._account("claude", "Claude", unreachable)
    assert acct["available"] is False and "usage unknown" in acct["reason"]


def test_available_account_has_no_reason():
    acct = ai_usage._account("claude", "Claude", lambda: {"plan": "pro", "windows": _windows(12.0), "allowed": True})
    assert acct["available"] is True and acct["reason"] is None


@pytest.mark.parametrize(
    "provider,model,expected",
    [
        ("claude", "sonnet", "claude"),
        ("codex", "gpt-x", "chatgpt"),
        ("opencode", "openai/gpt-x", "chatgpt"),
        ("opencode", "opencode/beam-free", None),
        ("openrouter", "vendor/x:free", None),
        (None, None, None),
    ],
)
def test_account_for(provider, model, expected):
    assert ai_usage.account_for(provider, model) == expected


@pytest.fixture
def gated(tmp_path, monkeypatch):
    """Run endpoint with local paths, no execution, and a stubbed usage payload."""
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(config, "RUNS_DIR", tmp_path / "runs")
    monkeypatch.setattr(config, "RUNS_LOG", tmp_path / "runs.log")
    monkeypatch.setattr(run_routes, "_execute_run", lambda *a: None)
    monkeypatch.setattr(run_routes, "_resolve_opencode_exe", lambda: "/fake/opencode")
    monkeypatch.setattr(
        run_routes, "_load_opencode_models",
        lambda: ([{"id": "opencode/beam-free", "efforts": ["default"]}, {"id": "openai/gpt-fixture", "efforts": ["default"]}], True, None),
    )
    monkeypatch.setattr(run_routes.forge_agents, "launch_definition", lambda agent: {"path": "x", "sha256": "x", "version": "x"})
    state = {"claude": True, "chatgpt": False}

    def fake_usage(force=False):
        return {
            "checked_at": "fixture",
            "accounts": [
                {"id": aid, "label": aid, "plan": None, "windows": _windows(0 if ok else 100),
                 "available": ok, "error": None, "reason": None if ok else f"{aid} usage limit reached"}
                for aid, ok in state.items()
            ],
        }

    monkeypatch.setattr(ai_usage, "usage", fake_usage)
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()
    yield state
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()


def test_claude_run_refused_when_account_full(gated):
    gated["claude"] = False
    with TestClient(module.app) as client:
        r = client.post("/api/skills/run", headers=CSRF, json={"skill": "plan-today", "model": "claude:claude-sonnet-5-5"})
        assert r.status_code == 429 and "usage limit" in r.json()["error"]
        assert client.get("/api/skills/runs").json()["runs"] == []
        assert not config.RUNS_LOG.exists()


def test_claude_run_starts_when_usage_left(gated):
    gated["claude"] = True
    with TestClient(module.app) as client:
        r = client.post("/api/skills/run", headers=CSRF, json={"skill": "plan-today", "model": "claude:claude-sonnet-5-5"})
        assert r.status_code == 200, r.text


def test_opencode_chatgpt_model_gated_free_model_not(gated):
    with TestClient(module.app) as client:
        paid = client.post("/api/skills/run", headers=CSRF, json={"skill": "scout-scan", "model": "opencode:openai/gpt-fixture"})
        assert paid.status_code == 429 and paid.json()["usage"] == "chatgpt"
        free = client.post("/api/skills/run", headers=CSRF, json={"skill": "scout-scan", "model": "opencode:opencode/beam-free"})
        assert free.status_code == 200, free.text


def test_usage_endpoint_serves_the_payload(gated):
    with TestClient(module.app) as client:
        data = client.get("/api/ai/usage").json()
        assert {a["id"] for a in data["accounts"]} == {"claude", "chatgpt"}
        assert data["accounts"][1]["available"] is False


def test_opencode_catalogue_includes_chatgpt_models_after_free(monkeypatch):
    monkeypatch.setattr(run_routes, "_resolve_opencode_exe", lambda: "/fake/opencode")

    class Proc:
        returncode = 0
        stdout = "openai/gpt-6-sol\nopencode-go/beam-free\nopencode/deepseek-v4.1-flash-free\nanthropic/claude-x\nopencode/opus-free\n"
        stderr = ""

    monkeypatch.setattr(run_routes.subprocess, "run", lambda *a, **k: Proc())
    models, ok, _reason = run_routes._load_opencode_models()
    assert ok
    assert [m["id"] for m in models] == [
        "opencode/deepseek-v4.1-flash-free", "opencode-go/beam-free", "openai/gpt-6-sol",
    ]
    assert "ChatGPT account" in models[-1]["label"]


def test_opencode_catalogue_can_use_warming_shared_service(monkeypatch, tmp_path):
    cli = tmp_path / "opencode"
    cli.write_text(
        "#!/bin/sh\n"
        'if [ "$2" = --standalone ] || [ ! -f started ]; then\n'
        "  touch started\n"
        "  echo 'ServiceUnavailableError: Location plugins did not finish activating' >&2\n"
        "  exit 1\n"
        "fi\n"
        "echo openai/gpt-6.2-sol\n"
    )
    cli.chmod(0o755)
    monkeypatch.setattr(run_routes.config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(run_routes, "_resolve_opencode_exe", lambda: str(cli))

    models, available, reason = run_routes._load_opencode_models()

    assert available, reason
    assert [model["id"] for model in models] == ["openai/gpt-6.2-sol"]


def test_claude_token_picks_freshest_profile_item(monkeypatch):
    dump = (
        '    "svce"<blob>="Claude Code-credentials"\n'
        '    "svce"<blob>="Claude Code-credentials-1a2b3c4d"\n'
        '    "svce"<blob>="Other"\n'
    )
    items = {
        "Claude Code-credentials": '{"claudeAiOauth": {"accessToken": "old", "expiresAt": 1}}',
        "Claude Code-credentials-1a2b3c4d": '{"claudeAiOauth": {"accessToken": "new", "expiresAt": 2}}',
    }

    def fake_security(*args):
        return dump if args[0] == "dump-keychain" else items.get(args[2], "")

    monkeypatch.setattr(ai_usage, "_security", fake_security)
    assert ai_usage._claude_oauth()["accessToken"] == "new"
