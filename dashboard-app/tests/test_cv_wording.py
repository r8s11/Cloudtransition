import json
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app
from core import agents, config, cv_wording
from routes import runs

CSRF = {"X-Requested-With": "XMLHttpRequest"}
FACTS = {"role_key": "IT Support Technician|Asset Inventories — Client: NY Ross Buying Office|Jun 2026",
         "did": "built a tracker in JavaScript for the refresh queue", "tools": ["JavaScript", "Excel"],
         "numbers": ["100"], "outcome": "replaced Excel for about 100 laptops"}


@pytest.fixture
def state(tmp_path, monkeypatch):
    monkeypatch.setattr(agents, "AGENT_STATE", tmp_path)
    return tmp_path / "cv-adapter"


def suggest(state, run_id, text):
    folder = state / "staging" / run_id
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "suggestion.json").write_text(json.dumps({"bullet": text}) if isinstance(text, str) else text)
    return folder / "suggestion.json"


@pytest.mark.parametrize("text,reason", [
    ("Built a JavaScript tracker that replaced Excel for 100 laptops", None),
    ("Built a JavaScript tracker that replaced Excel for 250 laptops", "250"),
    ("Built a Python tracker that replaced Excel", "Python"),
    ("Built a JavaScript tracker with docker deployment", "Docker"),
    ("Built a JavaScript tracker at Two Sigma", "Two Sigma"),
    ("", "empty"),
    ("x" * 401, "long"),
])
def test_validate_accepts_only_facts_backed_wording(state, text, reason):
    bullet, why = cv_wording.validate(suggest(state, "r1", text), FACTS)
    if reason is None:
        assert (bullet, why) == (text, None)
    else:
        assert bullet is None and reason.casefold() in why.casefold()


def test_validate_rejects_unreadable_suggestions(state):
    path = suggest(state, "r1", "placeholder")
    path.write_text("not json")
    assert cv_wording.validate(path, FACTS)[0] is None
    assert cv_wording.validate(state / "missing.json", FACTS)[0] is None


def test_stage_facts_validates_and_finish_publishes_then_cleans_up(state):
    for bad in ({**FACTS, "did": ""}, {**FACTS, "tools": "JavaScript"}, {**FACTS, "numbers": ["1"] * 11}, {**FACTS, "did": "x" * 601}):
        with pytest.raises(cv_wording.WordingError):
            cv_wording.stage_facts(bad)
    token = cv_wording.stage_facts(FACTS)
    assert len(token) == 32 and (state / "staging" / f"facts-{token}.json").is_file()
    assert cv_wording.prepare("a" * 32) is None
    suggest(state, "a" * 32, "Built a JavaScript tracker that replaced Excel for 100 laptops")
    assert "accepted" in cv_wording.finish("a" * 32, token, True)
    assert cv_wording.load_result("a" * 32) == {"bullet": "Built a JavaScript tracker that replaced Excel for 100 laptops"}
    assert not (state / "staging" / ("a" * 32)).exists() and not (state / "staging" / f"facts-{token}.json").exists()
    token = cv_wording.stage_facts(FACTS)
    cv_wording.prepare("b" * 32)
    cv_wording.finish("b" * 32, token, False)
    assert "reason" in cv_wording.load_result("b" * 32)


def test_wording_runs_stage_facts_through_the_run_endpoint(state, monkeypatch):
    client = TestClient(app)
    token = client.post("/api/base-cv/facts", headers=CSRF, json={"facts": FACTS}).json()["token"]
    started = []
    monkeypatch.setattr(runs, "_execute_run", lambda run_id, spec: started.append((run_id, spec)))
    monkeypatch.setattr(runs, "_resolve_opencode_exe", lambda: "/fake/opencode")
    monkeypatch.setattr(runs, "_load_opencode_models", lambda: ([{"id": "free", "efforts": ["default"]}], True, None))
    monkeypatch.setattr(runs, "_log_run", lambda entry: None)
    # .opencode/agents/*.md is untracked; the run route only needs a hashed definition record here.
    monkeypatch.setattr(runs.forge_agents, "launch_definition", lambda agent: {"path": f".opencode/agents/{agent}.md", "sha256": "x", "version": "x"})
    response = client.post("/api/skills/run", headers=CSRF, json={"skill": "cv-wording", "model": "opencode:free", "input": token})
    assert response.status_code == 200, response.text
    run_id, spec = started[0]
    assert spec["cv_wording"] == {"run_id": run_id, "token": token}
    assert f"workspace/agents/cv-adapter/staging/{run_id}/suggestion.json" in spec["argv"][-1]
    assert f"facts-{token}.json" in spec["argv"][-1]
    assert client.get(f"/api/base-cv/wording/{run_id}").status_code == 404
    assert client.get("/api/base-cv/wording/..%2Fsecret").status_code in (400, 404)
