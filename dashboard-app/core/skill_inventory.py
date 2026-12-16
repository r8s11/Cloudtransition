"""Add one demanded skill to skills-inventory.yml, preserving the file's comments.

The inventory is hand-edited and heavily commented, so a yaml round-trip is not
acceptable: `safe_dump` would drop every comment and reflow the file. Instead the
new entry is inserted as text inside the chosen category's `skills:` list, and the
result is parsed again before it is written.
"""

import json
import re
from datetime import date
from pathlib import Path

import yaml

from core import config
from core.store import _FILE_WRITE_LOCK, _atomic_write

LEVELS = ("beginner", "intermediate", "advanced")
MAX_NAME = 80
CATEGORY = re.compile(r"^(?P<indent> *)- category:\s*(?P<name>.+?)\s*$")
SKILLS = re.compile(r"^(?P<indent> *)skills:\s*$")


def _clean_name(value: str) -> str:
    raw = value or ""
    # Reject control characters before collapsing whitespace, so a multi-line
    # value cannot slip through as one innocent-looking name.
    if any(ord(ch) < 32 for ch in raw):
        raise ValueError("Skill name must be 1-80 printable characters.")
    name = " ".join(raw.split())
    if not name or len(name) > MAX_NAME:
        raise ValueError("Skill name must be 1-80 printable characters.")
    return name


def _categories(data: dict) -> list[str]:
    return [
        str(group["category"])
        for group in data.get("technical_skills", [])
        if isinstance(group, dict) and group.get("category")
    ]


def categories(path: Path | None = None) -> list[str]:
    """Existing technical categories, in file order, for the add form."""
    target = path or config.SKILLS_FILE
    try:
        data = yaml.safe_load(target.read_text(encoding="utf-8"))
    except (OSError, yaml.YAMLError):  # an unreadable inventory hides the add form; it must not take the page down
        return []
    return _categories(data) if isinstance(data, dict) else []


def _recorded(data: dict) -> set[str]:
    names = set()
    for group in data.get("technical_skills", []):
        for row in (group.get("skills", []) if isinstance(group, dict) else []):
            if isinstance(row, dict) and row.get("name"):
                names.add(" ".join(str(row["name"]).casefold().split()))
    return names


def _span(lines: list[str], category: str) -> int:
    """Line index after which to insert, i.e. the end of that category's skills list."""
    start = next(
        (
            index
            for index, line in enumerate(lines)
            if (match := CATEGORY.match(line)) and match.group("name") == category
        ),
        None,
    )
    if start is None:
        raise ValueError("Unknown skills category.")
    heading = next(
        (
            index
            for index in range(start + 1, len(lines))
            if (match := SKILLS.match(lines[index])) and len(match.group("indent")) > 2
        ),
        None,
    )
    if heading is None:
        raise ValueError("That category has no skills list.")
    end = len(lines)
    for index in range(heading + 1, len(lines)):
        line = lines[index]
        if line.strip() and len(line) - len(line.lstrip(" ")) <= 4:
            end = index
            break
    # Stop before the blank separator that belongs to the next block.
    while end > heading + 1 and not lines[end - 1].strip():
        end -= 1
    return end


def add_skill(
    name: str,
    category: str,
    proficiency: str,
    *,
    path: Path | None = None,
    today: str | None = None,
    note: str | None = None,
) -> dict:
    """Insert a new technical skill and return what was written.

    Raises ValueError for a bad name, unknown category, unsupported level or an
    existing skill (case-insensitive); writes nothing in every one of those cases.
    """
    target = path or config.SKILLS_FILE
    clean = _clean_name(name)
    level = (proficiency or "").strip().casefold()
    if level not in LEVELS:
        raise ValueError("Level must be beginner, intermediate or advanced.")

    with _FILE_WRITE_LOCK:
        original = target.read_text(encoding="utf-8")
        data = yaml.safe_load(original)
        if not isinstance(data, dict):
            raise ValueError("The skills inventory could not be read.")
        chosen = next((item for item in _categories(data) if item == category), None)
        if chosen is None:
            raise ValueError("Unknown skills category.")
        if " ".join(clean.casefold().split()) in _recorded(data):
            raise ValueError(f"{clean} is already in the inventory.")

        stamp = today or date.today().isoformat()
        evidence = note or (
            f"Self-assessed {stamp}: added from Skills · Demand across postings; "
            "not on the base CV yet"
        )
        lines = original.splitlines(keepends=True)
        end = _span(lines, chosen)
        lines[end:end] = [
            f"      - name: {json.dumps(clean, ensure_ascii=False)}\n",
            f"        proficiency: {level}\n",
            "        evidence:\n",
            f"          - {json.dumps(evidence, ensure_ascii=False)}\n",
            "\n",
        ]
        updated = "".join(lines)

        # Never publish a file the YAML parser cannot read back.
        try:
            checked = yaml.safe_load(updated)
        except yaml.YAMLError as exc:
            raise ValueError("Could not update the inventory safely.") from exc
        if not isinstance(checked, dict) or " ".join(clean.casefold().split()) not in _recorded(checked):
            raise ValueError("Could not update the inventory safely.")
        _atomic_write(target, updated)

    return {"name": clean, "category": chosen, "proficiency": level}


def file_rev(path: Path | None = None) -> str:
    """Hash of the inventory file as served; a Remove sends it back so a stale page is refused."""
    import hashlib

    target = path or config.SKILLS_FILE
    try:
        return hashlib.sha1(target.read_bytes()).hexdigest()[:12]
    except OSError:
        return ""


def remove_learning(skill: str, rev: str, *, path: Path | None = None) -> dict:
    """Delete exactly one skills_to_develop entry; refuse when the file changed since the page loaded."""
    target = path or config.SKILLS_FILE
    key = " ".join(_clean_name(skill).casefold().split())
    if not key:
        raise ValueError("Which skill should leave the plan?")
    with _FILE_WRITE_LOCK:
        original = target.read_text(encoding="utf-8")
        if rev and file_rev(target) != rev:
            raise ValueError("The skills inventory changed since this page loaded; reload and try again.")
        data = yaml.safe_load(original)
        entries = [e for e in (data or {}).get("skills_to_develop", []) if isinstance(e, dict)]
        hits = [e for e in entries if " ".join(str(e.get("skill") or "").casefold().split()) == key]
        if len(hits) != 1:
            raise ValueError("That skill is not in the learning plan exactly once.")
        lines = original.splitlines(keepends=True)
        end = _develop_span(lines)
        start = next(i for i, l in enumerate(lines) if re.match(r"^skills_to_develop:\s*(#.*)?$", l)) + 1
        i = start
        removed = 0
        while i < end:
            if lines[i].startswith("  - "):
                j = i + 1
                while j < end and (not lines[j].strip() or lines[j].startswith("    ")):
                    j += 1
                raw = "".join(lines[i:j])
                block = yaml.safe_load(raw[raw.index("- ") + 2:].replace("\n    ", "\n")) or {}
                if isinstance(block, dict) and " ".join(str(block.get("skill") or "").casefold().split()) == key:
                    while j < end and not lines[j].strip():
                        j += 1
                    del lines[i:j]
                    removed += 1
                    end = _develop_span(lines)
                    continue
                i = j
            else:
                i += 1
        if removed != 1:
            raise ValueError("Could not remove that plan entry safely.")
        updated = "".join(lines)
        checked = yaml.safe_load(updated)
        plan = {" ".join(str(e.get("skill") or "").casefold().split()) for e in (checked or {}).get("skills_to_develop", []) if isinstance(e, dict)}
        if not isinstance(checked, dict) or key in plan:
            raise ValueError("Could not remove that plan entry safely.")
        _atomic_write(target, updated)
    return {"removed": skill, "rev": file_rev(target)}


def _develop_span(lines: list[str]) -> int:
    """Line index at the end of the skills_to_develop list (before the next top-level key)."""
    start = next((i for i, l in enumerate(lines) if re.match(r"^skills_to_develop:\s*(#.*)?$", l)), None)
    if start is None:
        raise ValueError("The inventory has no skills_to_develop section.")
    end = len(lines)
    for i in range(start + 1, len(lines)):
        l = lines[i]
        if l.strip() and not l[0].isspace() and not l.lstrip().startswith("#") and re.match(r"^[A-Za-z_][\w-]*:", l):
            end = i
            break
    while end > start + 1 and not lines[end - 1].strip():
        end -= 1
    return end


def add_learning(skills: list[str], context: dict | None = None, *, path: Path | None = None) -> dict:
    """Append selected skills to skills_to_develop (the learning/review plan).

    `context` maps a casefolded skill key to {"required", "preferred"} demand counts,
    used for the priority and reason. Skips skills already in the plan. Preserves the
    file's comments and validates the YAML before writing. Returns {added, already}.
    """
    target = path or config.SKILLS_FILE
    names, seen = [], set()
    for raw in skills[:31]:
        clean = _clean_name(raw)
        key = " ".join(clean.casefold().split())
        if key not in seen:
            seen.add(key)
            names.append(clean)
    if not names:
        raise ValueError("Pick at least one skill.")
    with _FILE_WRITE_LOCK:
        original = target.read_text(encoding="utf-8")
        data = yaml.safe_load(original)
        if not isinstance(data, dict):
            raise ValueError("The skills inventory could not be read.")
        existing = {
            " ".join(str(e.get("skill") or "").casefold().split())
            for e in data.get("skills_to_develop", []) if isinstance(e, dict)
        }
        lines = original.splitlines(keepends=True)
        end = _develop_span(lines)
        block, added, already = [], [], []
        for name in names:
            key = " ".join(name.casefold().split())
            if key in existing:
                already.append(name)
                continue
            counts = (context or {}).get(key, {})
            req, pref = int(counts.get("required", 0)), int(counts.get("preferred", 0))
            priority = "high" if req >= 2 else "medium" if req >= 1 else "low"
            reason = (
                f"In demand: required in {req} posting(s), preferred in {pref}. "
                "Added from Skills → Demand across postings to build a learning plan."
            )
            block += [
                f"  - skill: {json.dumps(name, ensure_ascii=False)}\n",
                f"    priority: {priority}\n",
                f"    reason: {json.dumps(reason, ensure_ascii=False)}\n",
                "    target_proficiency: beginner\n",
                "\n",
            ]
            existing.add(key)
            added.append(name)
        if block:
            lines[end:end] = block
            updated = "".join(lines)
            try:
                checked = yaml.safe_load(updated)
            except yaml.YAMLError as exc:
                raise ValueError("Could not update the learning plan safely.") from exc
            plan = {
                " ".join(str(e.get("skill") or "").casefold().split())
                for e in checked.get("skills_to_develop", []) if isinstance(e, dict)
            }
            if not isinstance(checked, dict) or not all(" ".join(n.casefold().split()) in plan for n in added):
                raise ValueError("Could not update the learning plan safely.")
            _atomic_write(target, updated)
    return {"added": added, "already": already}
