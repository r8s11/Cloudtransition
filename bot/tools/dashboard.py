#!/usr/bin/env python3
"""Read live Command Center state for the Brain assistant. Read-only, loopback-only.

    python3 tools/dashboard.py state [--include tasks,interviews,runs,missions,calendar]
                                     [--url http://127.0.0.1:8000]

Prints the endpoint JSON unchanged on stdout. Errors go to stderr as one line,
exit code 2. No writes, no credentials, no non-loopback hosts, no proxies, no
redirects, no remote fallback: when the dashboard is not running on this host
the tool says it is offline and stops.
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from typing import NoReturn
from urllib.parse import urlsplit

LOOPBACK = {"127.0.0.1", "localhost", "::1"}
DEFAULT_URL = os.environ.get("DASHBOARD_URL", "http://127.0.0.1:8000")
SECTIONS = ("tasks", "interviews", "runs", "missions", "calendar")
MAX_BYTES = 1 << 20


class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None  # surfaces as an HTTPError; a redirect could leave loopback


# No env proxies (an HTTP_PROXY would carry loopback traffic off this host), no redirects.
OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}), _NoRedirect)


def fail(message: str) -> NoReturn:
    sys.stderr.write(" ".join(message.split()) + "\n")
    raise SystemExit(2)


def state(url: str, include: str) -> str:
    try:
        parts = urlsplit(url)
        port = parts.port
    except ValueError:
        fail(f"refusing malformed URL {url}")
    if (
        parts.scheme != "http"
        or parts.hostname not in LOOPBACK
        or parts.username is not None
        or parts.password is not None
        or parts.path not in ("", "/")
        or parts.query
        or parts.fragment
    ):
        fail(f"refusing URL {url}; Command Center state is loopback-only (plain http://127.0.0.1:PORT)")
    wanted = [part.strip() for part in include.split(",") if part.strip()]
    unknown = [part for part in wanted if part not in SECTIONS]
    if unknown or not wanted:
        fail(f"unknown section: {', '.join(unknown) or include}")
    host = f"[{parts.hostname}]" if ":" in parts.hostname else parts.hostname
    target = f"http://{host}{f':{port}' if port else ''}/api/assistant/state?include={','.join(wanted)}"
    try:
        with OPENER.open(urllib.request.Request(target, headers={"Accept": "application/json"}), timeout=5) as resp:
            ctype = resp.headers.get_content_type()
            raw = resp.read(MAX_BYTES + 1)
    except urllib.error.HTTPError as exc:
        if 300 <= exc.code < 400:
            fail(f"Command Center at {url} answered a redirect ({exc.code}); refusing to follow it")
        fail(f"Command Center at {url} answered {exc.code}: {exc.read(200).decode('utf-8', 'replace')}")
    except (urllib.error.URLError, OSError) as exc:
        reason = getattr(exc, "reason", exc)
        fail(
            f"Command Center is not running at {url} ({reason}): dashboard offline on this host; "
            "this tool is loopback-only and never falls back to a remote or tailnet dashboard"
        )
    if ctype != "application/json":
        fail(f"Command Center at {url} answered {ctype or 'no content type'}, expected JSON")
    if len(raw) > MAX_BYTES:
        fail(f"Command Center at {url} answered more than {MAX_BYTES} bytes; refusing it")
    try:
        body = raw.decode("utf-8")
        if not isinstance(json.loads(body), dict):
            raise ValueError("not an object")
    except ValueError:
        fail(f"Command Center at {url} did not answer a JSON object")
    return body


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["state"])
    parser.add_argument("--include", default="tasks,interviews,runs,missions")
    parser.add_argument("--url", default=DEFAULT_URL)
    args = parser.parse_args()
    sys.stdout.write(state(args.url, args.include))


if __name__ == "__main__":
    main()
