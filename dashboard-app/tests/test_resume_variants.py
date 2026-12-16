import shutil
import sys
from datetime import date
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import master_resume as mr
from core import resume_variants as rv

FIXTURES = Path(__file__).parent / "fixtures/base_cv/resume"
MASTER = (FIXTURES / "master.md").read_text(encoding="utf-8")
SYSTEMS = (FIXTURES / "systems-infra/resume-2026-10-systems-infra.md").read_text(encoding="utf-8")
SUPPORT = (FIXTURES / "it-support-tech/resume-2026-10-it-support-tech.md").read_text(encoding="utf-8")
ROSS = "IT Support Technician|Asset Inventories — Client: NY Ross Buying Office|Jun 2026"


def save(edit, text=MASTER):
    return mr.apply_edit(text, edit, base_hash=mr.content_hash(text), today=date(2026, 11, 21))


def apply(variant, change, master, choice=None):
    return rv.apply(variant, change, master, choice or {}, variant_hash=mr.content_hash(variant))


def test_newest_variant_picks_latest_month(tmp_path):
    shutil.copytree(FIXTURES, tmp_path / "resume")
    newer = tmp_path / "resume/systems-infra/resume-2026-11-systems-infra.md"
    newer.write_text(SYSTEMS)
    (tmp_path / "resume/systems-infra/notes-systems-infra.md").write_text("x")
    assert rv.newest_variant(tmp_path / "resume", "systems-infra") == newer
    assert rv.newest_variant(tmp_path / "resume", "devops-cloud") is None


def test_learned_skill_updates_existing_row_or_proposes_a_new_one():
    master, change = save({"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Docker", "to_building": False})
    systems = rv.propose(SYSTEMS, change, master)
    assert systems["status"] == "applicable" and systems["row"] == "Scripting & Dev Tools"
    assert systems["after"] == ["| **Scripting & Dev Tools** | JavaScript, Git, Bash, Docker; currently building: Python |"]
    support = rv.propose(SUPPORT, change, master)
    assert support["status"] == "applicable" and support["row"] == "__new__"
    assert support["after"] == ["| **Scripting & Dev Tools** | Docker |"]
    updated = apply(SUPPORT, change, master)
    lines = updated.splitlines()
    assert lines.index("| **Scripting & Dev Tools** | Docker |") == lines.index("| **Languages** | English (native), Spanish (native — bilingual) |") - 1
    other = apply(SUPPORT, change, master, {"row": "Microsoft 365 & Identity"})
    assert "| **Microsoft 365 & Identity** | M365 Admin Center, Entra ID (Azure AD), Intune MDM, Docker |" in other
    assert rv.propose(SYSTEMS, change, master)["rows"] == ["Cloud & Identity", "Scripting & Dev Tools"]


def test_reworded_bullet_is_matched_and_replaced_only_on_apply():
    old = "Built a JavaScript tracker to replace Excel in the refresh queue I managed. Scanned barcodes and printed status reports."
    master, change = save({"type": "bullet_edit", "role_key": ROSS, "index": 1, "old_text": old,
                           "text": "Built a JavaScript tracker that replaced Excel for my refresh queue, with barcode scanning and CSV export.", "bold": False})
    proposal = rv.propose(SYSTEMS, change, master)
    assert proposal["status"] == "applicable"
    assert proposal["before"] == ["- Built a JavaScript tracker that replaced Excel for the refresh queue, with barcode scanning and status reports."]
    assert rv.propose(SUPPORT, change, master)["status"] == "not_matched"
    updated = apply(SYSTEMS, change, master, {"match": proposal["before"][0]})
    assert "- Built a JavaScript tracker that replaced Excel for my refresh queue, with barcode scanning and CSV export." in updated
    assert sum(a != b for a, b in zip(SYSTEMS.splitlines(), updated.splitlines())) == 1
    with pytest.raises(rv.VariantEditError):
        apply(SYSTEMS, change, master, {"match": "- something else"})


def test_master_only_content_is_never_offered():
    master, change = save({"type": "bullet_add", "role_key": "Desktop Support Engineer|Two Sigma|Feb 2026", "text": "Ran floor walks", "bold": False})
    assert {rv.propose(v, change, master)["status"] for v in (SYSTEMS, SUPPORT)} == {"not_offered"}
    master, change = save({"type": "role_add", "title": "Advisor", "employer": "Secret Co", "location": "NYC",
                           "start": "Jan 2025", "end": "Mar 2025", "master_only": True})
    assert rv.propose(SYSTEMS, change, master)["status"] == "not_offered"
    master, change = save({"type": "role_add", "title": "Contractor", "employer": "Acme Corp", "location": "New York, NY",
                           "start": "May 2025", "end": "Dec 2025", "master_only": False})
    added = apply(SYSTEMS, change, master)
    assert added.index("### Contractor") < added.index("### IT Service Delivery Specialist")
    assert "**Acme Corp** — New York, NY | May 2025 – Dec 2025" in added


def test_bullet_and_cert_additions_follow_the_role_and_section():
    master, change = save({"type": "bullet_add", "role_key": ROSS, "text": "Shipped a status dashboard", "bold": True})
    updated = apply(SUPPORT, change, master)
    lines = updated.splitlines()
    assert lines[lines.index("- Helped refresh approximately 100 Windows endpoints with Autopilot and Intune.") + 1] == "- **Shipped a status dashboard**"
    master, change = save({"type": "cert_add", "name": "CompTIA Security+", "issuer": "CompTIA", "date": "Jan 2027"})
    assert "- **CompTIA Security+** — CompTIA (Jan 2027)" in apply(SYSTEMS, change, master)
    assert rv.propose(SUPPORT, change, master)["status"] == "not_offered"


def test_check_blocks_new_invented_metrics_and_master_only_leaks():
    assert rv.check(SYSTEMS, MASTER) == []
    assert any("500+" in p for p in rv.check(SYSTEMS.replace("Zendesk", "Zendesk for 500+ users"), MASTER))
    assert any("Two Sigma" in p for p in rv.check(SYSTEMS + "\nTwo Sigma\n", MASTER))
    assert any("employer" in p.lower() for p in rv.check(SYSTEMS.replace("**Peak Scientific**", "**Peak Labs**"), MASTER))
    master, change = save({"type": "bullet_add", "role_key": ROSS, "text": "Supported 900+ users", "bold": False})
    with pytest.raises(rv.VariantEditError):
        apply(SYSTEMS, change, MASTER)  # master text without the new metric
    with pytest.raises(rv.VariantEditError):
        rv.apply(SYSTEMS, change, master, {}, variant_hash="0" * 64)


def test_real_variants_pass_their_own_check():
    root = Path(__file__).resolve().parents[2] / "resume"
    master = (root / "master.md").read_text(encoding="utf-8")
    for variant in rv.VARIANTS:
        path = rv.newest_variant(root, variant)
        if path:
            assert rv.check(path.read_text(encoding="utf-8"), master) == [], path.name


def test_forged_changes_cannot_reach_a_resume():
    master, change = save({"type": "bullet_add", "role_key": ROSS, "text": "Shipped a status dashboard", "bold": False})
    with pytest.raises(rv.VariantEditError):
        apply(SUPPORT, {**change, "after": "Led a 50-person team"}, master)
    two_sigma = {**change, "title": "Desktop Support Engineer", "employer": "Two Sigma", "master_only": False,
                 "after": "Provided white-glove support to 1,700+ end users at all levels including C-suite"}
    with pytest.raises(rv.VariantEditError):
        apply(SYSTEMS, two_sigma, master)  # master says Two Sigma is master-only, whatever the browser sent
    with pytest.raises(rv.VariantEditError):
        apply(SYSTEMS, {"type": "skill_add", "category": "Cloud", "item": "Kubernetes", "building": False}, master)
