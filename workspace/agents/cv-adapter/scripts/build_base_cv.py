#!/usr/bin/env python3
"""Build the structured base CV JSON from resume/master.md.

Extraction only: every string comes from the markdown. No inference, no additions.
Source line numbers are 1-based master.md lines, computed from the current file.

    python3 workspace/agents/cv-adapter/scripts/build_base_cv.py workspace/agents/cv-adapter/outputs/base-cv.json
"""

from __future__ import annotations

import json
import os
import re
import sys
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[4]
sys.path.insert(0, str(ROOT / "dashboard-app"))
from core.master_resume import content_hash, parse  # noqa: E402

MASTER = ROOT / "resume" / "master.md"

ROLE_IDS = {
    "Asset Inventories — Client: NY Ross Buying Office": "ross",
    "Two Sigma": "two-sigma",
    "Peak Scientific": "peak",
    "Foundation Medicine (contract)": "foundation-medicine",
    "PSM Partners at Institute for Healthcare Improvement": "psm-partners",
    "Ventus Therapeutics": "ventus",
    "Pillar Biosciences": "pillar",
    "Jounce Therapeutics": "jounce",
    "Massachusetts General Hospital": "mgh",
}
PROJECT_IDS = {
    "PC Refresh Tracking Hub (Ross refresh, 2026)": "pc-refresh-tracker",
    "IT Management Playbook (2026)": "it-management-playbook",
    "Jira Service Management Implementation (Ventus)": "jira-sm-implementation",
    "SQL Server Infrastructure (Ventus)": "sql-server-infra",
    "OneView — MGH/BWH Radiology Windows 10 Upgrade": "oneview-win10",
    "Bug-Tracking Web App (MGH Radiation Oncology)": "bug-tracking-app",
}
# Claims CV Adapter must not make. Each entry drops once the master names any of its terms.
EVIDENCE_GAPS = {
    "ai_tools": ("absent", ["Claude", "ChatGPT", "Gemini", "Copilot", "Codex", "OpenCode", "LLM", "AI-assisted"],
                 "No AI tool is named in master.md. Must not be claimed."),
    "sccm_configmgr": ("absent", ["SCCM", "Configuration Manager", "ConfigMgr", "MECM"],
                       "Microsoft Configuration Manager / SCCM is not named in master.md. Intune, Autopilot and imaging are named instead."),
    "lexmark": ("absent", ["Lexmark"], "Printers appear only as generic supported devices; no printer brand or repair evidence exists."),
    "software_packaging": ("absent_as_named_practice", ["MSI", "PSADT", "packaging"],
                           "Software appears in equipment setup and troubleshooting; no packaging or deployment-package work is recorded."),
    "large_wan": ("absent", ["WAN"], "Multi-site support, Cisco Meraki and VPN are recorded. The term WAN and any WAN scale claim are not."),
    "powershell": ("absent", ["PowerShell"], "No PowerShell is recorded in master.md."),
    "mfa": ("absent", ["MFA", "multi-factor", "multifactor"], "Conditional Access may be named, but MFA policy enforcement is not."),
    "least_privilege": ("absent_as_named_practice", ["least privilege", "least-privilege"],
                        "Access controls and permissions are recorded, but never the term least privilege."),
    "runbooks_kb_articles": ("partial", ["runbook", "knowledge base", "KB article"],
                             "Ticket documentation and handoffs are recorded; authored knowledge-base articles or runbooks are not."),
    "influencing_negotiation": ("partial", ["negotiat", "influenc"],
                                "Cross-team partnership and a procurement are recorded; influencing or negotiation as a named skill is not."),
}
PHONE_RE = re.compile(r"^[\d().+\- ]{7,}$")


def slug(value: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", value.lower().replace("&", "and")).strip("-")


def _mentions(text: str, term: str) -> bool:
    return re.search(rf"(?<![A-Za-z]){re.escape(term)}", text, re.IGNORECASE) is not None


def _identity(lines: list[str], languages: list[str]) -> dict:
    name_line = next(i for i, l in enumerate(lines) if l.startswith("# "))
    contact_line = next(i for i, l in enumerate(lines) if "@" in l and " | " in l and not l.lstrip().startswith(("-", "<", "|")))
    availability = next(i for i, l in enumerate(lines) if l.startswith("Open to "))
    parts = [p.strip() for p in lines[contact_line].split(" | ")]
    links = {}
    for part in parts:
        if match := re.match(r"^\[([^\]]+)\]\(([^)]+)\)$", part):
            key = {"chinola.app": "website", "GitHub": "github", "LinkedIn": "linkedin"}.get(match.group(1), slug(match.group(1)))
            links[key] = match.group(2)
    location = parts[0] + (f" {parts[1]}" if len(parts) > 1 and parts[1].isdigit() else "")
    return {
        "name": lines[name_line][2:].strip(),
        "location": location,
        "phone": next((p for p in parts if PHONE_RE.match(p) and not p.isdigit()), ""),
        "email": next((p for p in parts if "@" in p), ""),
        "links": links,
        "availability_line": lines[availability],
        "languages": languages,
        "source_lines": [name_line + 1, contact_line + 1, availability + 1],
    }


def _bullets(role: dict, prefix: str) -> list[dict]:
    return [{"id": f"{prefix}-{n}", "text": b["text"], "emphasis_in_master": b["bold"], "source_lines": [b["line"]]}
            for n, b in enumerate(role["bullets"], 1)]


def build(text: str, built_at: datetime) -> dict:
    doc = parse(text)
    if doc["errors"]:
        first = doc["errors"][0]
        raise ValueError(f"master.md line {first['line']} in {first['section']} cannot be read: {first['text'].strip()}")
    lines = text.splitlines()
    last_updated = next((l.split(":", 1)[1].strip() for l in lines if l.startswith("Last updated:")), None)

    languages, skills = [], []
    for row in doc["skills"]:
        if row["category"] == "Languages":
            languages = row["items"]
            continue
        entry = {"category": row["category"], "items": row["items"], "source_lines": [row["line"]]}
        if row["building"]:
            entry["in_progress"] = row["building"]
        skills.append(entry)

    roles = []
    for role in doc["roles"]:
        role_id = ROLE_IDS.get(role["employer"]) or slug(role["employer"])
        entry = {
            "id": role_id, "title": role["title"], "employer": role["employer"], "location": role["location"],
            "start": role["start"], "end": role["end"],
            "variant_visibility": "master_only" if role["master_only"] else "all_variants",
            "source_lines": [role["heading_line"], role["employer_line"]],
            "bullets": _bullets(role, role_id),
        }
        if role["master_only"]:
            entry["variant_note"] = "Omitted from every variant by user decision (master.md header)."
        elif role["note"]:
            entry["variant_note"] = role["note"]
        if role["employer"] == "Jounce Therapeutics":
            entry["display_end_in_variants"] = "Jul 2022"
            entry["variant_note"] = "Variants show Jul 2021 – Jul 2022, absorbing Pillar's dates by user decision (master.md header)."
        roles.append(entry)

    military = doc["military"]
    projects = [{
        "id": PROJECT_IDS.get(p["name"]) or slug(p["name"]), "name": p["name"], "text": p["text"],
        "variant_visibility": "master_only" if p["master_only"] else "projects_variants", "source_lines": [p["line"]],
    } for p in doc["projects"]]

    rule_lines = [i + 1 for i, l in enumerate(lines) if l.startswith("- ") and i < next((j for j, x in enumerate(lines) if x.startswith("-->")), 0)]
    availability_line = next(i + 1 for i, l in enumerate(lines) if l.startswith("Open to "))
    gaps = {
        key: {"status": status, "search_terms": terms, "result": result}
        for key, (status, terms, result) in EVIDENCE_GAPS.items()
        if not any(_mentions(text, term) for term in terms)
    }
    return {
        "schema_version": "1.0",
        "kind": "base_cv",
        "built_at": built_at.isoformat(timespec="seconds"),
        "built_by": "build_base_cv.py (local, no model)",
        "source": {
            "file": "resume/master.md",
            "document_title": "MASTER RESUME — single source of truth",
            "last_updated": last_updated,
            "sha256": content_hash(text),
            "line_count": len(lines),
            "extraction_rule": "Every field below is copied or restructured from master.md only. Nothing inferred, nothing added. `source_lines` cite master.md line numbers.",
        },
        "identity": _identity(lines, languages),
        "certifications": [{"name": c["name"], "issuer": c["issuer"], "date": c["date"], "source_lines": [c["line"]]} for c in doc["certifications"]],
        "skills": skills,
        "experience": roles,
        "military_service": None if military is None else {
            "title": military["title"], "organization": military["employer"], "location": military["location"],
            "start": military["start"], "end": military["end"],
            "source_lines": [military["heading_line"], military["employer_line"]],
            "bullets": _bullets(military, "mil"),
        },
        "projects": projects,
        "constraints": {
            "master_only_omitted_from_variants": [r["id"] for r in roles if r["variant_visibility"] == "master_only"]
            + [p["id"] for p in projects if p["variant_visibility"] == "master_only"],
            "jounce_date_exception": "Variants display Jul 2021 – Jul 2022; master records Jul 2021 – Feb 2022.",
            "tenure_claim": "The '10+ years' tenure claim is the user's decision (master.md header). Use only the dates in experience.",
            "no_education_section": "SNHU was discontinued; must not appear (resume/CLAUDE.md).",
            "certifications_only_earned": "Do not list in-progress or expired certifications (resume/CLAUDE.md).",
            "work_model": "The availability line records Roosevelt's availability, not any job's work model. A tailored CV must not claim onsite, hybrid, or remote for a posting that does not state it.",
            "civil_service_title": "IT Project Specialist (95710) is a posting's civil service title, not Roosevelt's title. It must not appear as his title or headline.",
            "source_lines": rule_lines + [availability_line],
        },
        "evidence_gaps": gaps,
    }


def main(out_path: Path) -> int:
    try:
        base = build(MASTER.read_text(encoding="utf-8"), datetime.now(timezone.utc))
    except (OSError, ValueError, StopIteration) as exc:
        print(f"Base CV not rebuilt: {exc or 'master.md is missing its name, contact or availability line'}", file=sys.stderr)
        return 1
    tmp = None
    try:
        with tempfile.NamedTemporaryFile("w", encoding="utf-8", dir=out_path.parent, suffix=".tmp", delete=False) as handle:
            tmp = Path(handle.name)
            handle.write(json.dumps(base, indent=2, ensure_ascii=False) + "\n")
        os.replace(tmp, out_path)
    except OSError as exc:
        if tmp and tmp.exists():
            tmp.unlink()
        print(f"Base CV not rebuilt: could not write {out_path}: {exc}. The previous copy was kept.", file=sys.stderr)
        return 1
    roles = base["experience"]
    print(f"Rebuilt {out_path.name}: roles={len(roles)} bullets={sum(len(r['bullets']) for r in roles)} "
          f"skills={len(base['skills'])} certs={len(base['certifications'])} projects={len(base['projects'])}")
    return 0


if __name__ == "__main__":
    sys.exit(main(Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "workspace/agents/cv-adapter/outputs/base-cv.json"))
