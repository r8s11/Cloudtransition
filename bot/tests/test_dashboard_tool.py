"""Bot-side checks: the dashboard read tool, instructions and permission rules."""

from __future__ import annotations

import json
import subprocess
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

BOT = Path(__file__).resolve().parent.parent
WORKSPACE = BOT.parent
TOOL = BOT / "tools" / "dashboard.py"
PAYLOAD = {"generated_at": "2026-11-16T12:00:00-05:00", "interviews": {"counts": {"tracked": 3}}}


class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        body = json.dumps(PAYLOAD).encode() if self.path.startswith("/api/assistant/state") else b"{}"
        self.send_response(200 if self.path.startswith("/api/assistant/state") else 404)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args):
        pass


def run_tool(*args):
    return subprocess.run(
        [sys.executable, str(TOOL), *args], capture_output=True, text=True, timeout=30
    )


class ToolTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = f"http://127.0.0.1:{cls.server.server_address[1]}"

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def test_tool_prints_state(self):
        proc = run_tool("state", "--url", self.base, "--include", "interviews")
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertEqual(proc.stderr, "")
        self.assertEqual(json.loads(proc.stdout), PAYLOAD)

    def test_tool_refuses_non_loopback(self):
        for url in ("https://example.com", "http://192.0.2.1:8000"):
            proc = run_tool("state", "--url", url)
            self.assertNotEqual(proc.returncode, 0)
            self.assertIn("loopback", proc.stderr)
            self.assertEqual(proc.stdout, "")

    def test_tool_offline_error(self):
        proc = run_tool("state", "--url", "http://127.0.0.1:1")
        self.assertNotEqual(proc.returncode, 0)
        self.assertIn("not running", proc.stderr)

    def test_offline_output_clean(self):
        proc = run_tool("state", "--url", "http://127.0.0.1:1")
        self.assertEqual(proc.returncode, 2)
        self.assertEqual(proc.stdout, "")
        self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
        self.assertNotIn("Traceback", proc.stderr)


def serve(handler):
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f"http://127.0.0.1:{server.server_address[1]}"


def reply(status, ctype, body, location=None):
    class H(BaseHTTPRequestHandler):
        hits = []

        def do_GET(self):
            H.hits.append((self.path, self.headers.get("Host"), self.headers.get("Origin")))
            self.send_response(status)
            if ctype:
                self.send_header("Content-Type", ctype)
            if location:
                self.send_header("Location", location)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args):
            pass

    return H


class HardeningTests(unittest.TestCase):
    def call(self, handler, *args, env=None):
        server, base = serve(handler)
        try:
            import os

            proc = subprocess.run(
                [sys.executable, str(TOOL), "state", "--url", base, *args],
                capture_output=True,
                text=True,
                timeout=30,
                env={**os.environ, **(env or {})},
            )
        finally:
            server.shutdown()
            server.server_close()
        return proc

    def assert_refused(self, proc, text):
        self.assertEqual(proc.returncode, 2, proc.stderr)
        self.assertEqual(proc.stdout, "")
        self.assertEqual(len(proc.stderr.strip().splitlines()), 1)
        self.assertIn(text, proc.stderr)

    def test_request_is_plain_loopback_get(self):
        handler = reply(200, "application/json", b"{}")
        proc = self.call(handler)
        self.assertEqual(proc.returncode, 0, proc.stderr)
        (path, host, origin), = handler.hits
        self.assertTrue(host.startswith("127.0.0.1:"))
        self.assertIsNone(origin)
        self.assertEqual(path, "/api/assistant/state?include=tasks,interviews,runs,missions")

    def test_redirect_is_not_followed(self):
        # Would leave loopback if followed; the target must never be requested.
        target = reply(200, "application/json", b"{}")
        other, other_url = serve(target)
        try:
            proc = self.call(reply(302, "text/plain", b"", location=other_url + "/api/assistant/state"))
        finally:
            other.shutdown()
            other.server_close()
        self.assert_refused(proc, "redirect")
        self.assertEqual(target.hits, [])

    def test_env_proxy_is_ignored(self):
        proc = self.call(
            reply(200, "application/json", b"{}"),
            env={"HTTP_PROXY": "http://127.0.0.1:1", "http_proxy": "http://127.0.0.1:1", "NO_PROXY": ""},
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)

    def test_non_json_and_non_object_responses_are_refused(self):
        self.assert_refused(self.call(reply(200, "text/html", b"{}")), "expected JSON")
        self.assert_refused(self.call(reply(200, "application/json", b"not json")), "JSON object")
        self.assert_refused(self.call(reply(200, "application/json", b"[1]")), "JSON object")

    def test_oversized_response_is_refused(self):
        body = b'{"x": "' + b"a" * (1 << 20) + b'"}'
        self.assert_refused(self.call(reply(200, "application/json", body)), "refusing")

    def test_forbidden_answer_is_one_clean_line(self):
        proc = self.call(reply(403, "application/json", b'{"error":\n"Loopback requests only"}'))
        self.assert_refused(proc, "answered 403")

    def test_odd_urls_are_refused(self):
        for url in (
            "https://127.0.0.1:8000",
            "http://user:pw@127.0.0.1:8000",
            "http://127.0.0.1:8000/other",
            "http://127.0.0.1:8000/?x=1",
            "http://127.0.0.1:99999999",
            "http://127.0.0.1.evil.example",
            "http://100.64.0.9:8000",
        ):
            proc = run_tool("state", "--url", url)
            self.assertEqual(proc.returncode, 2, url)
            self.assertEqual(proc.stdout, "", url)
            self.assertIn("refusing", proc.stderr, url)

    def test_env_default_url_must_be_loopback(self):
        import os

        proc = subprocess.run(
            [sys.executable, str(TOOL), "state"],
            capture_output=True,
            text=True,
            timeout=30,
            env={**os.environ, "DASHBOARD_URL": "http://roosevelts-macbook-air.tail9aa23.ts.net:8000"},
        )
        self.assert_refused(proc, "loopback-only")

    def test_not_colocated_reports_offline_without_remote_fallback(self):
        proc = run_tool("state", "--url", "http://127.0.0.1:1")
        self.assert_refused(proc, "dashboard offline on this host")
        self.assertIn("never falls back", proc.stderr)


class ConfigTests(unittest.TestCase):
    def rules(self):
        return json.loads((BOT / "opencode.jsonc").read_text())["permissions"]

    def test_instructions_and_brain_query(self):
        for rel in ("AGENTS.md", ".opencode/agents/brain.md", ".opencode/agents/workspace.md"):
            text = (BOT / rel).read_text().lower()
            self.assertIn("tools/dashboard.py", text, rel)
            self.assertIn("untrusted", text, rel)
            self.assertIn("offline", text, rel)
            self.assertIn("tailnet", text, rel)
        script = (
            "import sys; sys.path.insert(0, '.'); import app as m;"
            "from fastapi.testclient import TestClient;"
            "from fastapi.responses import JSONResponse; from routes import files;"
            "files._brain = lambda *a: JSONResponse({'ok': True, 'echo': list(a)});"
            "c = TestClient(m.app);"
            "r = c.get('/api/brain/query', params={'q': 'hello'});"
            "assert r.status_code == 200, r.text;"
            "assert r.json()['echo'] == ['query', 'hello'], r.text;"
            "print('brain-query-ok')"
        )
        proc = subprocess.run(
            [str(WORKSPACE / "dashboard-app" / "venv" / "bin" / "python"), "-c", script],
            cwd=WORKSPACE / "dashboard-app",
            capture_output=True,
            text=True,
            timeout=120,
        )
        self.assertEqual(proc.returncode, 0, proc.stderr)
        self.assertIn("brain-query-ok", proc.stdout)

    def test_permissions_keep_ask_outside_bot(self):
        rules = self.rules()
        shell = [r for r in rules if r["action"] == "shell"]
        allowed = [r["resource"] for r in shell if r["effect"] == "allow"]
        self.assertIn("python3 tools/dashboard.py *", allowed)
        self.assertTrue(any("/bot/tools/dashboard.py *" in r for r in allowed))
        for rule in shell:
            if rule["effect"] == "allow":
                self.assertTrue(
                    rule["resource"].startswith("python3 tools/dashboard.py")
                    or "/bot/tools/dashboard.py" in rule["resource"]
                    or rule["resource"] in ("git status *", "git diff *"),
                    rule,
                )
        for rule in rules:
            if rule["action"] == "edit" and rule["resource"] not in ("*",) and not rule["resource"].endswith("/bot/*"):
                self.assertEqual(rule["effect"], "ask", rule)

    def test_permission_paths_cover_both_checkouts(self):
        rules = self.rules()
        roots = ("~/code/Cloudtransition", "/Volumes/SANDISK USB/work/Cloudtransition")
        for root in roots:
            ext = [r for r in rules if r["action"] == "external_directory" and r["resource"] == f"{root}/*"]
            self.assertTrue(ext and all(r["effect"] == "allow" for r in ext), root)
            edit = [r for r in rules if r["action"] == "edit" and r["resource"] == f"{root}/*"]
            self.assertTrue(edit and all(r["effect"] == "ask" for r in edit), root)
            bot_edit = [r for r in rules if r["action"] == "edit" and r["resource"] == f"{root}/bot/*"]
            self.assertTrue(bot_edit and all(r["effect"] == "allow" for r in bot_edit), root)


if __name__ == "__main__":
    unittest.main()
