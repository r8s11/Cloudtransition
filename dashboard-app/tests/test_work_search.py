"""Weekly reports use explicit completed activities, never pipeline guesses."""
from datetime import date
from pathlib import Path
import sys

import pytest
import yaml
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import app as module
from core import config
from routes import runs as run_routes
from core import work_search as ws

CSRF = {"X-Requested-With": "XMLHttpRequest"}
ACTIVITY = {
    "id": "c03beb13-f1e8-4739-853c-a18c28d09528",
    "date": "2026-11-16",
    "activity_type": "Employer Contact",
    "description": "Submitted a job application",
    "position": "Support Engineer",
    "employer": "Example Employer",
    "address": "12 Example Street\nNew York, NY",
    "result": "Awaiting response",
}


def test_week_boundaries_and_missing_fields_do_not_infer_pipeline_work():
    rows = [dict(ACTIVITY, date=d, id=str(i)) for i, d in enumerate([
        "2026-11-15", "2026-11-16", "2026-11-22", "2026-11-23"
    ])]
    rows[1]["address"] = ""
    report = ws.report({"work_search_activities": rows, "active_applications": [
        {"status": "applied", "application_date": "2026-11-17"}
    ]}, date(2026, 11, 16))
    assert [r["date"] for r in report["activities"]] == ["2026-11-16", "2026-11-22"]
    assert report["end"] == "2026-11-22"
    assert report["activities"][0]["missing"] == ["Employer address"]
    assert "Employer address: Not recorded" in report["text"]
    assert "Date of Activity: 11/16/2026" in report["text"]
    assert "Claimant" not in report["text"]
    assert ws.report({}, date(2026, 12, 28))["end"] == "2027-01-03"


def test_upsert_preserves_other_sections_and_retry_does_not_duplicate():
    original = '# Keep this comment\nactive_applications:\n  - company: "Example" # inline note\n    role: Support\nstatistics: {}\n'
    saved = ws.save(original, ACTIVITY, today=date(2026, 11, 16))
    assert saved.startswith(original)
    updated = ws.save(saved, dict(ACTIVITY, result="Interview scheduled"), today=date(2026, 11, 16))
    assert updated.startswith(original)
    records = yaml.safe_load(updated)["work_search_activities"]
    assert len(records) == 1
    assert records[0]["result"] == "Interview scheduled"
    # An owned block in the middle must not consume the following section.
    middle = saved + '\nnext_section:\n  value: "untouched" # keep\n'
    edited = ws.save(middle, ACTIVITY, today=date(2026, 11, 16))
    assert edited.endswith('\nnext_section:\n  value: "untouched" # keep\n')


@pytest.mark.parametrize("changes", [
    {"date": "2026-02-30"}, {"date": "2026-11-17"}, {"date": "20261116"},
    {"id": "not-an-id"}, {"employer": " "}, {"description": "x" * 1001},
])
def test_invalid_completed_activity_is_rejected(changes):
    with pytest.raises(ValueError):
        ws.save("active_applications: []\n", dict(ACTIVITY, **changes), today=date(2026, 11, 16))


def test_endpoints_persist_edit_filter_and_reject_unsafe_writes(tmp_path, monkeypatch):
    target = tmp_path / "job-applications.yml"
    original = "# Keep\nactive_applications: []\n"
    target.write_text(original)
    monkeypatch.setattr(config, "JOBS_FILE", target)
    monkeypatch.setattr(run_routes, "_warm_skill_catalog", lambda: None)
    with TestClient(module.app) as client:
        assert client.post("/api/career/work-search", json=ACTIVITY).status_code == 403
        assert target.read_text() == original
        response = client.post("/api/career/work-search", headers=CSRF, json=ACTIVITY)
        assert response.status_code == 200, response.text
        assert client.post("/api/career/work-search", headers=CSRF, json=dict(ACTIVITY, result="Interview scheduled")).status_code == 200
        data = client.get("/api/career/work-search?start=2026-11-16").json()
        assert len(data["activities"]) == 1
        assert data["activities"][0]["result"] == "Interview scheduled"
        assert "Business / Employer name and address: Example Employer\n12 Example Street" in data["text"]
        assert client.get("/api/career/work-search?start=2026-11-23").json()["activities"] == []
        assert client.get("/api/career/work-search?start=2026-02-30").status_code == 422
        before = target.read_text()
        assert client.post("/api/career/work-search", headers=CSRF, json=dict(ACTIVITY, date="2099-01-01")).status_code == 400
        assert target.read_text() == before
        assert client.get("/").status_code == 200


def test_corrupt_ledger_is_not_overwritten():
    with pytest.raises(ValueError):
        ws.save("work_search_activities: not-a-list\n", ACTIVITY, today=date(2026, 11, 16))


def test_csv_week_escapes_commas_and_downloads(tmp_path, monkeypatch):
    import csv, io
    target = tmp_path / "job-applications.yml"
    rows = [dict(ACTIVITY, address="12 Example Street, Suite 4, New York, NY"),
            dict(ACTIVITY, id="2", date="2026-11-17", position="", address="", result='Said "maybe"')]
    target.write_text(yaml.safe_dump({"work_search_activities": rows}))
    monkeypatch.setattr(config, "JOBS_FILE", target)
    monkeypatch.setattr(run_routes, "_warm_skill_catalog", lambda: None)
    with TestClient(module.app) as client:
        response = client.get("/api/career/work-search.csv?start=2026-11-16")
    assert response.status_code == 200
    assert response.headers["content-disposition"] == 'attachment; filename="work-search-activities-2026-11-16.csv"'
    parsed = list(csv.reader(io.StringIO(response.text)))
    assert parsed[0] == ["Date of Activity", "Type of Activity", "Activity Description", "Position applied for",
                         "Business / Employer name and address", "Result of contact"]
    assert parsed[1][0] == "11/16/2026"
    assert parsed[1][4] == "Example Employer\n12 Example Street, Suite 4, New York, NY"
    assert parsed[2][3] == "Not recorded"
    assert parsed[2][4] == "Example Employer\nEmployer address: Not recorded"
    assert parsed[2][5] == 'Said "maybe"'


def test_one_bad_row_is_skipped_with_a_named_warning(tmp_path, monkeypatch):
    """Session 36: a `date: nope` row no longer hides every week or the CSV."""
    bad = dict(ACTIVITY, id="bad", date="nope", employer="Broken Row Inc")
    good = dict(ACTIVITY, date="2026-11-17")
    tracker = tmp_path / "job-applications.yml"
    tracker.write_text(yaml.safe_dump({ws.SECTION: [bad, good, "stray text"]}))
    monkeypatch.setattr(config, "JOBS_FILE", tracker)
    with TestClient(module.app) as client:
        week = client.get("/api/career/work-search?start=2026-11-16").json()
        csv = client.get("/api/career/work-search.csv?start=2026-11-16")
        # A save made without a known week start gets the Monday–Sunday week around its date.
        around = client.get("/api/career/work-search?around=2026-11-19").json()
    assert [a["date"] for a in week["activities"]] == ["2026-11-17"]
    assert any("Broken Row Inc" in w and "'nope'" in w for w in week["warnings"])
    assert any("entry 3" in w for w in week["warnings"])
    assert csv.status_code == 200 and "Example Employer" in csv.text
    assert (around["start"], around["end"]) == ("2026-11-16", "2026-11-22")


def test_week_offers_one_prefill_for_each_unlogged_application(tmp_path, monkeypatch):
    """Session 37: two applications, one logged activity -> one prefilled offer; nothing is written."""
    data = {
        "active_applications": [
            {"company": "Example Employer", "role": "Support Engineer", "status": "applied",
             "timeline": [{"date": "2026-11-17", "stage": "applied"}]},
            {"company": "Second Co", "role": "Help Desk", "status": "waiting",
             "timeline": [{"date": "2026-11-18", "stage": "applied"}]},
            {"company": "Last Week", "role": "Admin", "status": "applied",
             "timeline": [{"date": "2026-11-10", "stage": "applied"}]},
        ],
        ws.SECTION: [dict(ACTIVITY, date="2026-11-17")],
    }
    tracker = tmp_path / "job-applications.yml"
    tracker.write_text(yaml.safe_dump(data))
    before = tracker.read_bytes()
    monkeypatch.setattr(config, "JOBS_FILE", tracker)
    with TestClient(module.app) as client:
        week = client.get("/api/career/work-search?start=2026-11-16").json()
    assert (week["applied_count"], week["logged_count"]) == (2, 1)
    assert week["offers"] == [{"date": "2026-11-18", "employer": "Second Co", "position": "Help Desk"}]
    assert tracker.read_bytes() == before
