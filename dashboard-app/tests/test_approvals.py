"""Today's Approvals inbox lists pending Email update proposals and survives a bad state file."""

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import email_updates as eu  # noqa: E402
from routes import pages  # noqa: E402

PENDING = {"id": "a1", "company": "Acme", "role": "Help Desk", "current": "applied", "proposed": "rejected",
           "matched": True, "evidence": {"date": "2026-11-28", "link": "https://mail.google.com/x"}}


def test_pending_proposals_listed(tmp_path, monkeypatch):
    path = tmp_path / "email-updates.json"
    path.write_text(json.dumps({"pending": [PENDING]}))
    monkeypatch.setattr(eu, "state_path", lambda: path)
    assert pages._approvals() == {"pending": [PENDING], "error": None}


def test_missing_or_broken_state(tmp_path, monkeypatch):
    path = tmp_path / "email-updates.json"
    monkeypatch.setattr(eu, "state_path", lambda: path)
    assert pages._approvals() == {"pending": [], "error": None}
    path.write_text("[]")
    got = pages._approvals()
    assert got["pending"] == [] and "not an email updates file" in got["error"]
