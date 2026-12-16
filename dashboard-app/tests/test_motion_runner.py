"""Motion Director runner: the model is scoped to its attempt and cannot run the
renderer or write shared source. The picker only lists allowed models and launch
verification refuses a mismatched definition."""

import sys
from pathlib import Path

import yaml

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from core import agents, config  # noqa: E402
from routes import runs as run_routes  # noqa: E402

DEFINITION = config.WORKSPACE / ".opencode" / "agents" / "motion-director.md"
CFG = config.SKILL_RUNNERS["motion-director"]
POLICY = CFG["policy"]
# OpenCode V2 base policy for every agent (opencode.ai/docs/permissions, Defaults).
BASE = [
    {"action": "*", "resource": "*", "effect": "allow"},
    {"action": "read", "resource": "*.env", "effect": "ask"},
    {"action": "read", "resource": "*.env.*", "effect": "ask"},
    {"action": "read", "resource": "*.env.example", "effect": "allow"},
]


def _definition_rules():
    meta = yaml.safe_load(DEFINITION.read_text(encoding="utf-8").split("---", 2)[1])
    return meta["permissions"]


def test_picker_lists_only_allowed_models():
    # The browser picker filters provider groups by this field; the server gate
    # must agree. Motion Director may use OpenCode and Claude, nothing else.
    for provider in CFG["providers"]:
        assert run_routes._card_allows_provider(CFG, provider)[0]
    for provider in ("codex", "openrouter"):
        allowed, reason = run_routes._card_allows_provider(CFG, provider)
        assert not allowed and "only supports" in reason


def test_checked_in_definition_satisfies_the_card_policy():
    rules = BASE + _definition_rules()
    assert agents.policy_violations(rules, POLICY) == []


def test_definition_denies_renderer_and_shared_source_writes():
    rules = BASE + _definition_rules()
    for action, resource in [
        ("shell", "rm -rf /"),
        ("shell", "node render.mjs"),
        ("edit", "marketing/Salsasegura/video/motion-system/scripts/render.mjs"),
        ("edit", "dashboard-app/app.py"),
        ("edit", ".opencode/agents/motion-director.md"),
        ("edit", "TASKS.md"),
        ("edit", "workspace/agents/job-reader/outputs/x.json"),
        ("edit", "workspace/agents/motion-director/productions/p1/production.json"),
        ("read", ".env"),
    ]:
        assert agents.permission_effect(rules, action, resource) == "deny", (action, resource)


def test_definition_allows_only_its_attempt():
    rules = BASE + _definition_rules()
    assert agents.permission_effect(
        rules, "read", "workspace/agents/motion-director/productions/p1/attempts/a1/brief.json"
    ) == "allow"
    assert agents.permission_effect(
        rules, "edit", "workspace/agents/motion-director/productions/p1/attempts/a1/storyboard.json"
    ) == "allow"


def test_launch_verification_refuses_a_loosened_definition():
    """A definition that re-allows shell fails the card's policy: no run starts."""
    loosened = BASE + [
        {"action": "*", "resource": "*", "effect": "deny"},
        {"action": "edit", "resource": "workspace/agents/motion-director/productions/*/attempts/*", "effect": "allow"},
        {"action": "shell", "resource": "*", "effect": "allow"},
    ]
    problems = agents.policy_violations(loosened, POLICY)
    assert any(p.startswith("shell true resolves to") for p in problems)


def test_launch_verification_refuses_a_mismatched_definition():
    expected = agents.launch_definition("motion-director")
    assert expected is not None, ".opencode/agents/motion-director.md must exist"
    # Different instructions than the hashed copy -> mismatch.
    mismatched = [{"id": "motion-director", "system": "totally different brief", "permissions": []}]
    assert agents.check_resolved_agent("motion-director", mismatched, expected, POLICY)["check"] == "mismatch"
    # Right instructions but loosened rules -> policy failure, still refused.
    loosened = [{"id": "motion-director", "system": agents.agent_instructions("motion-director"),
                 "permissions": [
                     {"action": "*", "resource": "*", "effect": "deny"},
                     {"action": "shell", "resource": "*", "effect": "allow"},
                 ]}]
    assert agents.check_resolved_agent("motion-director", loosened, expected, POLICY)["check"] == "policy"
