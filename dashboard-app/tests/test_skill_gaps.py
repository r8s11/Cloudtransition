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
    assert counts == [("Entra ID", 2, 0, 0), ("Intune", 2, 0, 0), ("SQL", 0, 1, 0), ("Meraki", 0, 0, 1)]
    assert {source["job_id"] for source in result["ranking"][1]["source_roles"]} == {"retained-admin", "rejected-admin"}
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
         "interview_questions": "How did you debug Terraform state?\nHow would you configure FluxCD?"},
    ])

    assert result["default_job_id"] == "acme-admin"
    role = result["roles"]["acme-admin"]
    assert {row["skill"]: row["label"] for row in role["requirements"]} == {
        "Intune": "Practice or verify", "Python": "Learn or improve", "Azure": "Evidence found",
        "FluxCD": "Not recorded", "Microsoft 365": "Not recorded", "Git": "Evidence found",
    }
    assert {prompt["skill"] for prompt in role["interview_prompts"]} == {"Terraform", "FluxCD"}
    assert {row["skill"] for row in result["ranking"]} == {"Intune", "Python", "FluxCD", "Microsoft 365"}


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
