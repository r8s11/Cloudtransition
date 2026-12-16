"""Career tab: applications and outreach per day, the current streak and a 100-day grid.

Read-only and pure. A day's count is the distinct employers touched that day, from the
tracker's `applied` timeline entries (core/now.py) and its completed work-search
activities (core/work_search.py), so one application logged in both places counts once.
The daily target is routine.md's "N applications/day". Routine.md sets it for workdays
only, so a Saturday or Sunday below target neither breaks nor extends the streak, and
today counts only once it meets the target (the day is not over yet).
"""

from __future__ import annotations

from datetime import date, timedelta

from core import now, work_search

GRID_DAYS = 100


def daily_counts(jobs_data: dict) -> dict[date, int]:
    touched: dict[date, set[str]] = {}
    for key, days in now.application_log(jobs_data).items():
        company = key.split("|", 1)[0].strip().casefold()
        for day in days:
            touched.setdefault(day, set()).add(company or key)
    try:
        activities = work_search.records(jobs_data or {})
    except ValueError:
        activities = []  # malformed section: the work-search card reports it; count applications only
    for i, row in enumerate(activities):
        day = now._day(row.get("date"))
        if day:
            employer = str(row.get("employer") or "").strip().casefold()
            touched.setdefault(day, set()).add(employer or f"activity-{i}")
    return {day: len(names) for day, names in touched.items()}


def streak(counts: dict[date, int], target: int, today: date) -> int:
    """Consecutive met workdays ending today (or yesterday while today is still short)."""
    run, day = 0, today
    if counts.get(today, 0) < target:
        day -= timedelta(days=1)
    while True:
        met = counts.get(day, 0) >= target
        if met:
            run += 1
        elif day.weekday() < 5:
            return run
        day -= timedelta(days=1)
        if (today - day).days > 3660:  # a decade of met days: stop rather than loop forever
            return run


def build_outreach_view(jobs_data: dict, routine: dict, today: date) -> dict:
    target = now.goals(routine)[0]
    counts = daily_counts(jobs_data)
    start = today - timedelta(days=GRID_DAYS - 1)
    cells = []
    for offset in range(GRID_DAYS):
        day = start + timedelta(days=offset)
        n = counts.get(day, 0)
        level = "met" if n >= target else ("some" if n else ("rest" if day.weekday() >= 5 else "none"))
        cells.append({"date": day.isoformat(), "count": n, "level": level, "weekday": day.weekday()})
    return {
        "outreach": {
            "target": target,
            "streak": streak(counts, target, today),
            "today": counts.get(today, 0),
            "total": sum(c["count"] for c in cells),
            "lead_blanks": start.weekday(),  # grid columns are weeks starting Monday
            "cells": cells,
        }
    }
