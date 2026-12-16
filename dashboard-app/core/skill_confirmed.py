"""Skills the operator has confirmed they have and are comfortable with.

A lightweight priority mark for Skill Gaps, separate from the evidence-based
inventory: confirming a skill pushes it down the priorities so the chart leads
with what is still missing. It edits no CV and no inventory. The file is
machine-managed (not hand-edited), so it is rewritten whole on each change.
"""

import json
from datetime import date
from pathlib import Path

import yaml

from core import config
from core.store import _FILE_WRITE_LOCK, _atomic_write

HEADER = (
    "# Skills you confirmed you have and are comfortable with (Skill Gaps \"I have this\").\n"
    "# Managed by the dashboard. Confirming pushes a skill down the priorities; it edits no CV.\n"
)


def _path() -> Path:
    return config.SKILLS_FILE.with_name("skills-confirmed.yml")


def _key(value: str) -> str:
    return " ".join(value.casefold().split())


def _entries() -> dict[str, dict]:
    """key -> {"name", "date"}; empty when the file is absent or unreadable."""
    try:
        data = yaml.safe_load(_path().read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError):
        return {}
    items = data.get("confirmed") if isinstance(data, dict) else None
    out = {}
    for item in items if isinstance(items, list) else []:
        if isinstance(item, dict) and str(item.get("skill") or "").strip():
            out[_key(str(item["skill"]))] = {"name": str(item["skill"]), "date": str(item.get("date") or "")}
    return out


def load() -> dict[str, str]:
    """Confirmed skill key -> the date it was confirmed (ISO)."""
    return {key: entry["date"] for key, entry in _entries().items()}


def set_confirmed(skill: str, confirmed: bool) -> dict:
    """Add or remove one skill; returns {"skill", "confirmed"}. Atomic; keeps the others."""
    name = " ".join((skill or "").split())
    if not name or len(name) > 80:
        raise ValueError("Skill name must be 1-80 characters.")
    key = _key(name)
    with _FILE_WRITE_LOCK:
        entries = _entries()
        if confirmed:
            entries[key] = {"name": name, "date": date.today().isoformat()}
        else:
            entries.pop(key, None)
        lines = [HEADER]
        if not entries:
            lines.append("confirmed: []\n")
        else:
            lines.append("confirmed:\n")
            for k in sorted(entries):
                entry = entries[k]
                lines.append(f"  - skill: {json.dumps(entry['name'], ensure_ascii=False)}\n")
                lines.append(f"    date: '{entry['date']}'\n")
        _atomic_write(_path(), "".join(lines))
    return {"skill": name, "confirmed": confirmed}
