import importlib.util
import json
import os
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

import pytest

DASHBOARD = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(DASHBOARD))

from core import agents, config, master_resume, skill_gaps

SCRIPT = DASHBOARD.parent / "workspace/agents/cv-adapter/scripts/build_base_cv.py"
FIXTURE = Path(__file__).parent / "fixtures/base_cv/resume/master.md"
spec = importlib.util.spec_from_file_location("build_base_cv", SCRIPT)
builder = importlib.util.module_from_spec(spec)
spec.loader.exec_module(builder)
WHEN = datetime(2026, 11, 21, 12, 0, tzinfo=timezone.utc)


def test_build_reflects_the_current_master_without_hardcoded_facts():
    text = FIXTURE.read_text(encoding="utf-8")
    base = builder.build(text, WHEN)
    assert base["built_at"] == "2026-11-21T12:00:00+00:00" and "build_note" not in base
    assert base["source"]["sha256"] == master_resume.content_hash(text)
    assert base["source"]["last_updated"] == "2026-11-20"
    assert base["identity"]["email"] == "Roosevelt.example@gmail.com"
    assert base["identity"]["phone"] == "555-010-2353"
    assert base["identity"]["languages"] == ["English (native)", "Spanish (native — bilingual)"]
    scripting = next(s for s in base["skills"] if s["category"] == "Scripting & Dev Tools")
    assert scripting["in_progress"] == ["Python", "Docker", "Terraform"]
    assert scripting["source_lines"] == [text.splitlines().index(next(l for l in text.splitlines() if "Scripting" in l)) + 1]
    roles = {r["employer"]: r for r in base["experience"]}
    assert roles["Two Sigma"]["variant_visibility"] == "master_only" and roles["Peak Scientific"]["id"] == "peak"
    assert [b["id"] for b in roles["Peak Scientific"]["bullets"]] == ["peak-1", "peak-2"]
    assert roles["Jounce Therapeutics"]["display_end_in_variants"] == "Jul 2022"
    assert "two-sigma" in base["constraints"]["master_only_omitted_from_variants"]
    assert base["constraints"]["civil_service_title"].startswith("IT Project Specialist (95710)")
    assert builder.build(text, WHEN) == base


def test_new_employer_and_learned_skill_update_ids_and_evidence_gaps():
    text = FIXTURE.read_text(encoding="utf-8")
    text, _ = master_resume.apply_edit(text, {"type": "role_add", "title": "Contractor", "employer": "Acme Corp", "location": "NYC",
                                              "start": "May 2025", "end": "Dec 2025", "master_only": False},
                                       base_hash=master_resume.content_hash(text), today=WHEN.date())
    before = builder.build(FIXTURE.read_text(encoding="utf-8"), WHEN)
    assert "powershell" in before["evidence_gaps"] and "ai_tools" in before["evidence_gaps"]
    text, _ = master_resume.apply_edit(text, {"type": "skill_add", "category": "Scripting & Dev Tools", "item": "PowerShell", "building": False},
                                       base_hash=master_resume.content_hash(text), today=WHEN.date())
    after = builder.build(text, WHEN)
    assert next(r for r in after["experience"] if r["employer"] == "Acme Corp")["id"] == "acme-corp"
    assert "powershell" not in after["evidence_gaps"]
    assert all(gap["status"] != "present" for gap in after["evidence_gaps"].values())
    assert "line" not in json.dumps(after["evidence_gaps"])


def test_main_writes_atomically_and_keeps_old_copy_on_failure(tmp_path, monkeypatch):
    master = tmp_path / "master.md"
    shutil.copy(FIXTURE, master)
    monkeypatch.setattr(builder, "MASTER", master)
    out = tmp_path / "out" / "base-cv.json"
    out.parent.mkdir()
    assert builder.main(out) == 0
    good = out.read_bytes()
    monkeypatch.setattr(builder.os, "replace", lambda *a: (_ for _ in ()).throw(OSError("read-only")))
    assert builder.main(out) == 1
    assert out.read_bytes() == good
    assert not list(out.parent.glob("*.tmp"))


def test_skill_gaps_accepts_the_rebuilt_copy(tmp_path, monkeypatch):
    (tmp_path / "resume").mkdir()
    shutil.copy(FIXTURE, tmp_path / "resume/master.md")
    out = tmp_path / "agents/cv-adapter/outputs/base-cv.json"
    out.parent.mkdir(parents=True)
    monkeypatch.setattr(builder, "MASTER", tmp_path / "resume/master.md")
    assert builder.main(out) == 0
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path / "agents")
    loaded = skill_gaps._load_base_cv()
    assert loaded is not None and loaded["source"]["sha256"] == master_resume.content_hash((tmp_path / "resume/master.md").read_text())


def test_build_base_cv_card_runs_the_local_script_without_a_model():
    from routes import runs

    cfg = config.SKILL_RUNNERS["cv-base"]
    spec, _ = runs._resolve_run(cfg, runs.RunRequest(skill="cv-base"))
    assert spec == {"kind": "shell", "argv": [sys.executable, "workspace/agents/cv-adapter/scripts/build_base_cv.py",
                                              "workspace/agents/cv-adapter/outputs/base-cv.json"]}
    assert runs.runner_engine(cfg)["tier"] == "local"
