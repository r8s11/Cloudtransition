"""Optional bullet wording from facts Roosevelt entered, checked before he sees it.

The dashboard stages the facts, CV Adapter writes one suggestion into its
per-run staging folder, and `finish` keeps the suggestion only when every
number, tool and proper name in it already appears in the facts.
"""

from __future__ import annotations

import json
import re
import secrets
import shutil
from pathlib import Path

from core import agents
from core.skill_gap_aliases import ALIASES

RUN_ID = re.compile(r"^[a-f0-9]{32}$")
NUMBER_RE = re.compile(r"\d[\d,.]*\+?%?")
NAME_RE = re.compile(r"\b[A-Z][A-Za-z0-9.+#-]+(?:\s+[A-Z][A-Za-z0-9.+#-]+)*")
SKILL_NAMES = sorted({n for canon, aliases in ALIASES.items() for n in (canon, *aliases)}, key=len, reverse=True)
MAX_BULLET = 400


class WordingError(ValueError):
    """Facts or results are malformed."""


def _root() -> Path:
    return Path(agents.AGENT_STATE) / "cv-adapter"


def _facts_path(token: str) -> Path:
    return _root() / "staging" / f"facts-{token}.json"


def _string(value, label: str, limit: int, *, required: bool = True) -> str:
    if not isinstance(value, str) or len(value) > limit or (required and not value.strip()):
        raise WordingError(f"{label} must be text up to {limit} characters.")
    return " ".join(value.split())


def _strings(value, label: str, count: int, limit: int) -> list[str]:
    if not isinstance(value, list) or len(value) > count:
        raise WordingError(f"{label} must be a list of up to {count} entries.")
    return [_string(v, label, limit) for v in value]


def stage_facts(facts: dict) -> str:
    if not isinstance(facts, dict):
        raise WordingError("Facts are required.")
    clean = {
        "role_key": _string(facts.get("role_key"), "Role", 300),
        "did": _string(facts.get("did"), "What you did", 600),
        "tools": _strings(facts.get("tools", []), "Tools", 20, 60),
        "numbers": _strings(facts.get("numbers", []), "Numbers", 10, 20),
        "outcome": _string(facts.get("outcome", ""), "Outcome", 300, required=False),
    }
    token = secrets.token_hex(16)
    path = _facts_path(token)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(clean, ensure_ascii=False), encoding="utf-8")
    return token


def _facts_text(facts: dict) -> str:
    return " ".join([facts.get("role_key", ""), facts.get("did", ""), facts.get("outcome", ""),
                     *facts.get("tools", []), *facts.get("numbers", [])])


def validate(path: Path, facts: dict) -> tuple[str | None, str | None]:
    try:
        bullet = json.loads(path.read_text(encoding="utf-8")).get("bullet")
    except (OSError, ValueError, AttributeError):
        return None, "No readable suggestion was written."
    if not isinstance(bullet, str) or not bullet.strip():
        return None, "The suggestion was empty."
    bullet = " ".join(bullet.split())
    if len(bullet) > MAX_BULLET:
        return None, f"The suggestion is too long (over {MAX_BULLET} characters)."
    source = _facts_text(facts)
    folded = source.casefold()
    numbers = {n.rstrip(".,") for n in NUMBER_RE.findall(source)}
    for number in NUMBER_RE.findall(bullet):
        if number.rstrip(".,") not in numbers:
            return None, f"Added a number you did not enter: {number}"
    for name in SKILL_NAMES:
        if re.search(rf"(?<![\w]){re.escape(name)}(?![\w])", bullet, re.IGNORECASE) and name.casefold() not in folded:
            return None, f"Added a tool you did not enter: {name}"
    first = bullet.split(maxsplit=1)[0]
    for match in NAME_RE.finditer(bullet):
        name = match.group(0)
        if match.start() == 0:
            name = name[len(first):].strip()
        for word in filter(None, [name] if name else []):
            if word.casefold() not in folded and not all(w.casefold() in folded for w in word.split()):
                return None, f"Added a name you did not enter: {word}"
    return bullet, None


def prepare(run_id: str) -> str | None:
    if not RUN_ID.match(run_id):
        return "Invalid run id."
    try:
        (_root() / "staging" / run_id).mkdir(parents=True, exist_ok=False)
    except OSError as exc:
        return f"Cannot create the staging folder: {exc}"
    return None


def finish(run_id: str, token: str, succeeded: bool) -> str:
    """Validate the staged suggestion, publish the result, and remove staged input."""
    staged = _root() / "staging" / run_id
    try:
        facts = json.loads(_facts_path(token).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        facts = None
    if facts is None:
        bullet, reason = None, "The facts for this run are missing."
    elif not succeeded:
        bullet, reason = None, "The wording run failed; write the bullet yourself or try again."
    else:
        bullet, reason = validate(staged / "suggestion.json", facts)
    result = {"bullet": bullet} if bullet else {"reason": reason}
    out = _root() / "outputs" / f"wording-{run_id}.json"
    try:
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps(result, ensure_ascii=False), encoding="utf-8")
    finally:
        shutil.rmtree(staged, ignore_errors=True)
        _facts_path(token).unlink(missing_ok=True)
    return "Suggestion accepted." if bullet else f"Suggestion rejected: {reason}"


def load_result(run_id: str) -> dict | None:
    if not RUN_ID.match(run_id):
        return None
    try:
        return json.loads((_root() / "outputs" / f"wording-{run_id}.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
