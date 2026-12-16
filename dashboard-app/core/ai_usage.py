"""Subscription usage for the Claude and ChatGPT accounts the dashboard runs models on.

Reads the OAuth access tokens the CLIs already keep (Claude Code: macOS Keychain item
"Claude Code-credentials"; Codex: $CODEX_HOME/auth.json, default ~/.codex) and asks each
service for its current rate-limit windows. Read-only: tokens are never refreshed,
written, logged or returned. OpenCode's OpenAI login is the same ChatGPT account as Codex,
so both share the "chatgpt" usage.

shortcut: both endpoints are the ones the official CLIs/apps call, not published APIs; if
one changes shape the account reads as unavailable (fail closed), so fix the parser here.
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import threading
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

CLAUDE_USAGE_URL = "https://api.anthropic.com/api/oauth/usage"
CHATGPT_USAGE_URL = "https://chatgpt.com/backend-api/wham/usage"
KEYCHAIN_SERVICE = "Claude Code-credentials"
TIMEOUT = 10
CACHE_SECONDS = 60.0
ERROR_CACHE_SECONDS = 300.0  # a failed check (e.g. HTTP 429) is not retried every minute
STALE_SECONDS = 900.0  # a transient failure reuses the last good reading this long

_cache: dict[str, object] = {"at": 0.0, "payload": None}
_lock = threading.Lock()
_last_good: dict[str, tuple[float, dict]] = {}


def _get_json(url: str, headers: dict) -> dict:
    req = urllib.request.Request(url, headers={"User-Agent": "cloudtransition-dashboard", **headers})
    with urllib.request.urlopen(req, timeout=TIMEOUT) as resp:
        data = json.loads(resp.read())
    if not isinstance(data, dict):
        raise ValueError("unexpected reply")
    return data


def _when(value) -> str | None:
    """ISO timestamp (UTC) from an ISO string or epoch seconds."""
    if isinstance(value, (int, float)):
        return datetime.fromtimestamp(value, timezone.utc).isoformat()
    return value if isinstance(value, str) else None


def _span(seconds) -> str:
    if not isinstance(seconds, (int, float)) or seconds <= 0:
        return "window"
    hours = seconds / 3600
    return f"{round(hours / 24)}d" if hours >= 24 else f"{round(hours)}h"


def _security(*args: str) -> str:
    return subprocess.run(["security", *args], capture_output=True, text=True, timeout=TIMEOUT, check=False).stdout


def _claude_oauth() -> dict | None:
    """Freshest Claude Code login across profiles.

    A non-default CLAUDE_CONFIG_DIR stores its login as "Claude Code-credentials-<hash>", so
    the unsuffixed item goes stale when only profile sessions run. `dump-keychain` without -d
    lists attributes only; secrets are read per item and the latest expiresAt wins.
    """
    services = set(re.findall(r'"svce"<blob>="(' + re.escape(KEYCHAIN_SERVICE) + r'[^"]*)"', _security("dump-keychain")))
    best = None
    for service in sorted(services | {KEYCHAIN_SERVICE}):
        raw = _security("find-generic-password", "-s", service, "-w")
        try:
            oauth = json.loads(raw).get("claudeAiOauth") if raw.strip() else None
        except (ValueError, AttributeError):
            continue
        if isinstance(oauth, dict) and oauth.get("accessToken"):
            if best is None or (oauth.get("expiresAt") or 0) > (best.get("expiresAt") or 0):
                best = oauth
    return best


def _claude() -> dict:
    oauth = _claude_oauth()
    if not oauth:
        raise LookupError("not signed in to the claude CLI")
    # An expired token only earns 401s, and repeated polls then get the account rate-limited (429).
    expires_ms = oauth.get("expiresAt")
    if isinstance(expires_ms, (int, float)) and expires_ms / 1000 <= time.time():
        raise LookupError("claude CLI token expired; run `claude` once to refresh it")
    data = _get_json(
        CLAUDE_USAGE_URL,
        {"Authorization": f"Bearer {oauth['accessToken']}", "anthropic-beta": "oauth-2025-04-20"},
    )
    windows = []
    for key, label in (("five_hour", "5h"), ("seven_day", "7d")):
        win = data.get(key)
        if isinstance(win, dict) and isinstance(win.get("utilization"), (int, float)):
            windows.append({"label": label, "used_percent": float(win["utilization"]), "resets_at": _when(win.get("resets_at"))})
    if not windows:
        raise ValueError("usage reply had no windows")
    return {"plan": oauth.get("subscriptionType"), "windows": windows, "allowed": True}


def _chatgpt() -> dict:
    home = Path(os.environ.get("CODEX_HOME") or Path.home() / ".codex")
    tokens = json.loads((home / "auth.json").read_text()).get("tokens") or {}
    if not tokens.get("access_token"):
        raise LookupError("not signed in to the codex CLI with a ChatGPT account")
    data = _get_json(
        CHATGPT_USAGE_URL,
        {"Authorization": f"Bearer {tokens['access_token']}", "ChatGPT-Account-Id": tokens.get("account_id", "")},
    )
    limit = data.get("rate_limit")
    if not isinstance(limit, dict):
        raise ValueError("usage reply had no rate_limit")
    windows = []
    for key in ("primary_window", "secondary_window"):
        win = limit.get(key)
        if isinstance(win, dict) and isinstance(win.get("used_percent"), (int, float)):
            windows.append({
                "label": _span(win.get("limit_window_seconds")),
                "used_percent": float(win["used_percent"]),
                "resets_at": _when(win.get("reset_at")),
            })
    allowed = limit.get("allowed") is not False and not limit.get("limit_reached")
    return {"plan": data.get("plan_type"), "windows": windows, "allowed": allowed}


def _reset_text(iso: str | None) -> str:
    try:
        return "resets " + datetime.fromisoformat(iso).astimezone().strftime("%b %-d %H:%M")
    except (TypeError, ValueError):
        return "reset time unknown"


def _account(account_id: str, label: str, reader) -> dict:
    out = {"id": account_id, "label": label, "plan": None, "windows": [], "available": False, "error": None, "reason": None}
    try:
        got = reader()
    except LookupError as exc:
        out["error"] = str(exc)
    except (OSError, ValueError, TypeError, AttributeError, subprocess.SubprocessError, urllib.error.URLError) as exc:
        # HTTPError is a URLError; 401 usually means the CLI's token expired: run the CLI once.
        code = getattr(exc, "code", None)
        out["error"] = f"usage check failed (HTTP {code})" if code else f"usage check failed ({type(exc).__name__})"
        kept = _last_good.get(account_id)
        if kept and time.monotonic() - kept[0] < STALE_SECONDS:
            return {**kept[1], "check_error": out["error"]}
    else:
        out["plan"], out["windows"] = got["plan"], got["windows"]
        full = [w for w in got["windows"] if w["used_percent"] >= 100]
        out["available"] = got["allowed"] and not full
        if not out["available"]:
            win = max(full or got["windows"], key=lambda w: w["used_percent"], default=None)
            detail = f" ({win['label']} window {win['used_percent']:.0f}%, {_reset_text(win['resets_at'])})" if win else ""
            out["reason"] = f"{label} usage limit reached{detail}; no request was sent."
    if not out["error"]:
        _last_good[account_id] = (time.monotonic(), out)
    else:
        out["reason"] = f"{label} usage unknown: {out['error']}; no request was sent."
    return out


def usage(force: bool = False) -> dict:
    """Both accounts' usage, cached for CACHE_SECONDS."""
    with _lock:
        if not force and _cache["payload"] and time.monotonic() - float(_cache["at"]) < CACHE_SECONDS:
            return _cache["payload"]  # type: ignore[return-value]
        payload = {
            "checked_at": datetime.now().astimezone().isoformat(timespec="seconds"),
            "accounts": [_account("claude", "Claude", _claude), _account("chatgpt", "ChatGPT", _chatgpt)],
        }
        failed = any(a["error"] or a.get("check_error") for a in payload["accounts"])
        _cache.update(at=time.monotonic() - (CACHE_SECONDS - ERROR_CACHE_SECONDS if failed else 0), payload=payload)
        return payload


def account_for(provider: str | None, model_id: str | None) -> str | None:
    """Which subscription a run spends: claude CLI → Claude; codex CLI and OpenCode's
    openai/* models → ChatGPT. Free/other providers spend neither."""
    if provider == "claude":
        return "claude"
    if provider == "codex" or (provider == "opencode" and (model_id or "").startswith("openai/")):
        return "chatgpt"
    return None


def refusal(account_id: str) -> str | None:
    """Why a run on this account must not start, or None when usage is available."""
    acct = next(a for a in usage()["accounts"] if a["id"] == account_id)
    return None if acct["available"] else acct["reason"]
