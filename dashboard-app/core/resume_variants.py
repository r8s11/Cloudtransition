"""Offer a saved master change to each ready-to-send résumé, and apply it on request.

Variants reword, trim and reorder the master, so nothing here copies blindly:
each proposal names the one line it would replace or the place it would insert,
and `apply` recomputes the proposal against the current file before writing.
Callers own locking, hashing and atomic writes.
"""

from __future__ import annotations

import difflib
import re
from pathlib import Path

from core import master_resume as mr

VARIANTS = ("it-support-tech", "service-desk", "systems-infra", "devops-cloud")
NEW_ROW = "__new__"
MATCH_RATIO = 0.55
METRIC_RE = re.compile(r"\d[\d,]*\+|\d+(?:\.\d+)?%")
COMMENT_RE = re.compile(r"<!--.*?-->", re.S)


class VariantEditError(ValueError):
    """The change cannot be applied to this résumé safely; nothing should be written."""


def newest_variant(resume_dir: Path, variant: str) -> Path | None:
    pattern = re.compile(rf"^resume-(\d{{4}}-\d{{2}})-{re.escape(variant)}\.md$")
    folder = resume_dir / variant
    files = [p for p in folder.glob("*.md") if pattern.match(p.name)] if folder.is_dir() else []
    return max(files, key=lambda p: pattern.match(p.name).group(1), default=None)


def _result(status, reason="", **extra) -> dict:
    return {"status": status, "reason": reason, "before": [], "after": [], **extra}


def _row_lookup(doc: dict, item: str) -> dict | None:
    key = item.casefold()
    return next((r for r in doc["skills"] if key in {i.casefold() for i in r["items"] + r["building"]}), None)


def _copy(row: dict) -> dict:
    return {**row, "items": list(row["items"]), "building": list(row["building"])}


def _claim(row: dict, item: str) -> None:
    row["items"].insert(len(row["items"]) - (1 if row["note"] else 0), item)


def _skill(vdoc, vlines, change, master_doc, choice):
    rows = [r["category"] for r in vdoc["skills"] if r["category"] != "Languages"]
    kind, item = change["type"], change["item"]
    present = _row_lookup(vdoc, item)
    to_building = change.get("building") if kind in ("skill_add", "skill_row_add") else change.get("to_building")
    if kind in ("skill_remove", "skill_rename"):
        if not present:
            return _result("not_offered", f"{item} is not on this résumé.", rows=rows)
        row = _copy(present)
        source = "building" if item in row["building"] else "items"
        if kind == "skill_remove":
            row[source].remove(item)
        else:
            row[source][row[source].index(item)] = change["new"]
        if not row["items"] and not row["building"]:
            return _result("applicable", row=present["category"], rows=rows, op=("delete", present["line"]),
                           before=[vlines[present["line"] - 1]], after=[])
        return _result("applicable", row=present["category"], rows=rows, op=("replace", present["line"]),
                       before=[vlines[present["line"] - 1]], after=[mr._row_text(row)])
    if present:
        claimed = item.casefold() in {i.casefold() for i in present["items"]}
        if claimed != bool(to_building) or kind != "skill_move":
            return _result("not_offered", f"{item} is already listed on this résumé.", rows=rows)
        row = _copy(present)
        if to_building:
            row["items"].remove(item)
            row["building"].append(item)
        else:
            row["building"].remove(item)
            _claim(row, item)
        return _result("applicable", row=present["category"], rows=rows, op=("replace", present["line"]),
                       before=[vlines[present["line"] - 1]], after=[mr._row_text(row)])
    master_row = next((r for r in master_doc["skills"] if r["category"] == change["category"]), None)
    wanted = {i.casefold() for i in (master_row["items"] + master_row["building"] if master_row else [])}
    scores = {r["category"]: len(wanted & {i.casefold() for i in r["items"] + r["building"]})
              for r in vdoc["skills"] if r["category"] != "Languages"}
    same_name = change["category"] if change["category"] in scores else None
    default = same_name or max(scores, key=scores.get, default=None)
    if default is not None and scores[default] == 0 and not same_name:
        default = None
    target = choice.get("row") or default or NEW_ROW
    if target != NEW_ROW and target not in scores:
        raise VariantEditError(f"This résumé has no row named “{target}”.")
    if target == NEW_ROW:
        row = {"category": change["category"], "items": [] if to_building else [item],
               "building": [item] if to_building else [], "note": None}
        languages = next((r for r in vdoc["skills"] if r["category"] == "Languages"), None)
        if not vdoc["skills"]:
            return _result("not_offered", "This résumé has no skills table.", rows=rows)
        at = languages["line"] - 1 if languages else vdoc["skills"][-1]["line"]
        return _result("applicable", row=NEW_ROW, rows=rows, op=("insert", at), before=[], after=[mr._row_text(row)])
    existing = next(r for r in vdoc["skills"] if r["category"] == target)
    row = _copy(existing)
    if to_building:
        row["building"].append(item)
    else:
        _claim(row, item)
    return _result("applicable", row=target, rows=rows, op=("replace", existing["line"]),
                   before=[vlines[existing["line"] - 1]], after=[mr._row_text(row)])


def _variant_role(vdoc, change) -> dict | None:
    return next((r for r in vdoc["roles"] if r["title"] == change["title"] and r["employer"] == change["employer"]), None)


def _role(vdoc, vlines, change):
    if change["master_only"]:
        return _result("not_offered", "Master-only role.")
    if change["type"] == "role_add":
        if _variant_role(vdoc, change):
            return _result("not_offered", "This role is already on this résumé.")
        heading, employer = mr._role_lines(change["title"], None, change["employer"], change["location"], change["start"], change["end"])
        older = next((r for r in vdoc["roles"] if mr._date_key(r["start"]) < mr._date_key(change["start"])), None)
        if older:
            return _result("applicable", op=("insert", older["heading_line"] - 1), after=[heading, "", employer, ""])
        if not vdoc["roles"]:
            return _result("not_offered", "This résumé has no work history section.")
        last = vdoc["roles"][-1]
        after_line = last["bullets"][-1]["line"] if last["bullets"] else last["employer_line"]
        return _result("applicable", op=("insert", after_line), after=["", heading, "", employer])
    role = _variant_role(vdoc, change)
    if not role:
        return _result("not_offered", "This role is not on this résumé.")
    end = role["end"] if change["employer"] == "Jounce Therapeutics" else change["end"]
    heading, employer = mr._role_lines(change["new_title"], None, change["new_employer"], change["location"], change["new_start"], end)
    return _result("applicable", op=("replace_pair", role["heading_line"], role["employer_line"]),
                   before=[vlines[role["heading_line"] - 1], vlines[role["employer_line"] - 1]], after=[heading, employer])


def _closest(candidates: list[dict], text: str) -> tuple[dict | None, float]:
    key = text.replace("**", "").casefold()
    scored = [(difflib.SequenceMatcher(None, c["text"].casefold(), key).ratio(), c) for c in candidates]
    best = max(scored, key=lambda pair: pair[0], default=(0.0, None))
    return best[1], best[0]


def _bullet(vdoc, vlines, change, choice):
    if change["master_only"]:
        return _result("not_offered", "Master-only role.")
    role = _variant_role(vdoc, change)
    if not role:
        return _result("not_offered", "This role is not on this résumé.")
    if change["type"] == "bullet_add":
        at = role["bullets"][-1]["line"] if role["bullets"] else role["employer_line"]
        new = [mr._bullet_text(change["after"], change["bold"])]
        return _result("applicable", op=("insert", at), after=new if role["bullets"] else ["", *new])
    bullet, ratio = _closest(role["bullets"], change["before"])
    if bullet is None or ratio < MATCH_RATIO:
        return _result("not_matched", "No similar bullet in this role; this résumé keeps its wording.")
    line = vlines[bullet["line"] - 1]
    if choice.get("match") not in (None, line):
        raise VariantEditError("This résumé changed since the preview; reload.")
    return _result("applicable", op=("replace", bullet["line"]), before=[line],
                   after=[mr._bullet_text(change["after"], change["bold"] or bullet["bold"])], ratio=round(ratio, 2))


def _cert(vdoc, vlines, change):
    certs = vdoc["certifications"]
    if not certs:
        return _result("not_offered", "This résumé has no certifications section.")
    if change["type"] == "cert_add":
        if any(c["name"].casefold() == change["name"].casefold() for c in certs):
            return _result("not_offered", "Already listed.")
        return _result("applicable", op=("insert", certs[-1]["line"]), after=[change["after"]])
    cert = next((c for c in certs if c["name"] == change["old_name"]), None)
    if not cert:
        return _result("not_offered", "This certification is not on this résumé.")
    return _result("applicable", op=("replace", cert["line"]), before=[vlines[cert["line"] - 1]], after=[change["after"]])


def _project(vdoc, vlines, change):
    if change["master_only"]:
        return _result("not_offered", "Master-only project.")
    projects = vdoc["projects"]
    if not projects:
        return _result("not_offered", "This résumé has no projects section.")
    if change["type"] == "project_add":
        return _result("applicable", op=("insert", projects[-1]["line"]),
                       after=[mr._project_text(change["name"], change["after"], False)])
    project = next((p for p in projects if p["name"] == change["old_name"]), None)
    if not project:
        return _result("not_matched", "This project is not on this résumé.")
    return _result("applicable", op=("replace", project["line"]), before=[vlines[project["line"] - 1]],
                   after=[mr._project_text(change["name"], change["after"], False)])


def propose(variant_text: str, change: dict, master_text: str, choice: dict | None = None) -> dict:
    choice = choice or {}
    vdoc = mr.parse(variant_text)
    vlines = variant_text.splitlines()
    kind = change["type"]
    if kind.startswith("skill_"):
        return _skill(vdoc, vlines, change, mr.parse(master_text), choice)
    if kind.startswith("role_"):
        return _role(vdoc, vlines, change)
    if kind.startswith("bullet_"):
        return _bullet(vdoc, vlines, change, choice)
    if kind.startswith("cert_"):
        return _cert(vdoc, vlines, change)
    if kind.startswith("project_"):
        return _project(vdoc, vlines, change)
    raise VariantEditError("Unknown change type.")


def check(variant_text: str, master_text: str) -> list[str]:
    """Problems that would make this résumé disagree with the master."""
    problems = []
    master = mr.parse(master_text)
    variant = mr.parse(variant_text)
    known = {(r["title"], r["employer"]): r for r in master["roles"]}
    if master["military"]:
        known[(master["military"]["title"], master["military"]["employer"])] = master["military"]
    roles = variant["roles"] + ([variant["military"]] if variant["military"] else [])
    for role in roles:
        source = known.get((role["title"], role["employer"]))
        if source is None:
            problems.append(f"Title or employer not in the master: {role['title']} at {role['employer']}")
        elif source["master_only"]:
            problems.append(f"Master-only role on a ready-to-send résumé: {role['employer']}")
        elif (role["start"], role["location"]) != (source["start"], source["location"]) or (
                role["end"] != source["end"] and role["employer"] != "Jounce Therapeutics"):
            problems.append(f"Dates or location differ from the master: {role['employer']}")
    body = COMMENT_RE.sub("", variant_text)
    for token in sorted(set(METRIC_RE.findall(body))):
        if token not in master_text:
            problems.append(f"Metric not in the master: {token}")
    hidden = [r["employer"] for r in master["roles"] if r["master_only"]] + [p["name"] for p in master["projects"] if p["master_only"]]
    for name in hidden:
        if name in body:
            problems.append(f"Master-only content on a ready-to-send résumé: {name}")
    return sorted(set(problems))


def normalize_change(change: dict, master_text: str) -> dict:
    """Return the change with master-only flags from the master; raise unless the master already holds it.

    The browser echoes the change back for step 2. Only content the saved master
    contains may reach a ready-to-send résumé.
    """
    if not isinstance(change, dict) or not isinstance(change.get("type"), str):
        raise VariantEditError("Missing change.")
    stale = VariantEditError("The master does not hold this change; reload.")
    doc = mr.parse(master_text)
    kind = change["type"]
    if kind.startswith("skill_"):
        row = next((r for r in doc["skills"] if r["category"] == change.get("category")), None)
        item = change.get("new") if kind == "skill_rename" else change.get("item")
        if row is None or not isinstance(item, str):
            raise stale
        building = change.get("to_building") if kind == "skill_move" else change.get("building")
        held = item not in row["items"] + row["building"] if kind == "skill_remove" else item in (row["building"] if building else row["items"])
        if not held:
            raise stale
        return dict(change)
    if kind.startswith(("role_", "bullet_")):
        title = change.get("new_title") if kind == "role_edit" else change.get("title")
        employer = change.get("new_employer") if kind == "role_edit" else change.get("employer")
        role = next((r for r in doc["roles"] if r["title"] == title and r["employer"] == employer), None)
        if role is None:
            raise stale
        if kind.startswith("bullet_") and change.get("after") not in [b["text"] for b in role["bullets"]]:
            raise stale
        if kind.startswith("role_") and (role["location"], role["end"]) != (change.get("location"), change.get("end")):
            raise stale
        return {**change, "master_only": role["master_only"]}
    if kind.startswith("cert_"):
        if change.get("after") not in master_text.splitlines():
            raise stale
        return dict(change)
    if kind.startswith("project_"):
        project = next((p for p in doc["projects"] if p["name"] == change.get("name") and p["text"] == change.get("after")), None)
        if project is None:
            raise stale
        return {**change, "master_only": project["master_only"]}
    raise VariantEditError("Unknown change type.")


def apply(variant_text: str, change: dict, master_text: str, choice: dict, *, variant_hash: str) -> str:
    if mr.content_hash(variant_text) != variant_hash:
        raise VariantEditError("This résumé changed since the preview; reload.")
    change = normalize_change(change, master_text)
    proposal = propose(variant_text, change, master_text, choice)
    if proposal["status"] != "applicable":
        raise VariantEditError(proposal["reason"] or "Nothing to apply to this résumé.")
    lines = variant_text.splitlines(keepends=True)
    eol = "\r\n" if lines and lines[0].endswith("\r\n") else "\n"
    op = proposal["op"]
    new = [text + eol for text in proposal["after"]]
    if op[0] == "insert":
        lines[op[1]:op[1]] = new
    elif op[0] == "replace":
        lines[op[1] - 1:op[1]] = new
    elif op[0] == "replace_pair":
        lines[op[1] - 1], lines[op[2] - 1] = new
    elif op[0] == "delete":
        del lines[op[1] - 1]
    updated = "".join(lines)
    introduced = set(check(updated, master_text)) - set(check(variant_text, master_text))
    if introduced:
        raise VariantEditError("Not applied: " + "; ".join(sorted(introduced)))
    return updated
