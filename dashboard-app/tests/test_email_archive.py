"""No Gmail/provider calls: the archive fixture exercises the actual staging query."""

import json
import sqlite3
import sys
from datetime import datetime, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from core import config, email_archive
from fastapi.testclient import TestClient
from app import app


def test_stage_scopes_archive_to_recent_gmail_for_open_applications(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    now = datetime.now(timezone.utc).isoformat()
    with sqlite3.connect(tmp_path / "kb.sqlite") as db:
        db.executescript("""
            CREATE TABLE ingest_state(source TEXT, key TEXT, watermark TEXT);
            CREATE TABLE docs(id INTEGER PRIMARY KEY, source TEXT, kind TEXT, source_id TEXT,
                              ts TEXT, content TEXT, metadata TEXT);
            CREATE VIRTUAL TABLE docs_fts USING fts5(content);
        """)
        db.execute("INSERT INTO ingest_state VALUES ('gmail', 'last_success', ?)", (json.dumps(now),))
        for index, (source, ts, text) in enumerate([
            ("gmail", now, f"From: recruiter@example.org\nDate: {now}\nSubject: Interview\nAcme Robotics wants an interview."),
            ("gmail", now, "An unrelated personal note"),
            ("gmail", "2020-01-01", "Acme Robotics old thread"),
            ("claude", now, "Acme Robotics unrelated conversation"),
            ("gmail", now, "Closed Ltd rejection"),
        ], 1):
            db.execute("INSERT INTO docs VALUES (?, ?, 'raw', ?, ?, ?, '{}')", (index, source, f"ab{index}", ts, text))
            db.execute("INSERT INTO docs_fts (rowid, content) VALUES (?, ?)", (index, text))
    count, _ = email_archive.stage(tmp_path, [
        {"company": "Acme Robotics", "role": "Analyst", "status": "applied"},
        {"company": "Closed Ltd", "role": "Associate", "status": "rejected"},
    ], None)
    data = json.loads((tmp_path / "input.json").read_text())
    assert count == 1
    assert list(data["threads"]) == ["https://mail.google.com/mail/u/0/#all/ab1"]
    assert "wants an interview" in next(iter(data["threads"].values()))
    assert [row["role"] for row in data["applications"]] == ["Analyst"]
    evidence = {
        "link": "https://mail.google.com/mail/u/0/#all/ab1", "date": now[:10],
        "from": "recruiter@example.org", "subject": "Interview", "quote": "wants an interview",
    }
    assert email_archive.has_evidence(data, evidence)
    assert not email_archive.has_evidence(data, {**evidence, "quote": "An offer was made"})


def test_email_check_refuses_without_explicit_permission_before_provider_lookup():
    response = TestClient(app).post(
        "/api/skills/run", json={"skill": "email-check", "model": "opencode:some-model"},
        headers={"X-Requested-With": "XMLHttpRequest"},
    )
    assert response.status_code == 403
    assert "Gmail excerpts" in response.json()["error"]
