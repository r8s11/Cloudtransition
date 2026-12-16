"""Motion Director admission: invalid or duplicate requests start no process, and the
validated fixture reaches the existing worker with the selected model."""

import sys
import threading
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from core import config  # noqa: E402
from routes import motion as motion_routes  # noqa: E402
from routes import runs as run_routes  # noqa: E402


def prod(**changes):
    base = {
        "mode": "storyboard",
        "brief": "Launch the winter city campaign.",
        "template": "brand-intro",
        "duration": 30,
        "ratio": "9:16",
        "references": [],
        "assets": ["mark-red"],
    }
    base.update(changes)
    return base


class _InlineThread:
    def __init__(self, target=None, args=(), daemon=None, **kwargs):
        self._target, self._args = target, args

    def start(self):
        self._target(*self._args)


@pytest.fixture(autouse=True)
def _env(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(config, "RUNS_LOG", tmp_path / "runs.log")
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()
    yield
    with run_routes._RUNS_LOCK:
        run_routes._RUNS.clear()


def _capture(monkeypatch):
    captured = []
    monkeypatch.setattr(run_routes, "_execute_run", lambda run_id, spec: captured.append((run_id, spec)))
    monkeypatch.setattr(threading, "Thread", _InlineThread)
    monkeypatch.setattr(run_routes.ai_usage, "account_for", lambda provider, model: None)
    return captured


def test_invalid_production_starts_no_process(monkeypatch):
    captured = _capture(monkeypatch)
    resp = motion_routes.api_motion_production(
        motion_routes.ProductionRequest(production=prod(brief="  ")), x_requested_with="XMLHttpRequest"
    )
    assert resp.status_code == 400
    assert captured == []


def test_missing_file_sharing_consent_starts_no_process(monkeypatch):
    captured = _capture(monkeypatch)
    resp = motion_routes.api_motion_production(
        motion_routes.ProductionRequest(production=prod(references=["a-ref"]), file_sharing_consent=False),
        x_requested_with="XMLHttpRequest",
    )
    assert resp.status_code == 403
    assert captured == []


def test_valid_production_reaches_worker_with_selected_model(monkeypatch):
    captured = _capture(monkeypatch)
    resp = motion_routes.api_motion_production(
        motion_routes.ProductionRequest(production=prod(), model="claude:claude-sonnet-5-5"),
        x_requested_with="XMLHttpRequest",
    )
    assert resp.status_code == 200
    assert len(captured) == 1
    _run_id, spec = captured[0]
    argv = spec["argv"]
    assert argv[argv.index("--model") + 1] == "claude-sonnet-5-5"
    # The validated fixture (the attempt) reaches the worker via the prompt.
    assert "/attempts/" in argv[2]
    assert "brand-intro" in argv[2] or "productions/" in argv[2]


def test_duplicate_admission_starts_no_second_process(monkeypatch):
    captured = _capture(monkeypatch)
    req = motion_routes.ProductionRequest(production=prod(), model="claude:claude-sonnet-5-5")
    assert motion_routes.api_motion_production(req, x_requested_with="XMLHttpRequest").status_code == 200
    # The first run is still marked running (the worker is stubbed); a second
    # submit is refused and starts no second process.
    assert motion_routes.api_motion_production(req, x_requested_with="XMLHttpRequest").status_code == 409
    assert len(captured) == 1
