"""Run cards must say truthfully what a run spends."""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from routes import runs as run_routes  # noqa: E402
from core import config  # noqa: E402


def calls_jev(cfg: dict) -> bool:
    return any(str(arg).endswith("_jev.py") for arg in cfg.get("argv", []))


def test_a_shell_runner_that_bills_jev_is_never_tagged_no_model():
    jev_runners = [sid for sid, cfg in config.SKILL_RUNNERS.items() if calls_jev(cfg)]
    assert jev_runners, "triage-inbox runs triage_jev.py; the fixture for this test is gone"
    for sid in jev_runners:
        assert run_routes.runner_engine(config.SKILL_RUNNERS[sid])["tier"] == "api", sid


def test_tier_follows_what_the_runner_executes():
    for sid, cfg in config.SKILL_RUNNERS.items():
        tier = run_routes.runner_engine(cfg)["tier"]
        if calls_jev(cfg):
            continue
        assert tier == ("local" if cfg["kind"] == "shell" else "model"), sid


def test_money_path_requires_ideas_and_fills_prompt(monkeypatch):
    from fastapi.testclient import TestClient
    import app as module
    from core import config
    from routes import runs as run_routes

    cfg = config.SKILL_RUNNERS["money-path"]
    assert "[your ideas]" not in cfg["prompt"] and "{input}" in cfg["prompt"]
    monkeypatch.setattr(run_routes, "_warm_skill_catalog", lambda: None)
    monkeypatch.setattr(run_routes, "_execute_run", lambda *a, **k: (_ for _ in ()).throw(AssertionError("ran")))
    with TestClient(module.app) as client:
        response = client.post("/api/skills/run", headers={"X-Requested-With": "XMLHttpRequest"},
                               json={"skill": "money-path", "input": "   "})
    assert response.status_code == 400
    assert response.json()["error"] == "Your ideas is required"


def test_every_runner_default_model_is_allowed():
    """A card's default model must be one its provider accepts, or the card starts blocked."""
    from core import config
    from routes import runs as run_routes

    for sid, cfg in config.SKILL_RUNNERS.items():
        if cfg["kind"] == "claude":
            assert cfg.get("model", run_routes.DEFAULT_CLAUDE_MODEL) in run_routes.ALLOWED_MODELS, sid
    assert run_routes.DEFAULT_CLAUDE_MODEL in run_routes.ALLOWED_MODELS
