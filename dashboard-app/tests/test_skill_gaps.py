import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import skill_gaps


def post(root, jid, url, required, *, preferred=(), mentions=(), published="2026-11-21T12:00:00Z"):
    (root / f"{jid}.json").write_text(json.dumps({
        "job_id": jid, "title": "Admin", "company": jid.removesuffix("-admin").title(),
        "source_url": url, "responsibilities": [], "required_skills": required,
        "preferred_skills": list(preferred), "language_requirements": [],
        "skill_mentions": list(mentions), "provenance": {"published_at": published},
    }))


def analysis(root, *, inventory=None, base=None, roles=()):
    return skill_gaps.analyze(
        readings_dir=root, inventory=inventory, base_cv=base,
        jobs={"active_applications": list(roles)},
    )


def test_counts_distinct_postings_after_alias_and_url_deduplication(tmp_path):
    post(tmp_path, "duplicate-admin", "https://EXAMPLE.com/1#old", ["Intune", "SQL"], published="2026-11-20T12:00:00Z")
    post(tmp_path, "retained-admin", "https://example.com/1#new", ["Administer Microsoft Intune and Entra ID", "Intune"], preferred=["MS Intune"])
    post(tmp_path, "rejected-admin", "https://example.com/2", ["MS Intune and Azure AD", "Meraki or equivalent"], preferred=["SQL"])
    (tmp_path / "broken.json").write_text("not-json")
    result = analysis(tmp_path, inventory={}, base={}, roles=[
        {"company": "Rejected", "role": "Admin", "status": "rejected", "interview_notes": "Not moving forward"},
        {"company": "Unread", "role": "Admin", "status": "interviewing"},
    ])

    assert (result["coverage"]["readings"], result["coverage"]["invalid"]) == (2, 1)
    assert result["role_aliases"] == {"duplicate-admin": "retained-admin"}
    counts = [(row["skill"], row["required"], row["preferred"], row["alternative"]) for row in result["ranking"]]
    # Session 38: the rejected posting adds no demand; the unattached reading still counts, labelled as a link.
    assert counts == [("Entra ID", 1, 0, 0), ("Intune", 1, 0, 0)]
    assert {source["job_id"] for source in result["ranking"][1]["source_roles"]} == {"retained-admin"}
    assert result["ranking"][1]["link_readings"] == 1 and result["ranking"][1]["open_applications"] == 0
    assert (result["coverage"]["excluded"], result["coverage"]["link_readings"]) == (1, 1)
    assert not result["roles"]["unread-admin"]["has_reading"]
    assert result["roles"]["rejected-admin"]["interview_prompts"] == []


def test_role_prep_separates_learning_evidence_and_interview_only_hints(tmp_path):
    requirements = ["Hands-on administration of Intune", "Python and Azure", "Experience with FluxCD", "Office 365", "Git"]
    post(tmp_path, "acme-admin", "https://example.com/1", requirements, mentions=[
        {"name": "FluxCD", "section": "required_skills", "index": 2, "kind": "direct"},
    ])
    inventory = {
        "technical_skills": [{"skills": [
            {"name": "Azure", "proficiency": "beginner"},
            {"name": "Intune", "proficiency": "beginner"},
            {"name": "Git", "proficiency": "advanced"},
        ]}],
        "skills_to_develop": [{"skill": "Python", "target_proficiency": "intermediate"}],
    }
    base = {"skills": [{"items": ["Git", "Azure", "Intune"], "source_lines": [31]}]}
    result = analysis(tmp_path, inventory=inventory, base=base, roles=[
        {"company": "Acme", "role": "Admin", "status": "assessment",
         "interview_notes": "They asked how I debug Terraform state.\nThey asked how I would configure FluxCD.",
         # Questions the user asks the interviewer are never practice material.
         "interview_questions": "How does your team use Kubernetes?"},
    ])

    assert result["default_job_id"] == "acme-admin"
    role = result["roles"]["acme-admin"]
    assert {row["skill"]: row["label"] for row in role["requirements"]} == {
        "Intune": "Practice or verify", "Python": "Learn or improve", "Azure": "Evidence found",
        "FluxCD": "Not recorded", "Microsoft 365": "Not recorded", "Git": "Evidence found",
    }
    assert {prompt["skill"] for prompt in role["interview_prompts"]} == {"Terraform", "FluxCD"}
    assert {row["skill"] for row in result["ranking"]} == {"Intune", "Python", "FluxCD", "Microsoft 365"}
    # Intune is on the base CV already; the others are not, so they can be added from Skill Gaps.
    assert {row["skill"] for row in result["ranking"] if not row["on_cv"]} == {"Python", "FluxCD", "Microsoft 365"}
    assert result["on_hand"] == []


def test_missing_evidence_and_uncertain_legacy_text_are_not_diagnosed(tmp_path):
    post(tmp_path, "acme-admin", "https://example.com/1", ["Expert PowerShell", "tooling such as Citrix", "Unrecognized API"])
    result = analysis(tmp_path, base={})
    counts = result["coverage"]
    assert not counts["inventory_available"] and counts["unresolved"] == 1
    assert result["ranking"] == []
    rows = result["roles"]["acme-admin"]["requirements"]
    assert any(row["skill"] == "PowerShell" and row["label"] == "Evidence unavailable" for row in rows)
    assert not any(row["skill"] == "Citrix" and row["kind"] == "required" for row in rows)
    assert any(row["text"] == "Unrecognized API" and row["label"] == "Needs review" for row in rows)


def test_inventory_only_skill_is_not_counted_as_learning_gap(tmp_path):
    post(tmp_path, "acme-admin", "https://example.com/1", ["Git"])
    result = analysis(tmp_path, inventory={"technical_skills": [{"skills": [{"name": "Git", "proficiency": "advanced"}]}]}, base={})
    assert result["roles"]["acme-admin"]["requirements"][0]["label"] == "Document evidence"
    assert result["ranking"] == []
    # Recorded and in demand but missing from the base CV: offered as a one-click add.
    assert [(row["skill"], row["required"], row["on_cv"]) for row in result["on_hand"]] == [("Git", 1, False)]


def test_on_hand_waits_for_both_evidence_sources(tmp_path):
    post(tmp_path, "acme-admin", "https://example.com/1", ["Git"])
    result = analysis(tmp_path, inventory={"technical_skills": [{"skills": [{"name": "Git", "proficiency": "advanced"}]}]}, base=None)
    assert result["on_hand"] == []


def test_cv_row_picks_the_master_row_an_inventory_category_belongs_to():
    rows = ["Endpoint Deployment & Lifecycle", "Microsoft 365 & Identity", "IT Service Management", "Infrastructure",
            "Networking & Security", "Cloud"]
    assert skill_gaps.cv_row("Cloud & Identity", rows) == "Cloud"
    assert skill_gaps.cv_row("Networking & Infrastructure", rows) == "Infrastructure"
    assert skill_gaps.cv_row("Endpoint & Device Management", rows) == "Endpoint Deployment & Lifecycle"
    assert skill_gaps.cv_row("Data & Databases", rows) == rows[0]
    assert skill_gaps.cv_row("Cloud", []) == ""


def test_chart_lists_most_demanded_with_status_and_unique_anchors(tmp_path):
    post(tmp_path, "acme-admin", "https://example.com/1", ["Git", "Python", "C#"])
    post(tmp_path, "beta-eng", "https://example.com/2", ["Git"])
    result = analysis(tmp_path, inventory={"technical_skills": [{"skills": [{"name": "Git", "proficiency": "advanced"}]}]}, base={})
    chart = result["chart"]
    assert chart[0]["skill"] == "Git" and chart[0]["required"] == 2
    assert chart[0]["status"] == "add"  # in inventory, not on the CV
    assert {r["status"] for r in chart if r["skill"] != "Git"} == {"record"}
    anchors = [r["anchor"] for r in chart]
    assert len(anchors) == len(set(anchors))  # C# keeps a distinct anchor


def test_chart_caps_at_chart_size(tmp_path):
    from core.skill_gap_aliases import ALIASES
    skills = sorted(ALIASES)[: skill_gaps.CHART_SIZE + 5]  # names the matcher knows
    post(tmp_path, "acme-admin", "https://example.com/1", skills)
    result = analysis(root=tmp_path, inventory={}, base={})  # both present: unrecorded skills become learnable
    assert len(result["chart"]) == skill_gaps.CHART_SIZE


def test_gig_and_closed_postings_add_no_demand(tmp_path):
    post(tmp_path, "bar-barback", "https://example.com/gig", ["Intune"])
    post(tmp_path, "old-admin", "https://example.com/old", ["Intune"])
    post(tmp_path, "live-admin", "https://example.com/live", ["SQL"])
    result = analysis(tmp_path, inventory={}, base={}, roles=[
        {"company": "Bar", "role": "Barback", "status": "applied", "track": "gig"},
        {"company": "Old", "role": "Admin", "status": "withdrawn"},
        {"company": "Live", "role": "Admin", "status": "applied"},
    ])
    assert [row["skill"] for row in result["ranking"]] == ["SQL"]
    assert result["ranking"][0]["open_applications"] == 1
    assert result["coverage"]["excluded"] == 2


def test_skill_on_the_base_cv_is_labelled_on_your_cv(tmp_path):
    """Session 39: a planned skill the base CV already shows is labelled, not "Learn or improve"."""
    post(tmp_path, "acme-admin", "https://example.com/1", ["Hands-on Git work"])
    inventory = {"skills_to_develop": [{"skill": "Git", "target_proficiency": "intermediate"}]}
    base = {"skills": [{"items": ["Git"], "source_lines": [5]}]}
    result = analysis(tmp_path, inventory=inventory, base=base, roles=[])
    row = next(r for r in result["ranking"] if r["skill"] == "Git")
    assert row["status"] == "learning" and row["on_cv"]
    from core import skill_gaps

    names, facts, matcher = skill_gaps._evidence(inventory, base)
    assert skill_gaps._label("Hands-on Git work", facts["Git"], True) == "On your CV"


def test_remove_learning_deletes_one_entry_and_refuses_stale(tmp_path):
    import pytest as _pytest
    from core import skill_inventory as si

    plan = tmp_path / "skills-inventory.yml"
    plan.write_text(
        "technical_skills: []\n"
        "skills_to_develop:\n"
        "  - skill: Git\n"
        "    priority: high\n"
        "    reason: demand\n"
        "    target_proficiency: intermediate\n"
        "\n"
        "  - skill: Docker\n"
        "    priority: low\n"
        "    reason: demand\n"
        "    target_proficiency: beginner\n",
        encoding="utf-8",
    )
    rev = si.file_rev(plan)
    out = si.remove_learning("git", rev, path=plan)
    import yaml as _yaml

    left = [e["skill"] for e in _yaml.safe_load(plan.read_text())["skills_to_develop"]]
    assert left == ["Docker"] and out["rev"] != rev
    with _pytest.raises(ValueError, match="changed since"):
        si.remove_learning("Docker", rev, path=plan)
    assert [e["skill"] for e in _yaml.safe_load(plan.read_text())["skills_to_develop"]] == ["Docker"]
