"""Model-selection constants shared by the Run tab and its extracted modules."""

# ── Model providers for Run executions ───────────────────────────
# Claude keeps its existing aliases; Codex/OpenCode/OpenRouter are
# provider-labelled as "provider:model_id" (e.g. "codex:gpt-6.1-sol",
# "opencode:opencode/beam-free", "openrouter:nvidia/...:free").
PROVIDERS = ("claude", "codex", "opencode", "openrouter")

# `claude --model` takes an alias or a full name. Aliases follow each family's
# newest release; the pinned names let a run choose the current newest explicitly.
ALLOWED_MODELS = {
    "claude-opus-5-5": "Claude Opus 5.5",
    "claude-sonnet-5-5": "Claude Sonnet 5.5",
    "claude-haiku-5-5": "Claude Haiku 5.5",
    "claude-fable-5-2": "Claude Fable 5.2",
}
# A card with no "model" runs this; it must stay an ALLOWED_MODELS key.
DEFAULT_CLAUDE_MODEL = "claude-sonnet-5-5"
ALLOWED_EFFORT = ("default", "low", "medium", "high")
