import sys
from pathlib import Path

from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app
from core import config
from routes import runs
from test_skill_gaps import post
from test_skill_gaps_run import workspace


def test_role_prep_deep_link_keeps_independent_demand_and_tailor(workspace, monkeypatch):
    reader, _, _ = workspace
    post(reader / "outputs", "acme-admin", "https://example.com/acme", ["Intune"], preferred=["PowerShell"])
    post(reader / "outputs", "closed-admin", "https://example.com/closed", ["Intune"])
    post(reader / "outputs", "unsafe-admin", "javascript:alert(1)", ["Intune"])
    config.JOBS_FILE.write_text("""active_applications:
  - {company: Acme, role: Admin, status: new_lead}
  - company: Closed
    role: Admin
    status: rejected
    interview_notes: 'They asked: how would you debug Intune? <script>unsafeMarker()</script>'
  - {company: Unread, role: Admin, status: interviewing}
""")
    monkeypatch.setattr(runs, "_warm_skill_catalog", lambda: None)
    client = TestClient(app)

    html = client.get("/?skill_job=closed-admin").text
    assert 'value="closed-admin" selected' in html
    assert "how would you debug Intune?" in html
    assert "&lt;script&gt;unsafeMarker()&lt;/script&gt;" in html
    assert 'href="javascript:alert(1)"' not in html
    assert 'href="/?skill_job=acme-admin#skills"' in html
    assert 'data-agent-fill="cv-tailor" data-agent-input="acme-admin"' in html

    fragment = client.get("/skills/gaps?skill_job=unread-admin")
    assert fragment.status_code == 200 and fragment.headers["cache-control"] == "no-store"
    assert 'value="unread-admin" selected' in fragment.text
    assert "Read posting in Interviews" in fragment.text
    assert "2 distinct saved postings" in fragment.text and "Demand across postings" in fragment.text
    assert "PowerShell" in fragment.text
    assert "unsafeMarker" not in fragment.text
    # Session 38: a rejected application's posting is no longer a demand source.
    assert "https://example.com/closed" not in fragment.text
    assert "Requested role not found" in client.get("/skills/gaps?skill_job=../../unsafe").text


def test_malformed_inventory_is_unavailable_not_a_claimed_gap(workspace, monkeypatch):
    reader, _, _ = workspace
    post(reader / "outputs", "acme-admin", "https://example.com/acme", ["Intune"])
    config.SKILLS_FILE.write_text("technical_skills: [broken")
    monkeypatch.setattr(runs, "_warm_skill_catalog", lambda: None)

    client = TestClient(app)
    assert client.get("/?skill_job=acme-admin").status_code == 200
    response = client.get("/skills/gaps?skill_job=acme-admin")
    assert response.status_code == 200
    assert "Skills inventory unavailable" in response.text
    assert "Evidence unavailable" in response.text
    assert "Not recorded" not in response.text
