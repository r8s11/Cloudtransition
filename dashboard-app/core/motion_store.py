"""Private, immutable Motion Director production and attempt records.

Productions and attempts live under a server-owned directory and are named by
server-generated ids only. An attempt file is created exclusively and never
rewritten; a revision is a new attempt that links to its parent and carries the
parent's inputs forward. The production record only appends attempt links, so
reload restores the inputs and no attempt can overwrite another.
"""

from __future__ import annotations

import json
import re
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

from core import config
from core.store import _FILE_WRITE_LOCK, _atomic_write

_ID = re.compile(r"[0-9a-f]{32}")
_NOTE_MAX = 2000


def _root() -> Path:
    return config.WORKSPACE / "workspace" / "agents" / "motion-director" / "productions"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _safe_id(value: object, field: str) -> str:
    if not isinstance(value, str) or not _ID.fullmatch(value):
        raise ValueError(f"{field} must be a server-generated id")
    return value


def _production_dir(production_id: str) -> Path:
    return _root() / _safe_id(production_id, "production id")


def _attempt_path(production_id: str, attempt_id: str) -> Path:
    return _production_dir(production_id) / "attempts" / f"{_safe_id(attempt_id, 'attempt id')}.json"


def _read(path: Path) -> dict:
    return json.loads(path.read_text(encoding="utf-8"))


def _write_new(path: Path, record: dict) -> None:
    """Create a record exclusively: an existing path is never overwritten."""
    path.parent.mkdir(parents=True, exist_ok=True)
    text = json.dumps(record, ensure_ascii=False, indent=2) + "\n"
    with _FILE_WRITE_LOCK:
        try:
            with path.open("x", encoding="utf-8") as fh:
                fh.write(text)
        except FileExistsError:
            raise ValueError(f"{path.name} already exists") from None


def create_production(inputs: dict, run_id: str | None = None) -> dict:
    """Create a production from validated inputs and return its record."""
    production_id = uuid4().hex
    record = {
        "id": production_id,
        "created": _now(),
        "updated": _now(),
        "run_id": run_id,
        "inputs": inputs,
        "attempts": [],
    }
    path = _production_dir(production_id) / "production.json"
    _write_new(path, record)
    return record


def add_attempt(
    production_id: str,
    inputs: dict,
    run_id: str,
    parent_attempt_id: str | None = None,
    revision_note: str = "",
) -> dict:
    """Add one immutable attempt; a revision carries the parent's inputs forward.

    ``inputs`` is ignored when ``parent_attempt_id`` is given, so a revision
    cannot silently change the approved inputs. The parent record is untouched.
    """
    production_path = _production_dir(production_id) / "production.json"
    production = _read(production_path)
    attempt_id = uuid4().hex
    parent = None
    if parent_attempt_id is not None:
        parent = _read(_attempt_path(production_id, parent_attempt_id))
        if parent.get("production") != production_id:
            raise ValueError("parent attempt belongs to another production")
        if not isinstance(revision_note, str) or not revision_note.strip():
            raise ValueError("revision note is required")
        if len(revision_note.strip()) > _NOTE_MAX:
            raise ValueError(f"revision note must be at most {_NOTE_MAX} characters")
        inputs = parent["inputs"]
    record = {
        "id": attempt_id,
        "production": production_id,
        "created": _now(),
        "run_id": run_id,
        "parent": parent_attempt_id,
        "revision_note": revision_note.strip() if parent_attempt_id else "",
        "inputs": inputs,
    }
    _write_new(_attempt_path(production_id, attempt_id), record)

    # Append the link only; the attempt file above is the immutable record.
    with _FILE_WRITE_LOCK:
        current = _read(production_path)
        if any(item["id"] == attempt_id for item in current["attempts"]):
            raise ValueError("attempt already linked")
        current["attempts"].append(
            {"id": attempt_id, "created": record["created"], "run_id": run_id, "parent": parent_attempt_id}
        )
        current["updated"] = _now()
        _atomic_write(production_path, json.dumps(current, ensure_ascii=False, indent=2) + "\n")
    return record


def load_production(production_id: str) -> dict:
    """Restore a production and every attempt on disk, newest link order kept."""
    production = _read(_production_dir(production_id) / "production.json")
    attempts = []
    for item in production.get("attempts", []):
        attempts.append(_read(_attempt_path(production_id, item["id"])))
    return {**production, "attempts": attempts}


def load_attempt(production_id: str, attempt_id: str) -> dict:
    return _read(_attempt_path(production_id, attempt_id))


def attempt_path(production_id: str, attempt_id: str) -> Path:
    """The resolved attempt file, for callers that need to open it read-only."""
    return _attempt_path(production_id, attempt_id)