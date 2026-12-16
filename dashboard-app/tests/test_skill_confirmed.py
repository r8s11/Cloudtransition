"""The 'I have this' confirmed-skills store and its push-down effect on priorities."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from core import config, skill_confirmed, skill_gaps  # noqa: E402
from test_skill_gaps import analysis, post  # noqa: E402


def test_set_confirm_and_undo(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SKILLS_FILE", tmp_path / "skills-inventory.yml")
    assert skill_confirmed.load() == {}
    assert skill_confirmed.set_confirmed("Azure", True) == {"skill": "Azure", "confirmed": True}
    skill_confirmed.set_confirmed("VLANs", True)
    assert set(skill_confirmed.load()) == {"azure", "vlans"}
    skill_confirmed.set_confirmed("Azure", False)
    assert set(skill_confirmed.load()) == {"vlans"}
    assert (tmp_path / "skills-confirmed.yml").is_file()


def test_confirm_rejects_bad_names(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "SKILLS_FILE", tmp_path / "skills-inventory.yml")
    for bad in ("", "   ", "x" * 81):
        try:
            skill_confirmed.set_confirmed(bad, True)
            assert False, f"accepted {bad!r}"
        except ValueError:
            pass


def test_confirmed_skills_sink_below_higher_demand_gaps(tmp_path, monkeypatch):
    monkeypatch.setattr(skill_gaps.skill_confirmed, "load", lambda: {"git": "2026-11-24"})
    post(tmp_path, "acme-admin", "https://example.com/1", ["Git", "Python"])
    post(tmp_path, "beta-eng", "https://example.com/2", ["Git"])
    result = analysis(tmp_path, inventory={}, base={})
    assert [r["skill"] for r in result["chart"]] == ["Python", "Git"]
    assert result["chart"][0]["confirmed"] is False and result["chart"][1]["confirmed"] is True
    assert [r["skill"] for r in result["ranking"]] == ["Python", "Git"]


def test_on_base_cv_skills_sink_even_without_confirm(tmp_path, monkeypatch):
    # Intune is on the base CV (a listed item, no hands-on bullet) and postings want
    # hands-on, so it is a "verify" gap with on_cv=True. It must sink below Python,
    # which is missing, even though Intune is demanded more.
    monkeypatch.setattr(skill_gaps.skill_confirmed, "load", lambda: {})
    base = {"skills": [{"items": ["Intune"], "source_lines": [1]}]}
    post(tmp_path, "acme-admin", "https://example.com/1", ["Hands-on administration of Intune", "Python"])
    post(tmp_path, "beta-eng", "https://example.com/2", ["Hands-on administration of Intune"])
    result = analysis(tmp_path, inventory={}, base=base)
    chart = result["chart"]
    assert [r["skill"] for r in chart] == ["Python", "Intune"]
    assert chart[1]["on_cv"] is True and chart[1]["have"] is True and chart[1]["confirmed"] is False
    assert chart[0]["have"] is False


def test_confirm_endpoint_requires_csrf_and_marks(tmp_path, monkeypatch):
    from fastapi.testclient import TestClient
    import app as module
    monkeypatch.setattr(config, "SKILLS_FILE", tmp_path / "skills-inventory.yml")
    client = TestClient(module.app)
    assert client.post("/api/skills/confirm", json={"skill": "Azure"}).status_code == 403
    headers = {"X-Requested-With": "XMLHttpRequest"}
    r = client.post("/api/skills/confirm", json={"skill": "Azure", "confirmed": True}, headers=headers)
    assert r.status_code == 200 and r.json() == {"skill": "Azure", "confirmed": True}
    assert "azure" in skill_confirmed.load()
    r = client.post("/api/skills/confirm", json={"skill": "Azure", "confirmed": False}, headers=headers)
    assert r.status_code == 200 and skill_confirmed.load() == {}
    assert client.post("/api/skills/confirm", json={"skill": ""}, headers=headers).status_code == 400
