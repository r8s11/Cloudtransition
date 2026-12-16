import difflib
import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import master_resume as mr

MASTER = (Path(__file__).parent / "fixtures/base_cv/resume/master.md").read_text(encoding="utf-8")
TODAY = date(2026, 11, 21)


def edit(change, text=MASTER):
    return mr.apply_edit(text, change, base_hash=mr.content_hash(text), today=TODAY)


def changed_lines(before, after):
    return [line for line in difflib.ndiff(before.splitlines(), after.splitlines()) if line[:2] in ("- ", "+ ")]


def test_parse_reads_sections_with_lines_and_master_only_flags():
    doc = mr.parse(MASTER)
    assert doc["errors"] == []
    assert [c["name"] for c in doc["certifications"]] == ["AWS Certified Cloud Practitioner", "Microsoft Certified: Azure Fundamentals (AZ-900)"]
    scripting = next(r for r in doc["skills"] if r["category"] == "Scripting & Dev Tools")
    assert scripting["items"] == ["JavaScript", "Node.js", "Git", "Bash"]
    assert scripting["building"] == ["Python", "Docker", "Terraform"]
    itsm = next(r for r in doc["skills"] if r["category"] == "IT Service Management")
    assert itsm["items"][-1] == "ITIL-aligned incident, problem, and change workflows" and itsm["building"] == []
    roles = {r["employer"]: r for r in doc["roles"]}
    assert roles["Two Sigma"]["master_only"] and not roles["Peak Scientific"]["master_only"]
    assert not roles["Jounce Therapeutics"]["master_only"]  # date exception note, still in variants
    assert roles["Asset Inventories — Client: NY Ross Buying Office"]["bullets"][0]["bold"]
    assert MASTER.splitlines()[roles["Peak Scientific"]["employer_line"] - 1].startswith("**Peak Scientific**")
    assert [p["master_only"] for p in doc["projects"]] == [False, True]


def test_marking_a_skill_learned_changes_one_line_and_the_date():
    after, change = edit({"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Docker", "to_building": False})
    assert changed_lines(MASTER, after) == [
        "- Last updated: 2026-11-20", "+ Last updated: 2026-11-21",
        "- | **Scripting & Dev Tools** | JavaScript, Node.js, Git, Bash; currently building: Python, Docker, Terraform |",
        "+ | **Scripting & Dev Tools** | JavaScript, Node.js, Git, Bash, Docker; currently building: Python, Terraform |",
    ]
    assert change["type"] == "skill_move" and change["item"] == "Docker"


def test_emptying_the_building_tail_removes_it_and_adds_to_plain_rows():
    text, _ = edit({"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Python", "to_building": False})
    text, _ = mr.apply_edit(text, {"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Docker", "to_building": False}, base_hash=mr.content_hash(text), today=TODAY)
    text, _ = mr.apply_edit(text, {"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Terraform", "to_building": False}, base_hash=mr.content_hash(text), today=TODAY)
    assert "| **Scripting & Dev Tools** | JavaScript, Node.js, Git, Bash, Python, Docker, Terraform |" in text
    after, _ = edit({"type": "skill_add", "category": "Cloud", "item": "Box", "building": False})
    assert "| **Cloud** | AWS (EC2, S3, IAM, VPC), Microsoft Azure, Box |" in after
    after, _ = edit({"type": "skill_add", "category": "Cloud", "item": "Kubernetes", "building": True})
    assert "| **Cloud** | AWS (EC2, S3, IAM, VPC), Microsoft Azure; currently building: Kubernetes |" in after


def test_bullets_and_roles_are_inserted_in_place():
    key = "IT Service Delivery Specialist|Peak Scientific|Apr 2024"
    after, _ = edit({"type": "bullet_add", "role_key": key, "text": "Rolled out MFA to 200+ users", "bold": True})
    lines = after.splitlines()
    i = lines.index("- **Rolled out MFA to 200+ users**")
    assert lines[i - 1].startswith("- Maintained 95%+ SLA")
    first, _ = edit({"type": "bullet_add", "role_key": key, "text": "First bullet", "bold": False, "position": 0})
    assert first.splitlines()[first.splitlines().index("**Peak Scientific** — Westford, MA (Remote) | Apr 2024 – Feb 2026") + 2] == "- First bullet"
    role, _ = edit({"type": "role_add", "title": "Contract Technician", "employer": "Acme Corp", "location": "New York, NY",
                    "start": "May 2025", "end": "Dec 2025", "master_only": True})
    doc = mr.parse(role)
    order = [r["employer"] for r in doc["roles"]]
    assert order == ["Asset Inventories — Client: NY Ross Buying Office", "Two Sigma", "Acme Corp", "Peak Scientific", "Jounce Therapeutics"]
    added = next(r for r in doc["roles"] if r["employer"] == "Acme Corp")
    assert added["master_only"] and added["bullets"] == []
    assert "### Contract Technician _(master only — omitted from variants)_" in role


def test_invalid_or_stale_edits_write_nothing():
    key = "IT Service Delivery Specialist|Peak Scientific|Apr 2024"
    with pytest.raises(mr.MasterEditError):
        edit({"type": "bullet_edit", "role_key": key, "index": 0, "old_text": "not the bullet", "text": "x", "bold": False})
    for bad in ({"start": "2026-11", "end": "Dec 2026"}, {"start": "Foo 2026", "end": "Dec 2026"}, {"start": "Dec 2026", "end": "Jan 2026"}):
        with pytest.raises(mr.MasterEditError):
            edit({"type": "role_add", "title": "T", "employer": "E", "location": "L", "master_only": False, **bad})
    with pytest.raises(mr.MasterEditError):
        edit({"type": "skill_add", "category": "Cloud", "item": "A | B", "building": False})
    with pytest.raises(mr.MasterConflict):
        mr.apply_edit(MASTER, {"type": "skill_add", "category": "Cloud", "item": "Box", "building": False}, base_hash="0" * 64, today=TODAY)


def test_unparseable_section_is_read_only():
    damaged = MASTER.replace("**Peak Scientific** — Westford, MA (Remote) | Apr 2024 – Feb 2026", "Peak Scientific, Westford")
    doc = mr.parse(damaged)
    assert doc["errors"] and doc["errors"][0]["section"] == "experience"
    with pytest.raises(mr.MasterEditError):
        mr.apply_edit(damaged, {"type": "bullet_add", "role_key": "IT Support Technician|Asset Inventories — Client: NY Ross Buying Office|Jun 2026", "text": "x", "bold": False},
                      base_hash=mr.content_hash(damaged), today=TODAY)
    # Other sections stay editable.
    mr.apply_edit(damaged, {"type": "skill_add", "category": "Cloud", "item": "Box", "building": False}, base_hash=mr.content_hash(damaged), today=TODAY)


def test_bullet_edit_and_cert_and_project_edits():
    key = "IT Service Delivery Specialist|Peak Scientific|Apr 2024"
    after, change = edit({"type": "bullet_edit", "role_key": key, "index": 0,
                          "old_text": "Delivered Tier 1/2 support to 200+ employees across North America",
                          "text": "Delivered Tier 1/2 support to 200+ employees in North America and Europe", "bold": False})
    assert "- Delivered Tier 1/2 support to 200+ employees in North America and Europe" in after
    assert change["before"] == "Delivered Tier 1/2 support to 200+ employees across North America"
    after, _ = edit({"type": "cert_add", "name": "CompTIA Security+", "issuer": "CompTIA", "date": "Jan 2027"})
    assert "- **CompTIA Security+** — CompTIA (Jan 2027)" in after
    after, _ = edit({"type": "project_add", "name": "Home Lab", "text": "Proxmox cluster with Docker services", "master_only": False})
    assert after.rstrip().endswith("- **Home Lab** — Proxmox cluster with Docker services")
