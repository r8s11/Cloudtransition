"""Email check proposals: Gmail Reader's staged file -> pending tracker updates.

Gmail Reader may write only staging/<run id>/proposals.json:

    {"proposals": [{"company": str, "role": str, "proposed": "<status>",
                    "evidence": {"from": str, "date": "YYYY-MM-DD", "subject": str,
                                 "link": "https://mail.google.com/mail/u/0/#all/<thread>",
                                 "quote": str}}]}

Any "current" status the agent writes is ignored; the tracker's is used.
Mail text is untrusted data: every value is stored and shown as plain text,
never acted on. A proposal changes nothing until Roosevelt presses Apply
(routes/interviews.py), which re-checks each application's status first.

The state file keeps pending proposals plus the ids already applied or
dismissed, so a later check never brings a resolved email back:

    {"last_check": iso datetime | null, "pending": [proposal, ...],
     "applied": {id: iso datetime}, "dismissed": {id: iso datetime}}
"""

from __future__ import annotations

import hashlib
import json
import re
from datetime import date, datetime, timedelta
from pathlib import Path

import yaml

from core import agents
from core import interview_editor as ie
from core.store import _FILE_WRITE_LOCK, _atomic_write

# Where an email can move an application (never back to new_lead).
STATUSES = tuple(s for s in ie.STATUSES if s != "new_lead")
MAX_STAGED_BYTES = 256_000
MAX_PROPOSALS = 200
_LIMITS = {"from": 200, "subject": 300, "quote": 500}
# The permalink kb.py stores for every Gmail thread (connectors.py).
_LINK_RE = re.compile(r"https://mail\.google\.com/mail/u/\d{1,2}/#[A-Za-z]+/[A-Za-z0-9_-]{1,128}")
_DATE_RE = re.compile(r"\d{4}-\d{2}-\d{2}")


class EmailUpdatesError(ValueError):
    """The state file cannot be read safely; nothing was written."""


class StaleUpdate(ValueError):
    """The proposal or its application changed since the email check."""


def state_path() -> Path:
    return Path(agents.AGENT_STATE) / "gmail-reader" / "outputs" / "email-updates.json"


def _norm(value) -> str:
    return " ".join(str(value or "").split()).casefold()


def _text(value, limit: int) -> str | None:
    """One printable line, capped; "" when absent, None when not a string."""
    if value is None:
        return ""
    if not isinstance(value, str):
        return None
    return " ".join("".join(ch if ch.isprintable() else " " for ch in value).split())[:limit]


def _mail_date(value) -> str | None:
    """YYYY-MM-DD from a date or ISO datetime no later than tomorrow, else None."""
    if not isinstance(value, str) or not _DATE_RE.fullmatch(value[:10]):
        return None
    try:
        day = datetime.fromisoformat(value).date()
    except ValueError:
        return None
    return value[:10] if day <= date.today() + timedelta(days=1) else None


def _proposal(item, rows: dict) -> dict | None:
    if not isinstance(item, dict) or item.get("proposed") not in STATUSES:
        return None
    ev = item.get("evidence")
    company, role = _text(item.get("company"), 200), _text(item.get("role"), 200)
    if not isinstance(ev, dict) or not company or not role:
        return None
    link, when = ev.get("link"), _mail_date(ev.get("date"))
    evidence = {k: _text(ev.get(k), n) for k, n in _LIMITS.items()}
    if not isinstance(link, str) or not _LINK_RE.fullmatch(link) or not when or None in evidence.values():
        return None
    proposed = item["proposed"]
    key = (_norm(company), _norm(role))
    pid = hashlib.sha1(f"{key[0]}|{key[1]}|{proposed}|{link}".encode()).hexdigest()
    current, matched = None, False
    if len(match := rows.get(key, [])) == 1:
        current, matched = str(match[0].get("status") or ""), True
        if current == proposed:
            return None
        company, role = str(match[0].get("company")), str(match[0].get("role"))
    return {
        "id": pid,
        "company": company,
        "role": role,
        "current": current,
        "proposed": proposed,
        "matched": matched,
        "evidence": {**evidence, "date": when, "link": link},
    }


def validate(staged_file, tracker_rows) -> tuple[list[dict], str | None]:
    """Check a staged proposals file against the tracker: (proposals, None) or ([], why).

    Items with an unknown status, a bad Gmail link or date, or a status the
    application already has are dropped. Company and role are compared without
    case or extra spaces; naming exactly one tracker row makes a proposal
    `matched` with that row's exact company, role and current status. Otherwise
    it is kept unmatched (`current` None): shown, never applied. Ids repeat
    across checks for the same email, so merge() can skip resolved ones.
    """
    path = Path(staged_file)
    try:
        if path.stat().st_size > MAX_STAGED_BYTES:
            return [], f"{path.name} is larger than {MAX_STAGED_BYTES} bytes."
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return [], f"No proposals written to {path.name}."
    except (OSError, UnicodeDecodeError, ValueError):
        return [], f"{path.name} is not readable JSON."
    items = data.get("proposals") if isinstance(data, dict) else None
    if not isinstance(items, list):
        return [], f"{path.name} has no proposals list."
    if len(items) > MAX_PROPOSALS:
        return [], f"{path.name} has more than {MAX_PROPOSALS} proposals."

    rows: dict[tuple[str, str], list[dict]] = {}
    for row in tracker_rows or []:
        if isinstance(row, dict):
            rows.setdefault((_norm(row.get("company")), _norm(row.get("role"))), []).append(row)
    kept: dict[str, dict] = {}
    for item in items:
        if (proposal := _proposal(item, rows)) and proposal["id"] not in kept:
            kept[proposal["id"]] = proposal
    return list(kept.values()), None


def load_state(path) -> dict:
    """The state file, or an empty state when it does not exist yet."""
    path = Path(path)
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        data = {}
    except (OSError, UnicodeDecodeError, ValueError) as exc:
        raise EmailUpdatesError(f"{path.name} is unreadable: {exc}") from None
    if not isinstance(data, dict):
        raise EmailUpdatesError(f"{path.name} is not an email updates file.")
    state = {
        "last_check": data.get("last_check"),
        "pending": data.get("pending", []),
        "applied": data.get("applied", {}),
        "dismissed": data.get("dismissed", {}),
    }
    if not (
        isinstance(state["pending"], list)
        and all(isinstance(p, dict) and isinstance(p.get("id"), str) for p in state["pending"])
        and isinstance(state["applied"], dict)
        and isinstance(state["dismissed"], dict)
    ):
        raise EmailUpdatesError(f"{path.name} is not an email updates file.")
    return state


def save_state(path, state: dict) -> None:
    """Atomic write; creates outputs/ but never the gmail-reader folder (OSError)."""
    path = Path(path)
    path.parent.mkdir(exist_ok=True)
    _atomic_write(path, json.dumps(state, indent=2) + "\n")


def last_check(path) -> str | None:
    """When the last successful check started (for the next search), or None."""
    try:
        return load_state(path)["last_check"]
    except EmailUpdatesError:
        return None


def merge(path, proposals: list[dict], *, checked_at: str | None = None) -> dict:
    """Add one check's validated proposals to the state: {"added": n, "pending": total}.

    Pending proposals stay. A proposal with a pending id replaces it (fresher
    match and current status); ids already applied or dismissed are skipped.
    `checked_at` (the successful run's start) becomes `last_check`.
    Raises EmailUpdatesError for an unreadable state file, OSError on write.
    """
    path = Path(path)
    with _FILE_WRITE_LOCK:
        state = load_state(path)
        resolved = state["applied"].keys() | state["dismissed"].keys()
        pending = {p["id"]: p for p in state["pending"]}
        added = 0
        for proposal in proposals:
            if proposal["id"] not in resolved:
                added += proposal["id"] not in pending
                pending[proposal["id"]] = proposal
        state["pending"] = list(pending.values())
        if checked_at:
            state["last_check"] = checked_at
        save_state(path, state)
    return {"added": added, "pending": len(state["pending"])}


def pick(state: dict, ids: list[str]) -> list[dict]:
    """The pending proposals for ids; StaleUpdate if any is no longer pending."""
    ids = list(dict.fromkeys(ids))
    if not ids or len(ids) > MAX_PROPOSALS:
        raise ValueError("Choose at least one email update.")
    by_id = {p["id"]: p for p in state["pending"]}
    if any(i not in by_id for i in ids):
        raise StaleUpdate("Some email updates are no longer pending. Reload to see the current list.")
    return [by_id[i] for i in ids]


def resolve(state: dict, ids: list[str], outcome: str) -> None:
    """Move ids from pending to `applied` or `dismissed`, stamped now."""
    done = set(ids)
    state[outcome].update(dict.fromkeys(done, datetime.now().astimezone().isoformat(timespec="seconds")))
    state["pending"] = [p for p in state["pending"] if p["id"] not in done]


def apply_to_text(text: str, picked: list[dict]) -> str:
    """Tracker text with every picked proposal applied; the caller writes it once.

    Every application is re-checked before any edit: it must still be exactly
    one row with the status the check saw (StaleUpdate otherwise). Each edit
    sets the status and adds a timeline entry dated by the email with its link.
    """
    if any(not p.get("matched") for p in picked):
        raise ValueError("Unmatched email updates cannot be applied; link them by hand or dismiss them.")
    targets = [(p["company"], p["role"]) for p in picked]
    if len(set(targets)) != len(targets):
        raise ValueError("Pick one email update per application.")
    try:
        data = yaml.safe_load(text) or {}
    except yaml.YAMLError as exc:
        raise ie.InterviewEditError(f"tracker is not valid YAML: {exc}") from None
    apps = (data.get("active_applications") or []) if isinstance(data, dict) else []
    for p in picked:
        rows = [
            a for a in apps
            if isinstance(a, dict) and str(a.get("company")) == p["company"] and str(a.get("role")) == p["role"]
        ]
        if len(rows) != 1 or str(rows[0].get("status") or "") != p["current"]:
            raise StaleUpdate(f"{p['company']} / {p['role']} changed since the email check. Reload and review it.")
    for p in picked:
        ev = p["evidence"]
        text = ie.set_field(text, p["company"], p["role"], "status", p["proposed"], expected_status=p["current"])
        note = " ".join(f"Email: {ev.get('subject') or ''} {ev['link']}".split())
        text = ie.append_timeline(text, p["company"], p["role"], ev["date"], p["proposed"], note)
    return text
