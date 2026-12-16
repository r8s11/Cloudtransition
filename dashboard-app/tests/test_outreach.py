import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import outreach  # noqa: E402

ROUTINE = {"context": "", "rhythm": [{"what": "Job search: 2 applications/day", "notes": ""}]}
TODAY = date(2026, 11, 27)  # Friday


def _app(company, *days):
    return {"company": company, "role": "IT", "timeline": [{"stage": "applied", "date": d} for d in days]}


def _jobs(apps, activities=()):
    return {"active_applications": list(apps), "work_search_activities": list(activities)}


def test_weekday_with_zero_breaks_streak_and_shows_as_none():
    jobs = _jobs(
        [_app("A", "2026-11-23", "2026-11-25", "2026-11-26"), _app("B", "2026-11-23", "2026-11-25"), _app("C", "2026-11-27")],
        # Thursday's second contact comes from the work-search log; B on Wednesday is logged twice but counts once.
        [{"date": "2026-11-26", "employer": "D"}, {"date": "2026-11-25", "employer": "b"}],
    )
    view = outreach.build_outreach_view(jobs, ROUTINE, TODAY)["outreach"]
    assert view["target"] == 2
    assert view["today"] == 1
    assert view["streak"] == 2  # Wed + Thu; Tuesday's zero breaks it; Friday is still short
    by_day = {c["date"]: c for c in view["cells"]}
    assert by_day["2026-11-24"] == {"date": "2026-11-24", "count": 0, "level": "none", "weekday": 1}
    assert by_day["2026-11-25"]["count"] == 2 and by_day["2026-11-25"]["level"] == "met"
    assert by_day["2026-11-27"]["level"] == "some"
    assert len(view["cells"]) == 100 and view["cells"][-1]["date"] == TODAY.isoformat()


def test_weekend_gap_does_not_break_streak_and_today_counts_once_met():
    jobs = _jobs([_app(c, "2026-11-20", "2026-11-23", "2026-11-24") for c in ("A", "B")])
    view = outreach.build_outreach_view(jobs, ROUTINE, date(2026, 11, 24))["outreach"]
    assert view["streak"] == 3  # Fri 20, Mon 23, Tue 24 (today, met); Sat/Sun skipped
    assert {c["date"]: c["level"] for c in view["cells"]}["2026-11-21"] == "rest"


def test_malformed_work_search_section_still_counts_applications():
    jobs = {"active_applications": [_app("A", "2026-11-27"), _app("B", "2026-11-27")], "work_search_activities": "oops"}
    assert outreach.build_outreach_view(jobs, ROUTINE, TODAY)["outreach"]["streak"] == 1
