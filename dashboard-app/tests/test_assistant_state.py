"""GET /api/assistant/state: read-only live state for the bot/ assistant."""

from __future__ import annotations

import io
import json
import sys
import urllib.error
import urllib.request
from pathlib import Path

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import app as module  # noqa: E402
from core import config  # noqa: E402
from routes import runs as run_routes  # noqa: E402
from routes import calendar  # noqa: E402

SECRET = "sk-test-DO-NOT-LEAK-1234567890"  # canary; secret-scan: ignore
EMAIL = "recruiter@example.com"


@pytest.fixture()
def workspace(tmp_path, monkeypatch):
    for realm in config.REALMS:
        target = tmp_path / realm["file"]
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text("# Lane\n\n- [ ] open item\n- [x] done item\n", encoding="utf-8")
    (tmp_path / ".env").write_text(f"API_KEY={SECRET}\n", encoding="utf-8")
    (tmp_path / "token.json").write_text(json.dumps({"token": SECRET}), encoding="utf-8")
    (tmp_path / "runs.log").write_text(
        json.dumps(
            {
                "timestamp": "2026-11-16T12:00:00-05:00",
                "id": "r1",
                "skill": "scout-scan",
                "status": "done",
                "command": f"opencode run --key {SECRET}",
                "output": "/tmp/out",
                "preview": SECRET,
            }
        )
        + "\n",
        encoding="utf-8",
    )
    tracker = tmp_path / "interviews" / "job-applications.yml"
    tracker.parent.mkdir(parents=True, exist_ok=True)
    tracker.write_text(
        'active_applications:\n'
        '  - company: "Acme"\n    role: "Engineer"\n    status: "applied"\n'
        '    contacts:\n      - name: "R"\n        email: "%s"\n'
        '  - company: "Parked"\n    role: "Admin"\n    status: "waiting"\n'
        '  - company: "Fresh"\n    role: "Help"\n    status: "new_lead"\n'
        '  - company: "Gone"\n    role: "Desk"\n    status: "rejected"\n' % EMAIL,
        encoding="utf-8",
    )
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(config, "JOBS_FILE", tracker)
    monkeypatch.setattr(config, "RUNS_LOG", tmp_path / "runs.log")
    return tmp_path


def local_client(**kwargs):
    """A client that looks like a direct loopback caller (socket peer + Host)."""
    kwargs.setdefault("base_url", "http://127.0.0.1:8000")
    return TestClient(module.app, client=("127.0.0.1", 50000), **kwargs)


def fake_upstream(monkeypatch, payload=None, error=None):
    class Resp(io.BytesIO):
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

    def urlopen(url, timeout=None):
        if error:
            raise error
        return Resp(json.dumps(payload).encode())

    monkeypatch.setattr(urllib.request, "urlopen", urlopen)


def test_state_sections(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[{"id": "m1", "title": "T", "status": "queued", "priority": "high"}])
    with local_client() as client:
        r = client.get("/api/assistant/state")
    assert r.status_code == 200, r.text
    body = r.json()
    assert set(body) == {"generated_at", "tasks", "interviews", "runs", "missions"}
    tasks = body["tasks"]
    assert tasks["source"] and len(tasks["realms"]) == len(config.REALMS)
    assert all(row["open"] == 1 and row["done"] == 1 for row in tasks["realms"])
    interviews = body["interviews"]
    assert interviews["counts"]["tracked"] == 3
    assert interviews["counts"]["waiting"] == 2
    assert {row["company"] for row in interviews["rows"]} == {"Acme", "Parked", "Fresh", "Gone"}
    assert body["runs"]["recent"][0]["skill"] == "scout-scan"
    assert body["missions"]["rows"][0]["id"] == "m1"


def test_include_filter(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "interviews,runs"})
        assert set(r.json()) == {"generated_at", "interviews", "runs"}
        monkeypatch.setattr(
            calendar.calendar_service, "snapshot", lambda: {
                "agenda": {
                    "items": [{"title": f"Meeting {EMAIL}", "url": SECRET}],
                    "state": "ready", "updated": None,
                },
                "connection": {"account": EMAIL}, "config": {"secret": SECRET},
            }
        )
        r = client.get("/api/assistant/state", params={"include": "calendar"})
        assert r.json()["calendar"]["agenda"][0]["title"] == "Meeting [redacted]"
        assert SECRET not in r.text and EMAIL not in r.text
        monkeypatch.setattr(
            calendar.calendar_service,
            "snapshot",
            lambda: (_ for _ in ()).throw(RuntimeError("no consent")),
        )
        r = client.get("/api/assistant/state", params={"include": "calendar"})
        assert "unavailable" in r.json()["calendar"]


def test_missions_section(workspace, monkeypatch):
    fake_upstream(monkeypatch, error=urllib.error.URLError("down"))
    with local_client() as client:
        r = client.get("/api/assistant/state")
    assert r.status_code == 200
    body = r.json()
    assert "unavailable" in body["missions"]
    assert body["interviews"]["counts"]["tracked"] == 3


def test_runs_section(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    with run_routes._RUNS_LOCK:
        run_routes._RUNS["live1"] = {
            "id": "live1",
            "skill": "job-reader",
            "status": "running",
            "started": "2026-11-16T12:00:00-05:00",
            "model": None,
            "provider": "opencode",
            "command": SECRET,
        }
    try:
        with local_client() as client:
            r = client.get("/api/assistant/state", params={"include": "runs"})
        live = r.json()["runs"]["live"]
        assert live[0]["id"] == "live1" and live[0]["status"] == "running"
        assert "command" not in live[0]
    finally:
        with run_routes._RUNS_LOCK:
            run_routes._RUNS.pop("live1", None)


def test_unknown_include(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "secrets"})
    assert r.status_code == 400
    assert "secrets" in r.json()["error"]


def test_state_has_no_secrets(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    monkeypatch.setattr(calendar.calendar_service, "snapshot", lambda: {
        "agenda": {"items": [], "state": "empty", "updated": None},
    })
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "tasks,interviews,runs,missions,calendar"})
    text = r.text
    assert SECRET not in text
    assert EMAIL not in text
    assert '"command":' not in text and '"preview":' not in text and '"output":' not in text


def test_loopback_only_guard(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    url = "/api/assistant/state"
    with local_client() as ok:
        r = ok.get(url)
        assert r.status_code == 200
        assert r.headers["cache-control"] == "no-store"
        assert ok.get(url, headers={"Sec-Fetch-Site": "none"}).status_code == 200
        for host in ("localhost:8000", "[::1]:8000"):
            assert ok.get(url, headers={"Host": host}).status_code == 200, host
    refused = [
        # Tailnet/proxy hop: socket is loopback but Host and forwarding headers are not.
        {"Host": "roosevelts-macbook-air.tail9aa23.ts.net"},
        {"Host": "127.0.0.1.evil.example"},
        {"Host": "127.0.0.1:8000@evil.example"},
        {"X-Forwarded-For": "100.64.0.9"},
        {"X-Forwarded-Host": "127.0.0.1"},
        {"Forwarded": "for=100.64.0.9"},
        {"X-Real-Ip": "100.64.0.9"},
        {"Tailscale-User-Login": "me@example.com"},
        {"Origin": "http://evil.example"},
        {"Origin": "http://127.0.0.1:8000"},
        {"Sec-Fetch-Site": "cross-site"},
        {"Sec-Fetch-Site": "same-site"},
    ]
    with local_client() as client:
        for headers in refused:
            r = client.get(url, headers=headers)
            assert r.status_code == 403, headers
            assert r.headers["cache-control"] == "no-store"
            assert r.json() == {"error": "Loopback requests only"}
        # Refusal comes before include validation: no oracle for section names.
        assert client.get(url, params={"include": "secrets"}, headers={"Origin": "http://x"}).status_code == 403
    # Non-loopback socket peer (e.g. a tailnet address reaching uvicorn directly).
    for peer in ("100.64.0.9", "192.168.1.5", "testclient"):
        with TestClient(module.app, base_url="http://127.0.0.1:8000", client=(peer, 50000)) as client:
            assert client.get(url).status_code == 403, peer
    with TestClient(module.app) as client:  # default Host "testserver"
        assert client.get(url).status_code == 403
    with local_client() as client:
        assert client.get(url, params={"include": "secrets"}).headers["cache-control"] == "no-store"


def test_interview_free_text_is_scrubbed(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    long_tail = "x" * 500
    workspace.joinpath("interviews", "job-applications.yml").write_text(
        'active_applications:\n'
        '  - company: "Acme"\n    role: "Engineer"\n    status: "applied"\n'
        '    interview_notes: "private notes SECRETNOTE"\n'
        '    next_steps:\n'
        '      - task: "Mail %s or see https://x.example/p?token=abc  now %s"\n'
        '        date: "2026-11-20"\n' % (EMAIL, long_tail),
        encoding="utf-8",
    )
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "interviews"})
    row = r.json()["interviews"]["rows"][0]
    task = row["next_step"]["task"]
    assert row["next_step"]["date"] == "2026-11-20"
    assert EMAIL not in r.text and "token=abc" not in r.text and "SECRETNOTE" not in r.text
    assert "[redacted]" in task and len(task) <= 160
    assert set(row) == {"company", "role", "status", "status_label", "next_step", "overdue"}


def test_missions_response_is_bounded(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload={"not": "a list"})
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "missions"})
    assert "unavailable" in r.json()["missions"]
    fake_upstream(
        monkeypatch,
        payload=[{"id": i, "title": "t " + EMAIL, "status": "q", "priority": {"x": 1}, "extra": SECRET} for i in range(300)],
    )
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "missions"})
    rows = r.json()["missions"]["rows"]
    assert len(rows) == 100
    assert rows[0] == {"id": 0, "title": "t [redacted]", "status": "q", "priority": None}
    assert SECRET not in r.text and EMAIL not in r.text


def test_calendar_failure_hides_detail(workspace, monkeypatch):
    fake_upstream(monkeypatch, payload=[])
    monkeypatch.setattr(
        calendar.calendar_service, "snapshot", lambda: (_ for _ in ()).throw(RuntimeError(SECRET))
    )
    with local_client() as client:
        r = client.get("/api/assistant/state", params={"include": "calendar"})
    assert r.json()["calendar"] == {"unavailable": "RuntimeError"}
    assert SECRET not in r.text
