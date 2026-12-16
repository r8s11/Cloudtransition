"""Connections: which keys and logins the server process can see, and a free check per service.

Read-only. Secrets come from the process environment (dashboard-app/.env is loaded into it
by app.py), the Claude Code Keychain login and the Codex auth.json, through the same readers
core/ai_usage.py uses. Only "set"/"missing" and the last 4 characters ever leave this module;
check failures report the exception type or HTTP status, never its text, so a key echoed in an
error message cannot reach the browser or a log.
"""

from __future__ import annotations

import hashlib
import json
import os
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

from core import ai_usage

TIMEOUT = 10
OPENROUTER_KEY_URL = "https://openrouter.ai/api/v1/key"  # free: describes the key itself
_openrouter_lock = threading.Lock()
_openrouter_cache: dict = {}


def _env(name: str) -> str | None:
    return os.environ.get(name) or None


def _claude_token() -> str | None:
    oauth = ai_usage._claude_oauth()
    return oauth.get("accessToken") if oauth else None


def _codex_token() -> str | None:
    home = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
    try:
        tokens = json.loads((home / "auth.json").read_text()).get("tokens") or {}
    except (OSError, ValueError, AttributeError):
        return None
    return tokens.get("access_token") or None


def _check_openrouter(key: str) -> None:
    req = urllib.request.Request(OPENROUTER_KEY_URL, headers={"Authorization": f"Bearer {key}"})
    with urllib.request.urlopen(req, timeout=TIMEOUT):
        pass


# id: (label, where it comes from, secret reader, free check or None)
SERVICES = {
    "openrouter": ("OpenRouter", "OPENROUTER_API_KEY", lambda: _env("OPENROUTER_API_KEY"), _check_openrouter),
    # shortcut: TypeSafe has no known free endpoint, so Test refuses rather than spend; add one when documented.
    "typesafe": ("TypeSafe", "TYPESAFE_API_KEY", lambda: _env("TYPESAFE_API_KEY"), None),
    "claude": ("Claude", "Keychain: Claude Code-credentials", _claude_token, lambda _t: ai_usage.usage()),
    "codex": ("Codex", "$CODEX_HOME/auth.json", _codex_token, lambda _t: ai_usage.usage()),
}


def _secret(service: str) -> str | None:
    try:
        return SERVICES[service][2]()
    except Exception:  # a broken reader reads as missing, never as a crash
        return None


def status() -> list[dict]:
    rows = []
    for sid, (label, source, _reader, check) in SERVICES.items():
        secret = _secret(sid)
        rows.append({
            "id": sid, "label": label, "source": source,
            "state": "set" if secret else "missing",
            "last4": secret[-4:] if secret and len(secret) >= 8 else None,
            "testable": check is not None,
        })
    return rows


def test(service: str) -> dict:
    label, _source, _reader, check = SERVICES[service]
    if check is None:
        return {"id": service, "result": "unavailable", "detail": f"No free check is known for {label}; nothing was sent."}
    secret = _secret(service)
    if not secret:
        return {"id": service, "result": "fail", "detail": "missing"}
    if service in ("claude", "codex"):
        payload = ai_usage.usage()
        account = next(a for a in payload["accounts"] if a["id"] == ("chatgpt" if service == "codex" else "claude"))
        age = max(0, int((datetime.now().astimezone() - datetime.fromisoformat(payload["checked_at"])).total_seconds()))
        error = account.get("check_error") or account["error"]
        return {"id": service, "result": "fail" if error else "pass",
                "detail": f"{error or 'ok'} (checked {age}s ago)"}
    if service == "openrouter":
        with _openrouter_lock:
            now = time.monotonic()
            fingerprint = hashlib.sha256(secret.encode()).digest()
            if _openrouter_cache and now - _openrouter_cache["at"] < 60:
                if fingerprint != _openrouter_cache["fingerprint"]:
                    return {"id": service, "result": "unavailable", "detail": "Key changed; retry after cooldown."}
                return _openrouter_cache["result"]
            result = _test_check(service, secret, check)
            _openrouter_cache.update(at=time.monotonic(), fingerprint=fingerprint, result=result)
            return result
    return _test_check(service, secret, check)


def _test_check(service: str, secret: str, check) -> dict:
    try:
        check(secret)
    except urllib.error.HTTPError as exc:
        return {"id": service, "result": "fail", "detail": f"HTTP {exc.code}"}
    except Exception as exc:
        return {"id": service, "result": "fail", "detail": type(exc).__name__}
    return {"id": service, "result": "pass", "detail": "ok"}
