import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import skill_inventory

SAMPLE = """\
# header comment
technical_skills:
  - category: Networking
    skills:
      - name: DNS
        proficiency: beginner

      - name: DHCP
        proficiency: beginner

  - category: Cloud
    skills:
      - name: Azure
        proficiency: beginner

soft_skills:
  - name: Communication
    proficiency: intermediate
"""


def names_of(path):
    data = yaml.safe_load(path.read_text())
    return {
        skill["name"]: skill
        for group in data["technical_skills"]
        for skill in group["skills"]
    }


def test_add_skill_lands_in_selected_category_and_keeps_comments(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(SAMPLE)

    row = skill_inventory.add_skill("VLANs", "Networking", "Intermediate", path=path, today="2026-11-23")
    text = path.read_text()

    assert row == {"name": "VLANs", "category": "Networking", "proficiency": "intermediate"}
    assert names_of(path)["VLANs"]["proficiency"] == "intermediate"
    assert names_of(path)["VLANs"]["evidence"][0].startswith("Self-assessed 2026-11-23")
    # The new entry stays inside Networking, and the hand-written comments survive.
    assert text.index("VLANs") < text.index("- category: Cloud")
    assert "# header comment" in text
    assert "soft_skills:" in text


def test_add_skill_quotes_names_that_would_break_yaml(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(SAMPLE)

    skill_inventory.add_skill('Exchange Online: "Hybrid"', "Cloud", "advanced", path=path)

    assert names_of(path)['Exchange Online: "Hybrid"']["proficiency"] == "advanced"


def test_bad_names_categories_levels_and_duplicates_write_nothing(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(SAMPLE)

    attempts = (
        ("DNS", "Networking", "advanced"),          # already recorded, different case
        ("Okta", "Nonexistent", "beginner"),         # unknown category
        ("Okta", "Cloud", "expert"),                 # level the form does not offer
        ("Okta", "Cloud", "unassessed"),
        ("   ", "Cloud", "beginner"),
        ("x" * 81, "Cloud", "beginner"),
        ("Okta\nInjected", "Cloud", "beginner"),
    )
    for attempt in attempts:
        try:
            skill_inventory.add_skill(*attempt, path=path)
        except ValueError:
            continue
        raise AssertionError(attempt)

    assert path.read_text() == SAMPLE


def test_categories_read_in_file_order(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(SAMPLE)
    assert skill_inventory.categories(path) == ["Networking", "Cloud"]


PLAN_SAMPLE = """\
# header comment
technical_skills:
  - category: Cloud
    skills:
      - name: Azure
        proficiency: beginner

skills_to_develop:
  # existing plan comment
  - skill: PowerShell
    priority: high
    reason: "already planned"
    target_proficiency: beginner

notes:
  - "keep me"
"""


def test_add_learning_appends_and_keeps_comments_and_notes(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(PLAN_SAMPLE)
    result = skill_inventory.add_learning(
        ["VLANs", "PowerShell", "Okta"],
        {"vlans": {"required": 3, "preferred": 1}, "okta": {"required": 0, "preferred": 2}},
        path=path,
    )
    assert result["added"] == ["VLANs", "Okta"] and result["already"] == ["PowerShell"]
    data = yaml.safe_load(path.read_text())
    plan = {e["skill"]: e for e in data["skills_to_develop"]}
    assert set(plan) == {"PowerShell", "VLANs", "Okta"}
    assert plan["VLANs"]["priority"] == "high" and plan["Okta"]["priority"] == "low"
    text = path.read_text()
    assert "# header comment" in text and "# existing plan comment" in text
    # New entries land inside skills_to_develop, before the notes section.
    assert text.index("VLANs") < text.index("notes:")
    assert data["notes"] == ["keep me"]


def test_add_learning_requires_a_develop_section_and_a_pick(tmp_path):
    path = tmp_path / "skills.yml"
    path.write_text(SAMPLE)  # no skills_to_develop
    try:
        skill_inventory.add_learning(["VLANs"], path=path)
        assert False, "accepted a file with no skills_to_develop"
    except ValueError:
        pass
    path.write_text(PLAN_SAMPLE)
    try:
        skill_inventory.add_learning([], path=path)
        assert False, "accepted an empty pick"
    except ValueError:
        pass
