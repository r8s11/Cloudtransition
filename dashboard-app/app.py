"""
Command Center — FastAPI app that reads workspace YAML/MD files directly.

This module only wires the app: .env loading, lifespan, middleware, static
mounts and the routers in routes/. Workspace readers live in core/.

Run:  uvicorn app:app --reload
Open: http://localhost:8000
"""

import getpass
import os
import re
import shlex
import subprocess
from pathlib import Path

from fastapi import FastAPI
from fastapi.responses import JSONResponse, PlainTextResponse
from fastapi.staticfiles import StaticFiles

from core import config
from core import workspace_content as wc
from routes import base_cv, calendar, files, interviews, metrics, money, motion, nyc, pages, tasks, tiles
from routes import runs as run_routes
from routes import job_cards


def _load_env_file(path: Path, environ: dict[str, str] | None = None) -> None:
    """Load KEY=VALUE lines from a local .env without overriding real env vars.

    The dashboard runs under launchd with its own environment, so a
    gitignored dashboard-app/.env is where local keys such as
    OPENROUTER_API_KEY belong.
    """
    target = os.environ if environ is None else environ
    try:
        lines = path.read_text(encoding="utf-8").splitlines()
    except (OSError, UnicodeDecodeError):
        return
    for raw in lines:
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        if line.startswith("export "):
            line = line[7:].lstrip()
        key, sep, value = line.partition("=")
        key = key.strip()
        if not sep or not key:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "\"'":
            value = value[1:-1]
        if key not in target and value.startswith("$(") and value.endswith(")"):
            value = _keychain_value(value[2:-1])
            if value is None:
                continue
        target.setdefault(key, value)


def _keychain_value(command: str) -> str | None:
    """Run `security find-generic-password … -w` from a .env line, without a shell.

    Shell profiles keep keys in the macOS Keychain and .env copies that line; launchd
    has no shell to expand it, so the literal "$(…)" used to be sent as the key.
    Only this one read-only command is run; anything else is left unset.
    """
    os.environ.setdefault("USER", getpass.getuser())  # launchd starts without USER; the line names "$USER"
    try:
        # Redirects such as "2>/dev/null" are shell syntax, not arguments to security.
        argv = [os.path.expandvars(arg) for arg in shlex.split(command) if not re.match(r"^\d*>", arg)]
    except ValueError:
        return None
    if argv[:2] != ["security", "find-generic-password"] or "-w" not in argv:
        return None
    try:
        found = subprocess.run(argv, capture_output=True, text=True, timeout=10, check=True)
    except (OSError, subprocess.SubprocessError):
        return None
    return found.stdout.strip() or None


_load_env_file(Path(__file__).resolve().parent / ".env")


# ── App ────────────────────────────────────────────────────────
app = FastAPI(title="Command Center", lifespan=calendar.calendar_lifespan)
app.middleware("http")(calendar.calendar_origin_guard)

SECURITY_HEADERS = {
    "X-Frame-Options": "SAMEORIGIN",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
}


@app.middleware("http")
async def browser_safety(request, call_next):
    if request.method == "POST" and request.headers.get("X-Requested-With") != "XMLHttpRequest":
        response = JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    else:
        response = await call_next(request)
    for name, value in SECURITY_HEADERS.items():
        response.headers.setdefault(name, value)
    return response


@app.exception_handler(Exception)
async def server_error(request, exc):
    # Starlette generates unhandled-error responses outside user middleware.
    return PlainTextResponse("Internal Server Error", status_code=500, headers=SECURITY_HEADERS)


app.mount(
    "/static", StaticFiles(directory=Path(__file__).parent / "static"), name="static"
)
app.mount(
    "/learn/pydantic-ai/lessons",
    StaticFiles(directory=config.COURSE_LESSONS, follow_symlink=False),
    name="pydantic-ai-lessons",
)
app.mount(
    "/learn/pydantic-ai/assets",
    StaticFiles(directory=config.COURSE_ASSETS, follow_symlink=False),
    name="pydantic-ai-assets",
)
app.mount(
    "/learn/pydantic-ai/reference",
    StaticFiles(directory=config.COURSE_REFERENCE, follow_symlink=False),
    name="pydantic-ai-reference",
)
# Workspace map viewer assets; eligibility and privacy rules live in workspace_content.py.
app.mount(
    "/workspace-map/assets",
    StaticFiles(directory=wc.VIEWER_HTML.parent / "assets", follow_symlink=False),
    name="workspace-map-assets",
)

# ── Routers ────────────────────────────────────────────────────
app.include_router(metrics.router)
app.include_router(calendar.router)
app.include_router(interviews.router)
app.include_router(base_cv.router)
app.include_router(money.router)
app.include_router(job_cards.router)
app.include_router(run_routes.router)
app.include_router(motion.router)
app.include_router(files.router)
app.include_router(tasks.router)
app.include_router(nyc.router)
app.include_router(tiles.router)
app.include_router(pages.router)
