"""The dashboard, not the model, reads the local Gmail archive."""

from __future__ import annotations

import json
import re
import sqlite3
import subprocess
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path

from core import config
from core.interview_editor import CLOSED_STATUSES

THREAD_LIMIT = 80
THREAD_CHARS = 4800


class ArchiveError(ValueError):
    """Safe operator-facing error; do not include archive contents."""


def _open():
    return sqlite3.connect((config.WORKSPACE / "kb.sqlite").as_uri() + "?mode=ro", uri=True)


def _freshness(conn):
    row = conn.execute(
        "SELECT watermark FROM ingest_state WHERE source = 'gmail' AND key = 'last_success'"
    ).fetchone()
    stamp = json.loads(row[0]) if row and row[0] else None
    return datetime.fromisoformat(stamp) if stamp else None


def _phrase(value):
    words = re.findall(r"[^\W_]+", value or "")[:24]
    return '"' + " ".join(words) + '"' if words else ""


def _collect(conn, rows, since):
    applications = []
    threads = {}
    for row in rows:
        if not isinstance(row, dict) or row.get("status") in CLOSED_STATUSES:
            continue
        company, role = row.get("company"), row.get("role")
        if not isinstance(company, str) or not isinstance(role, str) or not company or not role:
            continue
        contacts = [
            str(contact.get("email") or contact.get("name") or "")
            for contact in (row.get("contacts") or []) if isinstance(contact, dict)
        ]
        # Tracker names sometimes include a one-off alias, e.g. "Company (Brand)".
        aliases = [company, *re.split(r"[()]", company)]
        terms = [_phrase(name.strip()) for name in (*aliases, *contacts)]
        match = " OR ".join(dict.fromkeys(filter(None, terms)))
        candidates = []
        if match:
            for (key,) in conn.execute(
                """SELECT DISTINCT d.source_id FROM docs_fts JOIN docs d ON d.id = docs_fts.rowid
                   WHERE docs_fts MATCH ? AND d.source = 'gmail' AND d.kind = 'raw' AND d.ts >= ?
                   LIMIT ?""", (match, since, THREAD_LIMIT + 1)
            ):
                if not re.fullmatch(r"[a-fA-F0-9]+", key):
                    continue
                link = f"https://mail.google.com/mail/u/0/#all/{key}"
                if link not in threads:
                    if len(threads) == THREAD_LIMIT:
                        raise ArchiveError("Too many candidate Gmail threads to safely review in one run. No checkpoint advanced.")
                    # Last messages contain new replies. Preserve the beginning as context.
                    first, last = "", ""
                    for (content,) in conn.execute(
                        """SELECT content FROM docs WHERE source = 'gmail' AND source_id = ? AND kind = 'raw'
                           ORDER BY json_extract(metadata, '$.chunk_index')""", (key,)
                    ):
                        first = (first + content)[:THREAD_CHARS // 4]
                        last = (last + content)[-THREAD_CHARS:]
                    threads[link] = last if len(last) < THREAD_CHARS else first + "\n[… excerpt …]\n" + last[-3 * THREAD_CHARS // 4:]
                candidates.append(link)
        if candidates:
            applications.append({"company": company, "role": role, "status": row.get("status"), "candidates": candidates})
    return {"since": since, "applications": applications, "threads": threads}


def has_evidence(staged: dict, evidence: dict) -> bool:
    """Reject invented links, dates, senders, subjects or quotes before publication."""
    thread = staged["threads"].get(evidence["link"])
    if not thread or evidence["date"] < staged["since"]:
        return False
    text = " ".join(thread.split())
    for field in ("from", "date", "subject", "quote"):
        excerpt = " ".join(evidence[field].split())
        if not excerpt or excerpt not in text:
            return False
    return True


def stage(folder: Path, rows: list, last_check: str | None) -> tuple[int, str]:
    """Refresh stale Gmail read-only, then stage bounded thread excerpts; never stage the DB."""
    now = datetime.now(timezone.utc)
    try:
        with closing(_open()) as conn:
            fresh = _freshness(conn)
        refreshed = False
        if fresh is None or now - fresh > timedelta(hours=12):
            proc = subprocess.run(
                [str(config.WORKSPACE / ".kb-venv/bin/python3"), "ingest_all.py", "--source", "gmail"],
                cwd=config.WORKSPACE, capture_output=True, timeout=240, check=False,
            )
            if proc.returncode:
                raise ArchiveError("Gmail archive refresh failed. Check the Gmail ingest status; no mail was sent to the model.")
            refreshed = True
        # A check can trail Gmail's ingest by up to 12h. Re-read a day of overlap;
        # the proposal ledger deduplicates updates already seen.
        since = (datetime.fromisoformat(last_check) if last_check else now).date()
        since -= timedelta(days=1 if last_check else 30)
        with closing(_open()) as conn:
            data = _collect(conn, rows, since.isoformat())
    except (sqlite3.Error, OSError, subprocess.TimeoutExpired) as exc:
        raise ArchiveError(f"Gmail archive unavailable ({type(exc).__name__}); no mail was sent to the model.") from exc
    path = folder / "input.json"
    with path.open("x", encoding="utf-8") as output:
        json.dump(data, output, ensure_ascii=False)
    return len(data["threads"]), "Refreshed the read-only Gmail archive." if refreshed else "Used the local Gmail archive (under 12 hours old)."
