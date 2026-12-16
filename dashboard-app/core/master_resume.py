"""Read and edit resume/master.md, one owned line at a time.

The master is hand-written Markdown with an HTML comment header of rules,
superset sections and notes. Re-rendering it would lose that, so edits replace
or insert only the lines they own and re-parse the result as a guard. Callers
own locking and atomic writes; nothing here touches the filesystem.
"""

from __future__ import annotations

import hashlib
import re
from datetime import date

SECTIONS = {
    "## Certifications": "certifications",
    "## Technical Skills": "skills",
    "## Professional Experience": "experience",
    "## Military Service": "military",
    "## Projects": "projects",
}
MONTHS = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
DATE_RE = re.compile(rf"^(?:({'|'.join(MONTHS)}) )?(\d{{4}})$")
CERT_RE = re.compile(r"^- \*\*(.+?)\*\*\s+—\s+(.+?)\s+\((.+)\)\s*$")
EMPLOYER_RE = re.compile(r"^\*\*(.+?)\*\*\s+—\s+(.*)$")
NOTE_RE = re.compile(r"^(.*?)\s*_\((.*)\)_\s*$")
PROJECT_RE = re.compile(r"^- \*\*(.+?)\*\*\s+—\s+(.*)$")
PROJECT_ONLY_RE = re.compile(r"\s*_\(master only[^)]*\)_")
BUILDING = "currently building:"
MASTER_ONLY_NOTE = "master only — omitted from variants"
MAX_TEXT = 400


class MasterEditError(ValueError):
    """The edit could not be applied safely; nothing should be written."""


class MasterConflict(MasterEditError):
    """master.md changed after the form was loaded."""


def content_hash(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def split_items(raw: str) -> list[str]:
    """Split a comma list, respecting parentheses."""
    out, buf, depth = [], "", 0
    for ch in raw:
        depth += (ch == "(") - (ch == ")")
        if ch == "," and depth == 0:
            out.append(buf.strip())
            buf = ""
        else:
            buf += ch
    out.append(buf.strip())
    return [item for item in out if item]


def _date_key(value: str, *, end: bool = False) -> tuple[int, int]:
    if value == "Present" and end:
        return (9999, 12)
    match = DATE_RE.match(value)
    if not match:
        raise MasterEditError(f"Use dates like “Jun 2026” or “2026”, not “{value}”.")
    month = MONTHS.index(match.group(1)) + 1 if match.group(1) else (12 if end else 1)
    return int(match.group(2)), month


def _role_dates(rest: str) -> tuple[str, str, str]:
    location, dates = [part.strip() for part in rest.rsplit(" | ", 1)]
    start, end = [part.strip() for part in dates.split(" – ", 1)]
    return location, start, end


# ── Parsing ─────────────────────────────────────────────────────────────

def _sections(lines: list[str]) -> dict[str, tuple[int, int]]:
    starts = [(i, SECTIONS[key]) for i, line in enumerate(lines) for key in SECTIONS if line.startswith(key)]
    bounds = {}
    for i, name in starts:
        end = next((j for j in range(i + 1, len(lines)) if lines[j].startswith("## ")), len(lines))
        bounds[name] = (i, end)
    return bounds


def _skill_row(line: str, n: int) -> dict | None:
    cells = [c.strip() for c in line.strip().strip("|").split("|")]
    if len(cells) != 2 or not cells[0].startswith("**") or not cells[0].endswith("**"):
        return None
    raw = cells[1]
    items, building, note = raw, [], None
    if f"; {BUILDING}" in raw:
        items, tail = raw.split(f"; {BUILDING}", 1)
        building = split_items(tail)
    elif ";" in raw:
        items, note = (part.strip() for part in raw.split(";", 1))
    items = split_items(items) + ([note] if note else [])
    return {"category": cells[0].strip("*").strip(), "items": items, "building": building, "note": note, "line": n}


def _roles(lines, start, end, section, errors):
    roles, i = [], start
    while i < end:
        line = lines[i]
        if not line.startswith("### "):
            i += 1
            continue
        heading = line[4:].strip()
        note_match = NOTE_RE.match(heading)
        title, note = (note_match.group(1).strip(), note_match.group(2).strip()) if note_match else (heading, None)
        j = i + 1
        while j < end and not lines[j].strip():
            j += 1
        match = EMPLOYER_RE.match(lines[j]) if j < end else None
        try:
            location, start_date, end_date = _role_dates(match.group(2)) if match else ("", "", "")
        except ValueError:
            match = None
        if not match:
            errors.append({"line": (j if j < end else i) + 1, "section": section, "text": lines[j] if j < end else line})
            i = j + 1
            continue
        bullets, k = [], j + 1
        while k < end and not lines[k].startswith("### "):
            if lines[k].startswith("- "):
                raw = lines[k][2:].strip()
                bullets.append({"text": raw.replace("**", "").strip(), "raw": raw, "bold": "**" in raw, "line": k + 1})
            elif lines[k].strip() and lines[k].strip() != "---":
                errors.append({"line": k + 1, "section": section, "text": lines[k]})
            k += 1
        employer = match.group(1)
        roles.append({
            "key": f"{title}|{employer}|{start_date}", "title": title, "employer": employer, "location": location,
            "start": start_date, "end": end_date, "note": note,
            "master_only": bool(note and "omitted from variants" in note),
            "heading_line": i + 1, "employer_line": j + 1, "bullets": bullets,
        })
        i = k
    return roles


def parse(text: str) -> dict:
    lines = text.splitlines()
    bounds = _sections(lines)
    doc = {"certifications": [], "skills": [], "roles": [], "military": None, "projects": [], "errors": []}
    errors = doc["errors"]
    for name, (start, end) in bounds.items():
        body = range(start + 1, end)
        if name == "certifications":
            for i in body:
                if match := CERT_RE.match(lines[i]):
                    doc["certifications"].append({"name": match.group(1), "issuer": match.group(2), "date": match.group(3), "line": i + 1})
                elif lines[i].strip() and lines[i].strip() != "---":
                    errors.append({"line": i + 1, "section": name, "text": lines[i]})
        elif name == "skills":
            for i in body:
                line = lines[i].strip()
                if not line or line == "---" or line.startswith("| Category") or line.startswith("| ---"):
                    continue
                row = _skill_row(line, i + 1) if line.startswith("|") else None
                if row:
                    doc["skills"].append(row)
                else:
                    errors.append({"line": i + 1, "section": name, "text": lines[i]})
        elif name == "experience":
            doc["roles"] = _roles(lines, start + 1, end, name, errors)
        elif name == "military":
            roles = _roles(lines, start + 1, end, name, errors)
            doc["military"] = roles[0] if roles else None
        elif name == "projects":
            for i in body:
                match = PROJECT_RE.match(lines[i])
                if match:
                    body_text = match.group(2)
                    doc["projects"].append({
                        "name": match.group(1), "text": PROJECT_ONLY_RE.sub("", body_text).strip(),
                        "master_only": "_(master only" in body_text, "line": i + 1,
                    })
                elif lines[i].strip() and lines[i].strip() != "---":
                    errors.append({"line": i + 1, "section": name, "text": lines[i]})
    for section in ("certifications", "skills", "experience", "projects"):
        if section not in bounds:
            errors.append({"line": 0, "section": section, "text": "section not found"})
    return doc


# ── Editing ─────────────────────────────────────────────────────────────

def _text(value, label: str, *, limit: int = MAX_TEXT, allow_semicolon: bool = True) -> str:
    if not isinstance(value, str):
        raise MasterEditError(f"{label} is required.")
    value = " ".join(value.split())
    if not value:
        raise MasterEditError(f"{label} is required.")
    if len(value) > limit:
        raise MasterEditError(f"{label} is {len(value)} characters; the limit is {limit}.")
    for token in ("|", "**"):
        if token in value:
            raise MasterEditError(f"{label} cannot contain “{token}”. Remove it and try again.")
    if not allow_semicolon and (";" in value or ("," in value and "(" not in value)):
        raise MasterEditError(f"{label} cannot contain “;” or commas, because commas separate skills in master.md. Add one skill at a time, e.g. “Active Directory”, then “Entra ID”.")
    return value


def _line(lines: list[str], n: int) -> str:
    return lines[n - 1].rstrip("\r\n")


def _set(lines: list[str], n: int, text: str, eol: str) -> None:
    lines[n - 1] = text + eol


def _insert(lines: list[str], index: int, new: list[str], eol: str) -> None:
    lines[index:index] = [text + eol for text in new]


def _row_text(row: dict) -> str:
    head = [item for item in row["items"] if item != row["note"]] if row["note"] else row["items"]
    body = ", ".join(head)
    if row["note"]:
        body += f"; {row['note']}"
    if row["building"]:
        body += f"; {BUILDING} {', '.join(row['building'])}"
    return f"| **{row['category']}** | {body} |"


def _find_row(doc: dict, category) -> dict:
    row = next((r for r in doc["skills"] if r["category"] == category), None)
    if row is None:
        raise MasterEditError(f"No skills row named “{category}”.")
    return row


def _has(row: dict, item: str) -> bool:
    return item.casefold() in {i.casefold() for i in row["items"] + row["building"]}


def _skill(doc, lines, edit, eol):
    kind = edit["type"]
    if kind == "skill_row_add":
        category = _text(edit.get("category"), "Row name", limit=60, allow_semicolon=False)
        if any(r["category"].casefold() == category.casefold() for r in doc["skills"]):
            raise MasterEditError(f"A row named “{category}” already exists.")
        item = _text(edit.get("item"), "First item", limit=80, allow_semicolon=False)
        row = {"category": category, "items": [] if edit.get("building") else [item],
               "building": [item] if edit.get("building") else [], "note": None}
        languages = next((r for r in doc["skills"] if r["category"] == "Languages"), None)
        at = languages["line"] - 1 if languages else doc["skills"][-1]["line"]
        _insert(lines, at, [_row_text(row)], eol)
        return {"type": kind, "category": category, "item": item, "building": bool(edit.get("building")), "after": _row_text(row)}
    row = dict(_find_row(doc, edit.get("category")))
    row["items"], row["building"] = list(row["items"]), list(row["building"])
    item = _text(edit.get("item"), "Skill", limit=80, allow_semicolon=False)
    before = _row_text(row)
    if kind == "skill_add":
        if _has(row, item):
            raise MasterEditError(f"“{item}” is already in {row['category']}.")
        if edit.get("building"):
            row["building"].append(item)
        else:
            row["items"].insert(len(row["items"]) - (1 if row["note"] else 0), item)
    else:
        source = "building" if item in row["building"] else "items" if item in row["items"] and item != row["note"] else None
        if source is None:
            raise MasterEditError(f"“{item}” is not in {row['category']}.")
        if kind == "skill_remove":
            row[source].remove(item)
        elif kind == "skill_rename":
            new = _text(edit.get("new"), "New name", limit=80, allow_semicolon=False)
            if new.casefold() != item.casefold() and _has(row, new):
                raise MasterEditError(f"“{new}” is already in {row['category']}.")
            row[source][row[source].index(item)] = new
        elif kind == "skill_move":
            target = "building" if edit.get("to_building") else "items"
            if source == target:
                raise MasterEditError(f"“{item}” is already there.")
            row[source].remove(item)
            if target == "items":
                row["items"].insert(len(row["items"]) - (1 if row["note"] else 0), item)
            else:
                row["building"].append(item)
        else:
            raise MasterEditError("Unknown skill edit.")
    if not row["items"] and not row["building"]:
        raise MasterEditError("A skills row cannot be empty; remove the row by hand.")
    _set(lines, row["line"], _row_text(row), eol)
    return {"type": kind, "category": row["category"], "item": item, "new": edit.get("new"),
            "to_building": bool(edit.get("to_building")), "building": bool(edit.get("building")),
            "before": before, "after": _row_text(row), "items": row["items"], "in_progress": row["building"]}


def _validate_dates(start: str, end: str) -> None:
    if _date_key(start) > _date_key(end, end=True):
        raise MasterEditError("Start date is after end date.")


def _role_lines(title, note, employer, location, start, end) -> tuple[str, str]:
    heading = f"### {title}" + (f" _({note})_" if note else "")
    return heading, f"**{employer}** — {location} | {start} – {end}"


def _find_role(doc, key) -> dict:
    role = next((r for r in doc["roles"] if r["key"] == key), None)
    if role is None:
        raise MasterEditError("That role is not in the master any more; reload.")
    return role


def _role_change(role: dict, kind: str, **extra) -> dict:
    return {"type": kind, "role_key": role["key"], "title": role["title"], "employer": role["employer"],
            "start": role["start"], "master_only": role["master_only"], **extra}


def _role(doc, lines, edit, eol):
    kind = edit["type"]
    if kind == "role_add":
        title = _text(edit.get("title"), "Title", limit=120)
        employer = _text(edit.get("employer"), "Employer", limit=160)
        location = _text(edit.get("location"), "Location", limit=120)
        start, end = _text(edit.get("start"), "Start", limit=20), _text(edit.get("end"), "End", limit=20)
        _validate_dates(start, end)
        if any(r["title"] == title and r["employer"] == employer and r["start"] == start for r in doc["roles"]):
            raise MasterEditError("That role already exists.")
        note = MASTER_ONLY_NOTE if edit.get("master_only") else None
        heading, employer_line = _role_lines(title, note, employer, location, start, end)
        older = next((r for r in doc["roles"] if _date_key(r["start"]) < _date_key(start)), None)
        if older:
            _insert(lines, older["heading_line"] - 1, [heading, "", employer_line, ""], eol)
        else:
            last = doc["roles"][-1] if doc["roles"] else None
            after = (last["bullets"][-1]["line"] if last and last["bullets"] else last["employer_line"]) if last else None
            if after is None:
                raise MasterEditError("Professional Experience has no roles to place this after.")
            _insert(lines, after, ["", heading, "", employer_line], eol)
        return {"type": kind, "role_key": f"{title}|{employer}|{start}", "title": title, "employer": employer,
                "location": location, "start": start, "end": end, "master_only": bool(note),
                "after": f"{heading}\n\n{employer_line}"}
    role = _find_role(doc, edit.get("role_key") or edit.get("key"))
    title = _text(edit.get("title", role["title"]), "Title", limit=120)
    employer = _text(edit.get("employer", role["employer"]), "Employer", limit=160)
    location = _text(edit.get("location", role["location"]), "Location", limit=120)
    start = _text(edit.get("start", role["start"]), "Start", limit=20)
    end = _text(edit.get("end", role["end"]), "End", limit=20)
    _validate_dates(start, end)
    old_heading, old_employer = _line(lines, role["heading_line"]), _line(lines, role["employer_line"])
    heading, employer_line = _role_lines(title, role["note"], employer, location, start, end)
    _set(lines, role["heading_line"], heading, eol)
    _set(lines, role["employer_line"], employer_line, eol)
    return _role_change(role, kind, before=f"{old_heading}\n\n{old_employer}", after=f"{heading}\n\n{employer_line}",
                        new_title=title, new_employer=employer, location=location, new_start=start, end=end)


def _bullet_text(text: str, bold: bool) -> str:
    return f"- **{text}**" if bold else f"- {text}"


def _bullet(doc, lines, edit, eol):
    role = _find_role(doc, edit.get("role_key"))
    text = _text(edit.get("text"), "Bullet")
    if text.startswith("- "):
        raise MasterEditError("Leave out the leading dash.")
    bold = bool(edit.get("bold"))
    if edit["type"] == "bullet_add":
        bullets = role["bullets"]
        position = edit.get("position")
        if position is None or position >= len(bullets):
            if bullets:
                _insert(lines, bullets[-1]["line"], [_bullet_text(text, bold)], eol)
            else:
                _insert(lines, role["employer_line"], ["", _bullet_text(text, bold)], eol)
        elif type(position) is int and position >= 0:
            _insert(lines, bullets[position]["line"] - 1, [_bullet_text(text, bold)], eol)
        else:
            raise MasterEditError("Invalid bullet position.")
        return _role_change(role, "bullet_add", after=text, bold=bold, position=position)
    index = edit.get("index")
    if type(index) is not int or not 0 <= index < len(role["bullets"]):
        raise MasterEditError("That bullet is not in the master any more; reload.")
    bullet = role["bullets"][index]
    if bullet["text"] != edit.get("old_text"):
        raise MasterEditError("That bullet changed since you opened it; reload.")
    _set(lines, bullet["line"], _bullet_text(text, bold), eol)
    return _role_change(role, "bullet_edit", index=index, before=bullet["text"], after=text, bold=bold)


def _cert_text(name, issuer, when) -> str:
    return f"- **{name}** — {issuer} ({when})"


def _cert(doc, lines, edit, eol):
    name = _text(edit.get("name"), "Certification", limit=160)
    issuer = _text(edit.get("issuer"), "Issuer", limit=120)
    when = _text(edit.get("date"), "Date", limit=20)
    _date_key(when)
    if edit["type"] == "cert_add":
        if any(c["name"].casefold() == name.casefold() for c in doc["certifications"]):
            raise MasterEditError("That certification is already listed.")
        if not doc["certifications"]:
            raise MasterEditError("Certifications has no entries to place this after.")
        _insert(lines, doc["certifications"][-1]["line"], [_cert_text(name, issuer, when)], eol)
        return {"type": "cert_add", "name": name, "after": _cert_text(name, issuer, when)}
    index = edit.get("index")
    if type(index) is not int or not 0 <= index < len(doc["certifications"]) or doc["certifications"][index]["name"] != edit.get("old_name"):
        raise MasterEditError("That certification changed since you opened it; reload.")
    cert = doc["certifications"][index]
    _set(lines, cert["line"], _cert_text(name, issuer, when), eol)
    return {"type": "cert_edit", "old_name": cert["name"], "name": name,
            "before": _cert_text(cert["name"], cert["issuer"], cert["date"]), "after": _cert_text(name, issuer, when)}


def _project_text(name, text, master_only) -> str:
    return f"- **{name}** — {text}" + (f" _({MASTER_ONLY_NOTE})_" if master_only else "")


def _project(doc, lines, edit, eol):
    name = _text(edit.get("name"), "Project", limit=160)
    text = _text(edit.get("text"), "Description")
    if edit["type"] == "project_add":
        if not doc["projects"]:
            raise MasterEditError("Projects has no entries to place this after.")
        line = _project_text(name, text, bool(edit.get("master_only")))
        _insert(lines, doc["projects"][-1]["line"], [line], eol)
        return {"type": "project_add", "name": name, "after": text, "master_only": bool(edit.get("master_only"))}
    index = edit.get("index")
    if type(index) is not int or not 0 <= index < len(doc["projects"]) or doc["projects"][index]["name"] != edit.get("old_name"):
        raise MasterEditError("That project changed since you opened it; reload.")
    project = doc["projects"][index]
    _set(lines, project["line"], _project_text(name, text, project["master_only"]), eol)
    return {"type": "project_edit", "old_name": project["name"], "name": name, "before": project["text"],
            "after": text, "master_only": project["master_only"]}


_HANDLERS = {
    **dict.fromkeys(("skill_add", "skill_remove", "skill_move", "skill_rename", "skill_row_add"), ("skills", _skill)),
    **dict.fromkeys(("role_add", "role_edit"), ("experience", _role)),
    **dict.fromkeys(("bullet_add", "bullet_edit"), ("experience", _bullet)),
    **dict.fromkeys(("cert_add", "cert_edit"), ("certifications", _cert)),
    **dict.fromkeys(("project_add", "project_edit"), ("projects", _project)),
}


def apply_edit(text: str, edit: dict, *, base_hash: str, today: date) -> tuple[str, dict]:
    """Apply one typed edit; return (new text, normalized change). Raises before returning bad text."""
    if content_hash(text) != base_hash:
        raise MasterConflict("master.md changed since you opened it; reload to see the latest version.")
    if not isinstance(edit, dict) or edit.get("type") not in _HANDLERS:
        raise MasterEditError("Unknown edit type.")
    section, handler = _HANDLERS[edit["type"]]
    doc = parse(text)
    if any(error["section"] == section for error in doc["errors"]):
        raise MasterEditError(f"The {section} section has lines this editor cannot read; fix them in master.md first.")
    lines = text.splitlines(keepends=True)
    eol = "\r\n" if lines and lines[0].endswith("\r\n") else "\n"
    change = handler(doc, lines, edit, eol)
    for i, line in enumerate(lines):
        if line.startswith("Last updated: "):
            lines[i] = f"Last updated: {today.isoformat()}{eol}"
            break
    new_text = "".join(lines)
    after = parse(new_text)
    if len(after["errors"]) > len(doc["errors"]):
        raise MasterEditError("The edit would leave master.md unreadable; nothing was saved.")
    return new_text, change
