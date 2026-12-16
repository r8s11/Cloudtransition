"""Local evidence for role prep and demand across saved job readings."""

import fcntl
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from html import escape
from pathlib import Path
from urllib.parse import quote, urlsplit, urlunsplit

import yaml

from core import agents, config, interview_view, skill_confirmed
from core.interview_editor import CLOSED_STATUSES
from core.skill_gap_aliases import ALIASES, TARGETS
from core.store import _atomic_write

JOB_ID = re.compile(r"[a-z0-9][a-z0-9-]{0,79}")
SECTIONS = ("required_skills", "preferred_skills")
EVIDENCE_KINDS = ("lab", "project", "work")
STRENGTH = {"required": 3, "preferred": 2, "alternative": 1}
LEARNING = {"Learn or improve", "Practice or verify", "Not recorded", "On your CV"}
PREP_STATUS_ORDER = ("offer", "onsite", "interviewing", "assessment", "screening")
EXAMPLE = re.compile(r"\b(?:e\.g\.|such as\b|for example\b|ideally\b|like\b)")
ALTERNATIVE = re.compile(r"\bor\b|\b(?:one|any|several) of\b|\s/\s")
PARENTHETICAL = re.compile(r"\([^()]*\)")
LEVELS = {"basic": 1, "beginner": 1, "intermediate": 2, "advanced": 3, "expert": 4}
LEVEL = re.compile(r"\b(basic|beginner|intermediate|advanced|expert)\b")
HANDS_ON = re.compile(r"\bhands[-‐‑ ]on\b|\badminist(?:er\w*|ration)\b")
WORK = re.compile(r"\b(?:deployed|managed|administered|implemented|configured|built|operated|maintained|troubleshot)\b")
FEEDBACK = re.compile(r"\b(?:feedback|practice|review|improve|struggled|missed|asked|couldn.t)\b", re.I)
_UNSET = object()
CHART_SIZE = 15  # bars in the demand chart: one screen, most demanded first


def _key(value: str) -> str:
    return " ".join(value.casefold().split())


def _items(row: dict, key: str) -> list:
    value = row.get(key)
    return value if isinstance(value, list) else []


def _rows(row: dict, key: str):
    return (item for item in _items(row, key) if isinstance(item, dict))


def _as_text(value) -> str:
    return value.strip() if isinstance(value, str) else ""


def _mapping(path: Path, load) -> dict | None:
    try:
        data = load(path.read_text(encoding="utf-8"))
    except (OSError, ValueError, yaml.YAMLError):
        return None
    return data if isinstance(data, dict) else None


def load_skill_inventory() -> dict | None:
    data = _mapping(config.SKILLS_FILE, yaml.safe_load)
    if data is None:
        return None
    for section in ("technical_skills", "soft_skills", "certifications", "skills_to_develop"):
        entries = data.get(section, [])
        if not isinstance(entries, list) or any(not isinstance(row, dict) for row in entries):
            return None
    for group in _rows(data, "technical_skills"):
        skills = group.get("skills", [])
        if not isinstance(skills, list) or any(not isinstance(row, dict) for row in skills):
            return None
    return data


def _load_base_cv() -> dict | None:
    path = Path(agents.AGENT_STATE) / "cv-adapter" / "outputs" / "base-cv.json"
    base = _mapping(path, json.loads)
    source = base.get("source") if base else None
    expected = source.get("sha256") if isinstance(source, dict) else None
    if expected:
        try:
            current = hashlib.sha256((config.WORKSPACE / "resume/master.md").read_bytes()).hexdigest()
        except OSError:
            return None
        if current != expected:
            return None
    return base


def load_current(*, inventory=_UNSET, jobs=_UNSET) -> dict:
    return analyze(
        readings_dir=Path(agents.AGENT_STATE) / "job-reader" / "outputs",
        inventory=load_skill_inventory() if inventory is _UNSET else inventory,
        base_cv=_load_base_cv(),
        jobs=_mapping(config.JOBS_FILE, yaml.safe_load) if jobs is _UNSET else jobs,
    )


def _posting_url(url: str) -> str:
    if not url or any(ch.isspace() or ord(ch) < 32 or ch == "\\" for ch in url):
        return ""
    try:
        parts = urlsplit(url)
        if parts.scheme not in {"http", "https"} or not parts.hostname or parts.username is not None:
            return ""
        _ = parts.port  # malformed ports raise ValueError
    except ValueError:
        return ""
    return urlunsplit((parts.scheme, parts.netloc.lower(), parts.path, parts.query, ""))


def _published(data: dict) -> datetime:
    provenance = data.get("provenance")
    stamp = provenance.get("published_at") if isinstance(provenance, dict) else None
    try:
        parsed = datetime.fromisoformat(_as_text(stamp or data.get("fetched_at")))
    except ValueError:
        return datetime.min.replace(tzinfo=timezone.utc)
    return parsed if parsed.tzinfo else parsed.replace(tzinfo=timezone.utc)


def _read_postings(root: Path) -> tuple[dict, dict, int, bool]:
    try:
        files = sorted(path for path in root.iterdir() if path.suffix == ".json")
    except FileNotFoundError:
        return {}, {}, 0, True
    except OSError:
        return {}, {}, 0, False

    postings, newest, invalid = {}, {}, 0
    for path in files:
        jid = path.stem
        try:
            if not JOB_ID.fullmatch(jid) or path.is_symlink() or not path.is_file():
                raise ValueError("invalid reading path")
            with path.open("rb") as file:
                raw = file.read(agents.MAX_STAGED_BYTES + 1)
            if len(raw) > agents.MAX_STAGED_BYTES:
                raise ValueError("reading too large")
            data = json.loads(raw)
            if (not isinstance(data, dict) or agents.reading_type_errors(data) or data["job_id"] != jid
                    or not data["title"].strip() or not data["company"].strip()):
                raise ValueError("invalid reading contract")
            url = _posting_url(data["source_url"])
            if not url:
                raise ValueError("invalid posting URL")
        except (OSError, ValueError, RecursionError):
            invalid += 1
            continue
        postings[jid] = data, url
        candidate = (_published(data), jid)
        if url not in newest or candidate > newest[url]:
            newest[url] = candidate
    aliases = {jid: newest[url][1] for jid, (_, url) in postings.items() if newest[url][1] != jid}
    return postings, aliases, invalid, True


def _matcher(names) -> re.Pattern:
    return re.compile("|".join(agents.skill_literal_pattern(name) for name in sorted(names, key=lambda n: (-len(n), n))))


def _evidence(inventory: dict, base: dict):
    names = {_key(name): canonical for canonical, aliases in ALIASES.items() for name in (canonical, *aliases)}
    facts = defaultdict(dict)

    def register(value):
        name = _as_text(value)
        if not name:
            return ""
        return names.setdefault(_key(name), name)

    technical = ((row, group.get("category")) for group in _rows(inventory, "technical_skills") for row in _rows(group, "skills"))
    for section, entries in (("technical_skills", technical), ("soft_skills", ((r, None) for r in _rows(inventory, "soft_skills"))),
                             ("certifications", ((r, None) for r in _rows(inventory, "certifications")))):
        for row, category in entries:
            name = register(row.get("name"))
            if name:
                fact = facts[name]
                fact["inventory"] = {"section": section, "name": row["name"], "proficiency": _as_text(row.get("proficiency")),
                                     "category": _as_text(category)}
                if any(isinstance(line, str) and WORK.search(_key(line)) for line in _items(row, "evidence")):
                    fact["hands_on"] = True
    for row in _rows(inventory, "skills_to_develop"):
        label = _as_text(row.get("skill"))
        for name in TARGETS.get(_key(label), ()) or (register(label),):
            if name:
                facts[name]["target"] = {"section": "skills_to_develop", "name": label, "proficiency": _as_text(row.get("target_proficiency"))}

    for section in ("skills", "certifications"):
        for group in _rows(base, section):
            lines = [n for n in _items(group, "source_lines") if type(n) is int and n > 0]
            items = _items(group, "items") if section == "skills" else [group.get("name")]
            for value in items:
                if name := register(value):
                    facts[name]["cv"] = {"name": value, "lines": lines}
            for value in _items(group, "in_progress"):
                if name := register(value):
                    facts[name]["in_progress"] = {"name": value, "lines": lines}

    matcher = _matcher(names)
    for role in _rows(base, "experience"):
        for bullet in _rows(role, "bullets"):
            text = _key(_as_text(bullet.get("text")))
            if not WORK.search(text):
                continue
            lines = [n for n in _items(bullet, "source_lines") if type(n) is int and n > 0]
            for match in matcher.finditer(text):
                name = names[match.group()]
                facts[name].update(cv={"name": name, "lines": lines}, hands_on=True)
    return names, facts, matcher


def _placement(text: str, start: int) -> str:
    groups = list(PARENTHETICAL.finditer(text))
    for group in groups:
        if group.start() <= start < group.end():
            return _placement(group.group()[1:-1], start - group.start() - 1)
    # An alternative in a parenthesis is local to that group, except when the
    # parenthesis directly qualifies the preceding name: “Meraki (or equivalent)”.
    if any(group.start() >= start and re.fullmatch(r"\s*\(or equivalent\)", text[group.start():group.end()])
           and not re.search(r"[,;]", text[start:group.start()]) for group in groups):
        return "alternative"
    outside = PARENTHETICAL.sub(lambda m: " " * len(m.group()), text)
    if EXAMPLE.search(outside, 0, start):
        return "context"
    return "alternative" if ALTERNATIVE.search(outside) else "direct"


def _label(text: str, info: dict, available: bool) -> str:
    if info.get("target"):
        # In the plan and already on the base CV: the plan entry is what is stale, not the skill.
        return "On your CV" if info.get("cv") else "Learn or improve"
    if info.get("in_progress"):
        return "Learn or improve"
    inv, cv = info.get("inventory"), info.get("cv")
    if not inv and not cv:
        return "Not recorded" if available else "Evidence unavailable"
    level = LEVEL.search(text)
    recorded = LEVELS.get(_key(inv["proficiency"])) if inv else None
    if ((level and (recorded is None or recorded < LEVELS[level.group()]))
            or (HANDS_ON.search(text) and not info.get("hands_on"))):
        return "Practice or verify"
    if inv and not cv:
        return "Document evidence" if available else "Evidence unavailable"
    return "Evidence found"


def _requirements(data: dict, names: dict, facts: dict, matcher, available: bool, linked: dict) -> tuple[list, bool]:
    structured = defaultdict(list)
    for item in agents.normalize_skill_mentions(data):
        structured[item["section"], item["index"]].append(item)
    results, unresolved = [], False
    for section in SECTIONS:
        for index, text in enumerate(data[section]):
            if not text.strip():
                continue
            cited = structured[section, index]
            needs_review = False
            for clause in _key(text).split(";"):
                if not clause.strip():
                    continue
                matches = {}
                candidates = [(item["name"], item["kind"], match.start()) for item in cited
                              if (match := re.search(agents.skill_literal_pattern(_key(item["name"])), clause))]
                if not cited:
                    candidates = [(names[match.group()], "direct", match.start()) for match in matcher.finditer(clause)]
                    unresolved |= any(ch.isspace() for ch in clause.strip())
                for raw_name, declared, start in candidates:
                    positions = (declared, _placement(clause, start))
                    kind = ("context" if "context" in positions else "alternative" if "alternative" in positions
                            else "required" if section == "required_skills" else "preferred")
                    name = names.get(_key(raw_name), _as_text(raw_name))
                    if not name:
                        continue
                    # A conflicting annotation for the same phrase cannot promote it to required.
                    previous = matches.get(name)
                    if previous is None or STRENGTH.get(kind, 0) < STRENGTH.get(previous, 0):
                        matches[name] = kind
                needs_review |= not matches
                for name, kind in matches.items():
                    if kind == "context":
                        continue
                    evidence = facts.get(name, {})
                    results.append(dict(skill=name, label=_label(clause, evidence, available), kind=kind,
                                        index=index, section=section, text=text, evidence=evidence,
                                        linked=linked.get(_key(name), [])))
            if needs_review:
                unresolved = True
                results.append(dict(skill="", label="Needs review", kind="review", index=index, section=section, text=text))
    results.sort(key=lambda row: (-STRENGTH.get(row["kind"], 0), row["index"]))
    return results, unresolved


def _interview_prompts(entry: dict, names: dict, matcher, requirements: list) -> list[dict]:
    """Practice material from what the interviewer asked or said, never from `interview_questions`
    (questions the user asks them; see core/interview_editor.TEXT_BLOCKS)."""
    prompts, seen = [], set()
    feedback = [_as_text(entry.get("interview_notes")), _as_text(entry.get("interview_preparation"))]
    feedback.extend(_as_text(event.get("notes")) for event in _rows(entry, "timeline"))
    lines = [line for text in feedback for line in text.splitlines() if FEEDBACK.search(line)]
    if not lines:
        return []
    extra = {_key(row["skill"]): row["skill"] for row in requirements
             if row["skill"] and _key(row["skill"]) not in names}
    if extra:
        names = names | extra
        matcher = _matcher(names)
    for line in lines:
        for match in matcher.finditer(_key(line)):
            name = names[match.group()]
            key = name, _key(line)
            if key not in seen:
                seen.add(key)
                prompts.append({"skill": name, "text": line.strip()})
    return prompts


def cv_row(category: str, rows: list[str]) -> str:
    """Best master Skills row for an inventory category: most shared words, then the tightest row; first row when none."""
    def words(text: str) -> set[str]:
        return {w for w in re.findall(r"[a-z0-9]+", _key(text)) if len(w) > 2 and w not in {"and", "the", "management", "tools"}}
    wanted = words(category or "")
    best = max(rows, key=lambda row: (len(wanted & words(row)), len(wanted & words(row)) / (len(words(row)) or 1)), default="")
    return best if wanted & words(best) else (rows[0] if rows else "")


def load_skill_evidence() -> dict:
    """Examples the user linked to a skill: {skill key: [{skill, kind, example}]}."""
    data = _mapping(config.SKILL_EVIDENCE_FILE, json.loads) or {}
    linked: dict = {}
    for row in data.get("entries") or []:
        if not isinstance(row, dict):
            continue
        skill, example = _as_text(row.get("skill")), _as_text(row.get("example"))
        if not skill or not example:
            continue
        kind = _as_text(row.get("kind")).casefold()
        linked.setdefault(_key(skill), []).append(
            {"skill": skill, "kind": kind if kind in EVIDENCE_KINDS else "project", "example": example}
        )
    return linked


def analyze(*, readings_dir: Path, inventory: dict | None, base_cv: dict | None, jobs: dict | None) -> dict:
    """Project current role prep and deduplicated posting demand without writes."""
    postings, aliases, invalid, available = _read_postings(readings_dir)
    confirmed_map = skill_confirmed.load()
    names, facts, matcher = _evidence(inventory or {}, base_cv or {})
    linked = load_skill_evidence()
    evidence_available = inventory is not None and base_cv is not None
    roles, demand, learn, unverified = {}, defaultdict(dict), set(), set()
    unresolved = 0
    spellings, recorded, document, on_cv, labels = {}, {}, set(), set(), defaultdict(set)
    # Demand comes from open IT applications plus readings of links not yet in the tracker;
    # closed (rejected/withdrawn/archived) and night-gig rows add nothing.
    tracked = {}
    for entry in _rows(jobs or {}, "active_applications"):
        if _as_text(entry.get("company")) and _as_text(entry.get("role")):
            tracked[agents.row_job_id(entry)] = entry
    attached, excluded = set(), set()
    for jid, (data, url) in postings.items():
        if jid in aliases:
            continue
        requirements, partial = _requirements(data, names, facts, matcher, evidence_available, linked)
        unresolved += partial
        roles[jid] = dict(job_id=jid, company=data["company"], title=data["title"], source_url=url, requirements=requirements,
                          interview_prompts=[], has_reading=True, status="")
        entry = tracked.get(jid)
        if entry is not None:
            if _as_text(entry.get("status")) in CLOSED_STATUSES or interview_view.track(entry) == "gig":
                excluded.add(jid)
                continue
            attached.add(jid)
        for row in requirements:
            if row["kind"] not in STRENGTH:
                continue
            key = _key(row["skill"])
            spellings.setdefault(key, row["skill"])
            best = demand[key].get(jid)
            if best is None or STRENGTH[row["kind"]] > STRENGTH[best]:
                demand[key][jid] = row["kind"]
            labels[key].add(row["label"])
            if row["label"] in LEARNING:
                learn.add(key)
            if row["label"] == "Not recorded":
                unverified.add(key)
            if row["label"] == "Document evidence":
                document.add(key)
            if row["evidence"].get("inventory"):
                recorded.setdefault(key, row["evidence"]["inventory"])
            if row["evidence"].get("cv") or row["evidence"].get("in_progress"):
                on_cv.add(key)

    def status(key: str) -> str:
        """What the chart says to do: learning (already planned), add (yours, not on the CV), verify, or record."""
        if "On your CV" in labels[key] or "Learn or improve" in labels[key]:
            return "learning"
        if key in unverified:
            return "record"
        if "Practice or verify" in labels[key]:
            return "verify"
        return "add"

    def ranked(keys) -> list[dict]:
        rows = []
        for key in keys:
            counts = dict.fromkeys(STRENGTH, 0)
            sources = []
            for jid, kind in sorted(demand[key].items()):
                counts[kind] += 1
                role = roles[jid]
                sources.append({"kind": kind, "attached": jid in attached,
                                **{field: role[field] for field in ("job_id", "company", "title", "source_url")}})
            rows.append(dict(skill=spellings[key], **counts, source_roles=sources, unverified=key in unverified,
                             open_applications=sum(s["attached"] for s in sources),
                             link_readings=sum(not s["attached"] for s in sources),
                             inventory=recorded.get(key), on_cv=key in on_cv, status=status(key),
                             confirmed=key in confirmed_map, have=(key in on_cv) or (key in confirmed_map),
                             anchor="gap-" + hashlib.sha1(key.encode()).hexdigest()[:8]))  # "C#" and "C++" must not collide
        # "Have it" (on the base CV, or confirmed) sinks; what is missing leads by demand.
        rows.sort(key=lambda row: (row["have"], -row["required"], -row["preferred"], _key(row["skill"])))
        return rows

    ranking = ranked(learn)
    # In demand and recorded in the inventory, but absent from the base CV: one click from the résumé.
    on_hand = ranked(document - learn - on_cv) if evidence_available else []
    # One picture of what postings want that the CV does not show yet; "have it" skills sink to the bottom.
    chart = sorted(ranking + on_hand, key=lambda row: (row["have"], -row["required"], -row["preferred"],
                                                         -row["alternative"], _key(row["skill"])))[:CHART_SIZE]

    for jid, source in aliases.items():
        data, _ = postings[jid]
        roles[jid] = {**roles[source], "job_id": jid, "company": data["company"], "title": data["title"]}
    for entry in _rows(jobs or {}, "active_applications"):
        company, title = _as_text(entry.get("company")), _as_text(entry.get("role"))
        if not company or not title:
            continue
        jid = agents.row_job_id(entry)
        if not jid:
            continue
        role = roles.setdefault(jid, dict(job_id=jid, source_url=_posting_url(_as_text(entry.get("job_url"))),
                                          requirements=[], has_reading=False))
        role.update(company=company, title=title, status=_as_text(entry.get("status")),
                    interview_prompts=_interview_prompts(entry, names, matcher, role["requirements"]))

    ordered = sorted(roles, key=lambda jid: (_key(roles[jid]["company"]), _key(roles[jid]["title"]), jid))
    default = next((jid for status in PREP_STATUS_ORDER for jid in ordered if roles[jid]["status"] == status), "")
    if not default:
        default = next((jid for jid in ordered if roles[jid]["has_reading"] and jid not in aliases), next(iter(ordered), ""))
    return dict(roles={jid: roles[jid] for jid in ordered}, ranking=ranking, on_hand=on_hand, chart=chart,
                role_aliases=aliases, default_job_id=default,
                coverage=dict(readings=len(postings) - len(aliases), invalid=invalid, unresolved=unresolved,
                              inventory_available=inventory is not None, base_cv_available=base_cv is not None,
                              readings_available=available, open_applications=len(attached),
                              link_readings=len(postings) - len(aliases) - len(attached) - len(excluded), excluded=len(excluded)))


def select_gaps_role(analysis: dict, requested: str | None) -> dict:
    roles = analysis["roles"]
    selected = requested if requested and JOB_ID.fullmatch(requested) and requested in roles else None
    return {
        "analysis": analysis,
        "role": roles.get(selected or analysis["default_job_id"]),
        "unknown_role": bool(requested and not selected),
    }


def report_path() -> Path:
    return config.SKILLS_FILE.with_name("job-skill-demand.generated.md")


def _markdown(text: str) -> str:
    return re.sub(r"([\\`*_\[\]|])", r"\\\1", escape(" ".join(text.split()), quote=False))


def render_report(analysis: dict, generated_at: datetime) -> str:
    coverage = analysis["coverage"]
    lines = [
        "# Job skill demand",
        "",
        f"Generated {generated_at.isoformat(timespec='seconds')} from {coverage['readings']} distinct saved postings.",
        f"Skipped readings: {coverage['invalid']}. Readings with unresolved requirements: {coverage['unresolved']}.",
        f"Skills inventory: {'available' if coverage['inventory_available'] else 'unavailable'}. "
        f"Current base CV: {'available' if coverage['base_cv_available'] else 'unavailable'}.",
        "",
        "Counts reflect postings read, not the job market. Unrecorded skills are not confirmed gaps.",
        "",
    ]
    if not analysis["ranking"]:
        return "\n".join([*lines, "No learning gaps ranked from the available evidence.", ""])
    lines.extend(["| Skill | Required | Preferred only | Alternative | Evidence |", "| --- | ---: | ---: | ---: | --- |"])
    for row in analysis["ranking"]:
        skill = _markdown(row["skill"])
        note = "Not recorded; verify" if row["unverified"] else "Learn or practice"
        lines.append(f"| {skill} | {row['required']} | {row['preferred']} | {row['alternative']} | {note} |")
    lines.extend(["", "## Source postings", ""])
    for row in analysis["ranking"]:
        lines.extend([f"### {_markdown(row['skill'])}", ""])
        for source in row["source_roles"]:
            label = _markdown(f"{source['company']} — {source['title']}")
            url = quote(source["source_url"], safe=":/?&=%#[]+@,;~!$*-_.")
            lines.append(f"- [{label}]({url}) ({source['kind']})")
        lines.append("")
    return "\n".join(lines)


def refresh_report(output: Path) -> dict:
    """Serialize snapshots across CLI and dashboard runs before atomically publishing."""
    with output.with_name(".job-skill-demand.lock").open("a", encoding="utf-8") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        analysis = load_current()
        coverage = analysis["coverage"]
        if (not coverage["readings_available"] or not (coverage["inventory_available"] or coverage["base_cv_available"])
                or (coverage["invalid"] and not coverage["readings"])):
            raise ValueError("Source data unavailable; the previous report was kept.")
        _atomic_write(output, render_report(analysis, datetime.now(timezone.utc)))
    return analysis
