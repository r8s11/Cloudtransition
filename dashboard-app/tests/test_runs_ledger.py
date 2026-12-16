import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from fastapi.testclient import TestClient  # noqa: E402

import app as module  # noqa: E402
from core import config  # noqa: E402
from routes import runs as run_routes  # noqa: E402


def _event(rid, started, status, **extra):
    return json.dumps({"id": rid, "skill": "x", "label": "X", "started": started, "status": status, **extra})


def test_ledger_reads_json_lines_newest_first_after_memory_cleared(tmp_path, monkeypatch):
    log = tmp_path / "runs.log"
    log.write_text("\n".join([
        "2026-01-01 plain text line from the old format",
        _event("old", "2026-11-01 09:00:00", "running"),
        _event("old", "2026-11-01 09:00:00", "done", exit_code=0, output="dashboard-app/runs/old.txt"),
        _event("new", "2026-11-02 09:00:00", "failed", exit_code=1, cost=0.0012,
               effort="high", auto_reason="Claude at 92%, using Codex",
               output="dashboard-app/runs/auto #1.txt"),
        "[]",
    ]) + "\n")
    monkeypatch.setattr(config, "RUNS_LOG", log)
    monkeypatch.setattr(run_routes, "_RUNS", {})  # in-memory list gone: ledger must still show the log

    client = TestClient(module.app)
    data = client.get("/api/skills/runs/ledger").json()
    assert [r["id"] for r in data["runs"]] == ["new", "old"]
    assert data["runs"][1]["status"] == "done" and data["runs"][0]["cost"] == 0.0012
    assert data["runs"][0]["auto_reason"] == "Claude at 92%, using Codex"
    assert data["runs"][0]["effort"] == "high"
    assert data["runs"][1]["auto_reason"] is None and data["runs"][1]["effort"] is None
    page = client.get("/runs")
    assert page.status_code == 200 and "plain text" not in page.text and "$0.0012" in page.text
    assert "Claude at 92%, using Codex" in page.text and ">high</td>" in page.text
    assert '/reader?file=dashboard-app/runs/auto%20%231.txt' in page.text
    assert "/api/file?path=" not in page.text


def test_ledger_pages(tmp_path, monkeypatch):
    log = tmp_path / "runs.log"
    log.write_text("\n".join(_event(f"r{i}", f"2026-11-01 09:{i:02d}:00", "done") for i in range(30)))
    monkeypatch.setattr(config, "RUNS_LOG", log)
    second = run_routes.runs_ledger(page=2, per_page=25)
    assert (second["page"], second["pages"], second["total"]) == (2, 2, 30)
    assert [r["id"] for r in second["runs"]] == [f"r{i}" for i in range(4, -1, -1)]


@pytest.mark.parametrize(
    "body,expected",
    [
        ('{"usage":{"cost":0.0012}}', 0.0012),
        ('{"usage":{"cost":0}}', 0),
        ('{"usage":{"total_tokens":5}}', None),
        ('{"usage":{"cost":"0.01"}}', None),
        ('{"usage":{"cost":true}}', None),
        ('{"usage":{"cost":-1}}', None),
        ('{"usage":{"cost":1e999}}', None),
        ('not json', None),
    ],
)
def test_openrouter_cost_is_recorded_and_shown_in_ledger(tmp_path, monkeypatch, body, expected):
    root = tmp_path.resolve()
    monkeypatch.setattr(config, "WORKSPACE", root)
    monkeypatch.setattr(config, "RUNS_DIR", root / "runs")
    monkeypatch.setattr(config, "RUNS_LOG", root / "runs.log")
    monkeypatch.setenv("OPENROUTER_API_KEY", "fixture-key")
    run = {"id": "r1", "skill": "x", "label": "X", "status": "running", "started": "2026-12-01 12:00:00"}
    monkeypatch.setattr(run_routes, "_RUNS", {"r1": run})

    class Response:
        def __enter__(self):
            return self
        def __exit__(self, *args):
            return False
        def read(self):
            return body.encode()

    monkeypatch.setattr(run_routes.urllib.request, "urlopen", lambda *args, **kwargs: Response())
    run_routes._execute_run("r1", {"kind": "openrouter", "model": "fixture", "prompt": "fixture"})

    logged = json.loads((root / "runs.log").read_text())
    assert logged.get("cost") == expected
    ledger = TestClient(module.app).get("/api/skills/runs/ledger").json()
    assert ledger["runs"][0]["cost"] == expected
    page = TestClient(module.app).get("/runs").text
    assert (f'<td class="num">${expected}</td>' if expected is not None
            else '<td class="num">—</td>\n        <td><a href="/reader?file=') in page
