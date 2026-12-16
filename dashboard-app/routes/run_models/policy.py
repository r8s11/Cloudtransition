def _card_allows_provider(cfg: dict, provider: str) -> tuple[bool, str | None]:
    """Whether a provider may run this card, respecting read/write boundaries.

    A card that declares ``providers`` is restricted to exactly those
    providers; every other card keeps the permissive behavior. For those
    unrestricted cards, Claude is always allowed (its existing per-card tool
    restrictions apply) and every other provider is allowed too: the user
    accepts that the provider cannot machine-enforce the card's read-only or
    file/command allowlist. Boundary enforcement is then the user's
    responsibility when choosing a provider.
    """
    allowed = cfg.get("providers")
    if allowed and provider not in allowed:
        return False, f"{cfg['label']} only supports {', '.join(allowed)} models."
    return True, None
