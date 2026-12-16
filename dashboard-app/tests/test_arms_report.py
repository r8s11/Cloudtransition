"""ARMS Overview projection: distinct states, counts and no raw evidence leaked."""

import json
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from core import arms_report

NOW = datetime(2026, 11, 27, 12, 0, tzinfo=timezone.utc)


def _write(tmp_path, body):
    p = tmp_path / "routines.json"
    p.write_text(body if isinstance(body, str) else json.dumps(body), encoding="utf-8")
    return p


def _report(age, statuses):
    items = [{"title": f"t{i}", "status": s, "message": "/secret/path", "evidence": ["/secret/path"]}
             for i, s in enumerate(statuses)]
    return {"checks": {"generated_at": (NOW - age).isoformat(), "items": items}}


def test_ok_counts_and_age(tmp_path):
    r = arms_report.load(_write(tmp_path, _report(timedelta(hours=3), ["pass", "warn", "warn", "fail"])), NOW)
    assert (r["state"], r["age"], r["warn"], r["fail"]) == ("ok", "3h ago", 2, 1)


def test_stale(tmp_path):
    assert arms_report.load(_write(tmp_path, _report(timedelta(days=9), ["pass"])), NOW)["state"] == "stale"


def test_missing_empty_malformed_are_distinct(tmp_path):
    states = {
        arms_report.load(tmp_path / "none.json", NOW)["state"],
        arms_report.load(_write(tmp_path, "  "), NOW)["state"],
        arms_report.load(_write(tmp_path, "{not json"), NOW)["state"],
        arms_report.load(_write(tmp_path, {"checks": {"generated_at": "bad", "items": []}}), NOW)["state"],
    }
    assert states == {"missing", "empty", "malformed"}


def test_projection_hides_paths_and_evidence(tmp_path):
    r = arms_report.load(_write(tmp_path, _report(timedelta(hours=1), ["warn"])), NOW)
    assert r["checks"] == [{"title": "t0", "status": "warn"}]
    assert "secret" not in json.dumps(r)


def test_invalid_text_or_title_is_not_exposed(tmp_path):
    path = tmp_path / "routines.json"
    path.write_bytes(b"\xff")
    assert arms_report.load(path, NOW)["state"] == "malformed"
    report = _report(timedelta(hours=1), ["warn"])
    report["checks"]["items"][0]["title"] = {"private": "/secret/path"}
    result = arms_report.load(_write(tmp_path, report), NOW)
    assert (result["state"], result["checks"]) == ("malformed", [])
