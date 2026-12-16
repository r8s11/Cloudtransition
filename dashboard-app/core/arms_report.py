"""Read-only projection of the ARMS routines report for the Overview card.

Reads tools/arms/data/routines.json from disk only: no scheduler, model or network call.
Exposes counts, age and check title/status; never paths, messages or evidence.
"""

import json
from datetime import datetime, timedelta
from pathlib import Path

from core import config

REPORT = config.WORKSPACE / "tools" / "arms" / "data" / "routines.json"
STALE_AFTER = timedelta(days=8)  # ARMS runs weekly (Friday); a missed run shows as stale.
_STATUSES = ("pass", "warn", "fail", "unknown")


def _age(delta: timedelta) -> str:
    secs = max(int(delta.total_seconds()), 0)
    for size, unit in ((86400, "d"), (3600, "h"), (60, "m")):
        if secs >= size:
            return f"{secs // size}{unit} ago"
    return "just now"


def load(path: Path | None = None, now: datetime | None = None) -> dict:
    """state: missing | empty | malformed | stale | ok. Counts/age/checks only when readable."""
    out = {"state": "missing", "age": None, "warn": 0, "fail": 0, "checks": []}
    try:
        raw = (path or REPORT).read_text(encoding="utf-8")
    except FileNotFoundError:
        return out
    except (OSError, UnicodeError):
        return {**out, "state": "malformed"}
    if not raw.strip():
        return {**out, "state": "empty"}
    try:
        checks = json.loads(raw)["checks"]
        items = checks["items"]
        generated = datetime.fromisoformat(checks["generated_at"])
        if not isinstance(items, list) or any(
            not isinstance(i, dict) or not isinstance(i.get("title"), str) for i in items
        ):
            return {**out, "state": "malformed"}
        rows = [{"title": i["title"], "status": i["status"] if i["status"] in _STATUSES else "unknown"}
                for i in items]
    except (ValueError, KeyError, TypeError):
        return {**out, "state": "malformed"}
    if not rows:
        return {**out, "state": "empty"}
    now = now or datetime.now(generated.tzinfo)
    if generated.tzinfo is None:
        now = now.replace(tzinfo=None)
    out.update(
        checks=rows,
        warn=sum(r["status"] == "warn" for r in rows),
        fail=sum(r["status"] == "fail" for r in rows),
        age=_age(now - generated),
        state="stale" if now - generated > STALE_AFTER else "ok",
    )
    return out
