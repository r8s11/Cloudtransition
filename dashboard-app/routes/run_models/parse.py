from .constants import ALLOWED_MODELS, PROVIDERS


def _parse_model(value: str | None) -> tuple[str, str] | None:
    """Parse a model selection into (provider, model_id).

    Accepts "provider:model_id" for any provider, or a bare Claude alias
    (any ALLOWED_MODELS key) treated as "claude:<name>" for backward compatibility.
    Returns None when the value cannot be parsed.
    """
    if value is None:
        return None
    if value in ALLOWED_MODELS:
        return "claude", value
    if ":" in value:
        provider, _, model_id = value.partition(":")
        if provider in PROVIDERS and model_id:
            return provider, model_id
    return None
