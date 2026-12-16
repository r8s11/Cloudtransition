import sys
import urllib.error
from pathlib import Path
from types import SimpleNamespace

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import pytest

from fastapi.testclient import TestClient  # noqa: E402

import app as module  # noqa: E402
from core import ai_usage, connections  # noqa: E402

CSRF = {"X-Requested-With": "XMLHttpRequest"}
KEY = "sk-or-v1-SECRETSECRETSECRET-wxyz"  # fake fixture; secret-scan: ignore

@pytest.fixture(autouse=True)
def clear_connection_cache(monkeypatch):
    monkeypatch.setattr(connections, "_openrouter_cache", {})


def _fake_services(monkeypatch, checker):
    monkeypatch.setattr(connections, "SERVICES", {
        "openrouter": ("OpenRouter", "OPENROUTER_API_KEY", lambda: KEY, checker),
        "typesafe": ("TypeSafe", "TYPESAFE_API_KEY", lambda: None, None),
        "claude": ("Claude", "Keychain", lambda: (_ for _ in ()).throw(OSError("no keychain")), checker),
    })


def test_page_and_test_never_leak_full_key(monkeypatch):
    def leaky(key):
        raise RuntimeError(f"bad key {key}")  # a library echoing the key must not reach the browser

    _fake_services(monkeypatch, leaky)
    client = TestClient(module.app)
    page = client.get("/connections")
    assert page.status_code == 200
    assert KEY not in page.text and "wxyz" in page.text
    res = client.post("/api/connections/openrouter/test", headers=CSRF)
    assert res.json() == {"id": "openrouter", "result": "fail", "detail": "RuntimeError"}
    assert KEY[:-4] not in res.text


def test_missing_key_shows_missing_without_crash(monkeypatch):
    _fake_services(monkeypatch, lambda key: None)
    client = TestClient(module.app)
    rows = {r["id"]: r for r in connections.status()}
    assert rows["typesafe"]["state"] == "missing" and rows["claude"]["state"] == "missing"
    assert client.post("/api/connections/claude/test", headers=CSRF).json()["detail"] == "missing"
    assert client.post("/api/connections/typesafe/test", headers=CSRF).json()["result"] == "unavailable"
    assert client.post("/api/connections/openrouter/test").status_code == 403
    assert client.post("/api/connections/nope/test", headers=CSRF).status_code == 404


@pytest.mark.parametrize("service,reader", [("claude", "_claude"), ("codex", "_chatgpt")])
def test_subscription_checks_share_cached_reading_and_preserve_failure(monkeypatch, service, reader):
    monkeypatch.setattr(ai_usage, "_cache", {"at": 0.0, "payload": None})
    monkeypatch.setattr(ai_usage, "_last_good", {})
    monkeypatch.setattr(connections, "_secret", lambda service: KEY)
    calls = []
    def fail():
        calls.append(1)
        raise urllib.error.HTTPError("https://example.invalid", 429, "limited", {}, None)
    monkeypatch.setattr(ai_usage, reader, fail)
    monkeypatch.setattr(ai_usage, "_chatgpt" if reader == "_claude" else "_claude",
                        lambda: {"plan": "fixture", "windows": [], "allowed": True})
    client = TestClient(module.app)
    first = client.post(f"/api/connections/{service}/test", headers=CSRF).json()
    second = client.post(f"/api/connections/{service}/test", headers=CSRF).json()
    assert len(calls) == 1
    assert first["result"] == second["result"] == "fail"
    assert "HTTP 429" in second["detail"] and "checked " in second["detail"]


def test_openrouter_cooldown_caches_failures_and_expires(monkeypatch):
    clock = [100.0]
    monkeypatch.setattr(connections, "time", SimpleNamespace(monotonic=lambda: clock[0]))
    calls = []
    def fail(key):
        calls.append(key)
        raise urllib.error.HTTPError("https://example.invalid", 429, "limited", {}, None)
    _fake_services(monkeypatch, fail)
    client = TestClient(module.app)
    first = client.post("/api/connections/openrouter/test", headers=CSRF).json()
    clock[0] += 59
    second = client.post("/api/connections/openrouter/test", headers=CSRF).json()
    assert first == second == {"id": "openrouter", "result": "fail", "detail": "HTTP 429"}
    assert len(calls) == 1
    clock[0] += 1
    client.post("/api/connections/openrouter/test", headers=CSRF)
    assert len(calls) == 2


def test_openrouter_key_change_waits_for_cooldown(monkeypatch):
    key = [KEY]
    calls = []
    _fake_services(monkeypatch, calls.append)
    monkeypatch.setattr(connections, "_secret", lambda service: key[0])
    assert connections.test("openrouter")["result"] == "pass"
    key[0] = "replacement-key"
    result = connections.test("openrouter")
    assert result["result"] == "unavailable" and "cooldown" in result["detail"]
    assert calls == [KEY]


def test_stale_success_does_not_hide_subscription_failure(monkeypatch):
    monkeypatch.setattr(ai_usage, "_cache", {"at": 0.0, "payload": None})
    monkeypatch.setattr(ai_usage, "_last_good", {})
    monkeypatch.setattr(connections, "_secret", lambda service: KEY)
    monkeypatch.setattr(ai_usage, "_chatgpt", lambda: {"plan": "fixture", "windows": [], "allowed": True})
    monkeypatch.setattr(ai_usage, "_claude", lambda: {"plan": "fixture", "windows": [], "allowed": True})
    assert connections.test("claude")["result"] == "pass"
    def fail():
        raise urllib.error.HTTPError("https://example.invalid", 429, "limited", {}, None)
    monkeypatch.setattr(ai_usage, "_claude", fail)
    ai_usage.usage(force=True)
    result = connections.test("claude")
    assert result["result"] == "fail" and "HTTP 429" in result["detail"]
