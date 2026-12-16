import shutil
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app
from core import agents, config, master_resume
from routes import runs

CSRF = {"X-Requested-With": "XMLHttpRequest"}
FIXTURES = Path(__file__).parent / "fixtures/base_cv/resume"


@pytest.fixture
def ws(tmp_path, monkeypatch):
    shutil.copytree(FIXTURES, tmp_path / "resume")
    (tmp_path / "agents/cv-adapter/outputs").mkdir(parents=True)
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path / "agents")
    monkeypatch.setattr(runs, "_warm_skill_catalog", lambda: None)
    return tmp_path


def test_tab_renders_master_sections_with_edit_controls(ws):
    html = TestClient(app).get("/").text
    assert 'id="tab-base-cv"' in html and 'id="page-base-cv"' in html
    page = html[html.index('id="page-base-cv"'):]
    assert "Scripting &amp; Dev Tools" in page and "Peak Scientific" in page
    assert '{"category": "Scripting \\u0026 Dev Tools", "item": "Docker", "to_building": false, "type": "skill_move"}' in page
    assert "Master only" in page and "United States Army Reserve" in page
    master_hash = master_resume.content_hash((ws / "resume/master.md").read_text())
    assert f'data-hash="{master_hash}"' in page


def test_unreadable_section_shows_banner_and_hides_its_controls(ws):
    master = ws / "resume/master.md"
    master.write_text(master.read_text().replace("**Peak Scientific** — Westford, MA (Remote) | Apr 2024 – Feb 2026", "Peak, Westford"))
    fragment = TestClient(app).get("/base-cv/sections").text
    assert "cannot read" in fragment and "line" in fragment
    experience = fragment[fragment.index('data-bcv-section="experience"'):fragment.index('data-bcv-section="certifications"')]
    assert "data-bcv-form" not in experience and "data-bcv-edit" not in experience
    assert 'data-bcv-section="skills"' in fragment and "data-bcv-form" in fragment


def test_preview_recomputes_for_a_chosen_row(ws):
    client = TestClient(app)
    edit = {"type": "skill_move", "category": "Scripting & Dev Tools", "item": "Docker", "to_building": False}
    body = client.post("/api/base-cv/save", headers=CSRF, json={"base_hash": master_resume.content_hash((ws / "resume/master.md").read_text()), "edit": edit}).json()
    preview = client.post("/api/base-cv/preview", headers=CSRF, json={"variant": "it-support-tech", "change": body["change"],
                                                                     "choice": {"row": "Microsoft 365 & Identity"}}).json()
    assert preview["after"] == ["| **Microsoft 365 & Identity** | M365 Admin Center, Entra ID (Azure AD), Intune MDM, Docker |"]
