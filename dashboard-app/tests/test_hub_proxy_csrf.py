"""Session 29: the proxied Mission Control page's own POSTs carry the CSRF header.

Serves the real agentic-os www/index.html through the proxy, then runs the injected
shim plus the page's own api() helper in Node against a recording fetch stub.
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
import urllib.request
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import app as module  # noqa: E402
from core import config  # noqa: E402

WWW = Path(__file__).resolve().parents[2] / "agentic-os" / "apps" / "api" / "www" / "index.html"


class _Page:
    headers = {"Content-Type": "text/html; charset=utf-8"}

    def read(self):
        return WWW.read_bytes()

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


@pytest.mark.skipif(not WWW.exists() or shutil.which("node") is None, reason="needs agentic-os www and node")
def test_real_page_post_carries_csrf_header(monkeypatch):
    monkeypatch.setattr(urllib.request, "urlopen", lambda *a, **k: _Page())
    with TestClient(module.app) as client:
        html = client.get("/mission-control/").text
        # Without the header the dashboard still refuses the write.
        assert client.post("/mission-control/api/hub/stop-runs", json={}).status_code == 403

    scripts = re.findall(r"<script>(.*?)</script>", html, re.S)
    shim = scripts[0]
    assert "X-Requested-With" in shim  # injected before the page's own script
    api_fn = re.search(r"async function api\(path,opts=\{\}\) \{.*?\n  \}", scripts[1], re.S).group(0)

    js = f"""
const seen = [];
globalThis.location = {{ href: "http://127.0.0.1:8000/mission-control/", origin: "http://127.0.0.1:8000" }};
globalThis.window = globalThis;
window.fetch = async (input, init = {{}}) => {{
  seen.push({{ url: String(input), method: init.method || "GET", xrw: new Headers(init.headers).get("X-Requested-With"),
              ctype: new Headers(init.headers).get("Content-Type") }});
  return new Response("{{}}", {{ status: 200, headers: {{ "Content-Type": "application/json" }} }});
}};
{shim}
{api_fn}
await api("/mission-control/api/hub/stop-runs", {{ method: "POST", body: "{{}}" }});
await fetch("https://elsewhere.example/x");
console.log(JSON.stringify(seen));
"""
    out = subprocess.run(["node", "--input-type=module", "-e", js], capture_output=True, text=True, timeout=20)
    assert out.returncode == 0, out.stderr
    seen = json.loads(out.stdout)
    assert seen[0] == {"url": "/mission-control/api/hub/stop-runs", "method": "POST",
                       "xrw": "XMLHttpRequest", "ctype": "application/json"}
    assert seen[1]["xrw"] is None  # cross-origin requests are left alone



# ── Session 30: reads keep their query and status ─────────────────────────


class _Json:
    status = 200
    headers = {"Content-Type": "application/json"}

    def read(self):
        return b'{"runs":[]}'

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False


def test_query_string_reaches_upstream(monkeypatch):
    seen = []
    monkeypatch.setattr(urllib.request, "urlopen", lambda url, timeout=None: seen.append(url) or _Json())
    with TestClient(module.app) as client:
        r = client.get("/mission-control/api/runs?active=true&limit=5")
    assert r.status_code == 200 and r.json() == {"runs": []}
    assert seen == [f"{config.MISSION_CONTROL_UPSTREAM}/api/runs?active=true&limit=5"]


@pytest.mark.skipif(not WWW.exists(), reason="needs agentic-os www")
def test_every_api_reference_in_the_served_page_is_prefixed(monkeypatch):
    monkeypatch.setattr(urllib.request, "urlopen", lambda *a, **k: _Page())
    with TestClient(module.app) as client:
        html = client.get("/mission-control/").text
    assert "`/mission-control/api/hub/missions/${" in html  # Pause's template-literal URL
    assert re.findall(r"(?<!/mission-control)/api/", html) == []


def test_upstream_error_passes_through_and_only_connection_failure_is_offline(monkeypatch):
    import email.message
    import io
    import urllib.error

    def not_found(url, timeout=None):
        headers = email.message.Message()
        headers["Content-Type"] = "application/json"
        raise urllib.error.HTTPError(url, 404, "Not Found", headers, io.BytesIO(b'{"error":"no such run"}'))

    def refused(url, timeout=None):
        raise urllib.error.URLError(ConnectionRefusedError())

    monkeypatch.setattr(urllib.request, "urlopen", not_found)
    with TestClient(module.app) as client:
        r = client.get("/mission-control/api/runs/nope")
        assert (r.status_code, r.json()) == (404, {"error": "no such run"})
        monkeypatch.setattr(urllib.request, "urlopen", refused)
        offline = client.get("/mission-control/api/runs")
        assert offline.status_code == 502 and "is not answering" in offline.text
        # Writes outside the allowlist still answer 405 with a message.
        blocked = client.post("/mission-control/api/runs", headers={"X-Requested-With": "XMLHttpRequest"}, json={})
        assert blocked.status_code == 405 and "pause and stop-runs" in blocked.json()["error"]


def test_tab_fragments_rerender_today_and_career(monkeypatch, tmp_path):
    """Session 34: /tab/<name> serves a fresh render for static/refresh.js to swap."""
    with TestClient(module.app) as client:
        today = client.get("/tab/today")
        career = client.get("/tab/career")
    assert today.status_code == career.status_code == 200
    assert 'id="page-today"' in today.text and 'id="page-career"' in career.text
    assert client.get("/tab/nope").status_code == 404 or client.get("/tab/nope").status_code == 422
