"""Row suggestions: the truth table in code, payload shape, and the endpoint's contract."""

import app
import pytest
from fastapi.testclient import TestClient

from core import skill_rows_jev as mod

ROWS = [
    {"category": "Networking & Security", "items": ["DNS", "Group Policy", "VPN"]},
    {"category": "Cloud", "items": ["Azure"]},
]
SKILLS = [{"name": "VLANs", "category": "Networking & Infrastructure"}, {"name": "AWS", "category": ""}]


def test_payload_names_each_skill_in_its_own_two_questions():
    payload, headings = mod.build_payload(SKILLS, ROWS)
    assert set(payload["questions"]) == {"fits_0", "row_0", "fits_1", "row_1"}
    assert payload["questions"]["row_0"]["type"] == "choice"
    assert payload["questions"]["fits_0"]["type"] == "noul"
    assert "VLANs" in payload["questions"]["row_0"]["instructions"]
    assert "AWS" in payload["questions"]["row_1"]["instructions"]
    # Option names describe rows, not positions; the sample skills travel with the row.
    assert "networking_security" in headings and headings["networking_security"] == "Networking & Security"
    assert "DNS" in payload["state"]["rows"]["networking_security"]["skills_listed"]


def test_decide_truth_table():
    choice = {"choice": "cloud", "confidence": 0.99, "probabilities": {"cloud": 0.99, "networking_security": 0.01}}
    heads = {"cloud": "Cloud", "networking_security": "Networking & Security"}
    assert mod.decide(0.94, choice, heads)["status"] == "sure"
    assert mod.decide(0.5, choice, heads)["status"] == "unsure"  # noul between the thresholds
    assert mod.decide(0.2, choice, heads)["status"] == "no_fit"
    split = {"choice": "cloud", "confidence": 0.4, "probabilities": {"cloud": 0.4, "networking_security": 0.6}}
    assert mod.decide(0.9, split, heads)["status"] == "unsure"  # rows split the answer
    assert mod.decide(0.94, choice, heads)["row"] == "Cloud"


def test_failure_is_an_error_not_a_suggestion():
    def boom(payload):
        raise RuntimeError("TypeSafe returned HTTP 401")

    with pytest.raises(mod.RowSuggestError):
        mod.suggest(SKILLS, ROWS, client=boom)
    with pytest.raises(mod.RowSuggestError):
        mod.suggest(SKILLS, [], client=lambda p: {})
    # A response missing an answer never reads as "no row fits".
    with pytest.raises(mod.RowSuggestError):
        mod.suggest(SKILLS, ROWS, client=lambda p: {"answers": {}})
    assert mod.suggest([], ROWS, client=lambda p: {}) == {}


def test_endpoint_requires_csrf_and_uses_master_rows(monkeypatch, tmp_path):
    monkeypatch.setattr(mod, "suggest", lambda skills, rows: {"VLANs": {"row": "Networking & Security", "status": "sure", "fits": 0.9, "confidence": 0.9, "closest": []}})
    client = TestClient(app.app)
    assert client.post("/api/skills/cv-rows", json={"skills": SKILLS}).status_code == 403
    headers = {"X-Requested-With": "XMLHttpRequest"}
    assert client.post("/api/skills/cv-rows", json={"skills": []}, headers=headers).status_code == 200
    assert client.post("/api/skills/cv-rows", json={"skills": [{"name": ""}]}, headers=headers).status_code == 400
    response = client.post("/api/skills/cv-rows", json={"skills": SKILLS}, headers=headers)
    assert response.status_code == 200 and response.json()["suggestions"]["VLANs"]["row"] == "Networking & Security"


def test_env_keychain_lookup_resolves_security_line(tmp_path, monkeypatch):
    ran = {}

    class Done:
        stdout = "secret\n"

    def fake_run(argv, **kwargs):
        ran["argv"] = argv
        return Done()

    monkeypatch.setattr(app.subprocess, "run", fake_run)
    env_file = tmp_path / ".env"
    env_file.write_text('K1="$(security find-generic-password -a "$USER" -s TEST -w 2>/dev/null)"\nK2=$(rm -rf /)\n')
    env = {}
    app._load_env_file(env_file, env)
    assert env["K1"] == "secret"
    assert ran["argv"][:2] == ["security", "find-generic-password"] and "-w" in ran["argv"]
    assert "2>/dev/null" not in ran["argv"]
    assert "K2" not in env  # only the read-only keychain command is ever run
    monkeypatch.setattr(app.subprocess, "run", lambda *a, **k: (_ for _ in ()).throw(app.subprocess.SubprocessError()))
    env = {}
    app._load_env_file(env_file, env)
    assert env == {}  # a failed lookup leaves the key unset, never the literal "$(…)"
