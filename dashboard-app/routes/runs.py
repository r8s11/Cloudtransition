"""Run tab: provider model catalogues, run validation, execution and run records."""

import json
import math
import os
import re
import secrets
import select
import shlex
import shutil
import signal
import subprocess
import threading
import time
import urllib.error
import urllib.request
from contextlib import ExitStack, contextmanager
from datetime import date, datetime
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, Header, Request
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

from core import agents as forge_agents
from core import ai_usage, config, cv_documents, cv_wording, email_archive, email_updates, prep_kit
from core import workspace_content as wc
from core.store import _FILE_WRITE_LOCK, _atomic_write, load_yaml
from core.today import current_week_of_year
from routes.common import templates
from .run_models.constants import ALLOWED_EFFORT, ALLOWED_MODELS, DEFAULT_CLAUDE_MODEL, PROVIDERS
from .run_models.policy import _card_allows_provider
from .run_models.parse import _parse_model

router = APIRouter()


# ══════════════════════════════════════════════════════════════
# Skill runner — fire Claude Code skills headlessly from buttons
# ══════════════════════════════════════════════════════════════
# Security model: the browser sends a skill *id* from config.SKILL_RUNNERS,
# never an arbitrary prompt or command. Inputs are validated and passed as
# subprocess arguments, without shell=True.

RUN_TIMEOUT = 1800  # 30 min — real skill passes take minutes, not seconds
MAX_RUNS_KEPT = 50
RUNS_LOG_TAIL = 262144  # bytes of runs.log read for "last run"


def _last_finished_run(skill: str) -> dict | None:
    """Newest finished runs.log event for one runner card; survives restarts."""
    try:
        with config.RUNS_LOG.open("rb") as fh:
            size = fh.seek(0, 2)
            fh.seek(max(0, size - RUNS_LOG_TAIL))
            tail = fh.read().decode("utf-8", errors="replace")
    except OSError:
        return None
    for line in reversed(tail.splitlines()):
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if isinstance(event, dict) and event.get("skill") == skill and event.get("status") != "running":
            return event
    return None


# ── Model providers for Run executions ───────────────────────────
# The model constants live in run_models.constants so the extracted modules
# share one definition; re-imported here for existing callers and tests.

# Local catalogue locations (no credentials, no network at build time).
CODEX_CACHE = Path.home() / ".codex" / "models_cache.json"
OPENROUTER_CATALOG = Path.home() / ".hermes.bak" / "cache" / "openrouter_curated_catalog.json"
OPENROUTER_METADATA = Path.home() / ".hermes.bak" / "cache" / "openrouter_model_metadata.json"
OPENROUTER_API_URL = "https://openrouter.ai/api/v1/chat/completions"
OPENROUTER_API_KEY_ENV = "OPENROUTER_API_KEY"

# Bounds for workspace text inlined into OpenRouter prompts (no file tools).
CONTEXT_MAX_FILE_CHARS = 80_000
CONTEXT_MAX_CHARS = 160_000

# Claude Code reads files inside the workspace without an allow rule, even in
# dontAsk mode; deny rules win over that. Applied to every allowlisted Claude run.
CLAUDE_SECRET_DENY = (
    "Read(**/.env)",
    "Read(**/.env.*)",
    "Read(**/client_secret*)",
    "Read(**/*token*.json)",
    "Read(**/*credentials*.json)",
    "Read(College Planning/**)",
    "Read(IT Mgmt/Employer-IT-Playbook-Private/**)",
)


def _is_free_model_id(model_id: str) -> bool:
    """OpenCode/OpenRouter free models are marked with -free or :free."""
    return model_id.endswith(":free") or model_id.endswith("-free")


def _load_codex_models():
    """Visible Codex catalogue entries: [{id, label, efforts}], available, reason."""
    if _resolve_codex_exe() is None:
        return [], False, "codex executable not on PATH"
    try:
        raw = json.loads(CODEX_CACHE.read_text())
    except (FileNotFoundError, json.JSONDecodeError, OSError) as exc:
        return [], False, f"Codex catalogue unreadable: {exc}"
    entries = raw.get("models") if isinstance(raw, dict) else raw
    if not isinstance(entries, list):
        return [], False, "Codex catalogue has no model list"
    seen = set()
    models = []
    for m in entries:
        if not isinstance(m, dict):
            continue
        if m.get("visibility") != "list" or not m.get("supported_in_api"):
            continue
        slug = m.get("slug") or m.get("id")
        if not slug or slug in seen:
            continue
        seen.add(slug)
        levels = m.get("supported_reasoning_levels") or []
        efforts = ["default"]
        for lv in levels:
            if isinstance(lv, dict) and lv.get("effort") and lv["effort"] not in efforts:
                efforts.append(lv["effort"])
        models.append({"id": slug, "label": m.get("display_name") or slug, "efforts": efforts})
    models.sort(key=lambda x: x["label"])
    return (models, True, None) if models else ([], False, "Codex catalogue has no visible entries")


def _resolve_executable(name: str, fallbacks: tuple[Path, ...]) -> str | None:
    """Locate an executable on PATH, then at known install locations.

    launchd starts the dashboard with a minimal PATH that does not include
    per-user bin directories, so PATH alone is not enough.
    """
    try:
        proc = subprocess.run(["which", name], capture_output=True, text=True, timeout=5)
        if proc.returncode == 0 and proc.stdout.strip():
            return proc.stdout.strip().splitlines()[0]
    except (FileNotFoundError, subprocess.TimeoutExpired, OSError):
        pass
    for candidate in fallbacks:
        if candidate.exists() and os.access(candidate, os.X_OK):
            return str(candidate)
    return None


def _resolve_opencode_exe() -> str | None:
    """Locate the `opencode` executable, checking PATH then common install spots."""
    return _resolve_executable(
        "opencode",
        (
            Path.home() / ".opencode" / "bin" / "opencode",
            Path("/usr/local/bin/opencode"),
            Path("/opt/homebrew/bin/opencode"),
        ),
    )


def _resolve_codex_exe() -> str | None:
    """Locate the `codex` executable, checking PATH then common install spots."""
    return _resolve_executable(
        "codex",
        (
            Path.home() / ".local" / "bin" / "codex",
            Path("/opt/homebrew/bin/codex"),
            Path("/usr/local/bin/codex"),
        ),
    )


def _load_opencode_models():
    """OpenCode models from `opencode models`: free ones, plus openai/* which run on the
    signed-in ChatGPT account (usage-checked before launch). [{id, label, efforts}], available, reason."""
    exe = _resolve_opencode_exe()
    if exe is None:
        return [], False, "opencode executable not on PATH"
    mode = []
    for _ in range(2):
        try:
            proc = subprocess.run(
                [exe, "models", *mode],
                cwd=config.WORKSPACE,
                env=_run_env(),
                capture_output=True,
                text=True,
                timeout=30,
            )
        except subprocess.TimeoutExpired:
            reason = "OpenCode model discovery timed out"
        except OSError as exc:
            return [], False, f"OpenCode could not start: {exc}"
        else:
            if proc.returncode == 0:
                break
            if "Location plugins did not finish activating" in proc.stderr:
                # The shared server keeps warming after this request returns 503.
                reason = "OpenCode is still starting. Use Refresh models to try again."
                continue
            reason = f"OpenCode model discovery exited {proc.returncode}"
            if detail := next(iter(proc.stderr.strip().splitlines()), ""):
                reason += f": {detail[:200]}"
        # Stale shared service registrations must not block discovery.
        mode = ["--standalone"]
    else:
        return [], False, reason
    ids = [
        mid
        for mid in (line.strip() for line in proc.stdout.splitlines())
        if "/" in mid
        and ((_is_free_model_id(mid) and "opus" not in mid.lower()) or mid.startswith("openai/"))
    ]
    seen = set()
    models = []
    for mid in ids:
        if mid in seen:
            continue
        seen.add(mid)
        account = mid.startswith("openai/")
        models.append({"id": mid, "label": f"{mid} (ChatGPT account)" if account else mid, "efforts": ["default"]})
    # Prefer native OpenCode free models. OpenCode Go can be listed even when
    # its endpoint refuses connections; keep it available for explicit picks.
    models.sort(key=lambda x: (
        x["id"].startswith("openai/"), not x["id"].startswith("opencode/"), x["id"],
    ))
    return (models, True, None) if models else ([], False, "opencode catalogue has no free entries")


def _load_openrouter_models():
    """Free OpenRouter models from the curated catalogue: [{id, label, efforts}], available, reason."""
    try:
        raw = json.loads(OPENROUTER_CATALOG.read_text())
    except FileNotFoundError:
        return [], False, "No local OpenRouter model catalogue. Other providers are unaffected."
    except (json.JSONDecodeError, OSError) as exc:
        return [], False, f"OpenRouter catalogue unreadable: {exc}"
    curated = raw.get("curated") if isinstance(raw, dict) else None
    if not isinstance(curated, list):
        return [], False, "OpenRouter catalogue has no curated list"
    metadata = {}
    try:
        metadata = json.loads(OPENROUTER_METADATA.read_text())
    except (FileNotFoundError, json.JSONDecodeError, OSError):
        metadata = {}
    if not isinstance(metadata, dict):
        metadata = {}
    seen = set()
    models = []
    for entry in curated:
        if not isinstance(entry, (list, tuple)) or len(entry) < 1:
            continue
        mid = entry[0]
        if not isinstance(mid, str) or not mid or any(char.isspace() for char in mid):
            continue
        is_free = _is_free_model_id(mid)
        # zero-price confirmation from metadata (listing is not entitlement).
        # Missing pricing is NOT treated as free: only explicitly zero-priced
        # models qualify.
        info = metadata.get(mid) or metadata.get(mid.split(":")[0]) or {}
        if not isinstance(info, dict):
            info = {}
        pricing = info.get("pricing") if isinstance(info.get("pricing"), dict) else None
        if pricing is not None:
            try:
                prompt_price = float(pricing["prompt"])
                comp_price = float(pricing["completion"])
            except (KeyError, TypeError, ValueError):
                prompt_price = comp_price = None
            if prompt_price == 0 and comp_price == 0:
                is_free = True
        if not is_free:
            continue
        if mid in seen:
            continue
        seen.add(mid)
        models.append({"id": mid, "label": mid, "efforts": ["default"]})
    models.sort(key=lambda x: x["id"])
    return (models, True, None) if models else ([], False, "OpenRouter catalogue has no free entries")


def _fetch_skill_catalog():
    """Assemble the full provider-labelled catalogue (fresh on each call)."""
    claude_models = [
        {"id": m, "label": label, "efforts": list(ALLOWED_EFFORT)} for m, label in ALLOWED_MODELS.items()
    ]
    codex_models, codex_ok, codex_reason = _load_codex_models()
    opencode_models, opencode_ok, opencode_reason = _load_opencode_models()
    openrouter_models, openrouter_ok, openrouter_reason = _load_openrouter_models()
    return {
        "models": list(ALLOWED_MODELS),
        "effort": list(ALLOWED_EFFORT),
        "provider_models": {
            "claude": claude_models,
            "codex": codex_models,
            "opencode": opencode_models,
            "openrouter": openrouter_models,
        },
        "provider_available": {
            "claude": True,
            "codex": codex_ok,
            "opencode": opencode_ok,
            "openrouter": openrouter_ok,
        },
        "provider_unavailable_reason": {
            "codex": codex_reason,
            "opencode": opencode_reason,
            "openrouter": openrouter_reason,
        },
    }

# The catalogue is read by the Run tab on open. OpenCode listing spawns a
# private server (~4 s), so cache the assembled payload and warm it from any
# dashboard visit; "Refresh models" still forces a rebuild.
_SKILL_CATALOG_TTL = 300.0
_SKILL_CATALOG: dict[str, object] = {
    "payload": None,
    "built_at": 0.0,
    "building": False,
}
_SKILL_CATALOG_LOCK = threading.Lock()


def runner_engine(cfg: dict) -> dict:
    """What a runner spends when it runs; cards are tagged and ordered by this.

    A shell runner is local unless it declares the API it calls: `kind` alone
    cannot tell `brain.py index` from `triage_jev.py`, which bills Jev.
    """
    if cfg.get("engine") == "jev":
        return {"tier": "api", "label": "Jev API · paid"}
    if cfg["kind"] == "shell":
        return {"tier": "local", "label": "No model · $0"}
    providers = cfg.get("providers") or []
    if providers == ["opencode"]:
        return {"tier": "model", "label": "Model · OpenCode free or ChatGPT"}
    if "opencode" in providers:
        return {"tier": "model", "label": "Model · OpenCode free, ChatGPT or Claude"}
    return {"tier": "model", "label": "Model · Claude by default"}


def _skill_catalog_payload() -> dict:
    """The full catalogue response (provider models plus renderable skills)."""
    return {
        **_fetch_skill_catalog(),
        "skills": [
            {
                "id": sid,
                "label": cfg["label"],
                "blurb": cfg["blurb"],
                "icon": cfg["icon"],
                "kind": cfg["kind"],
                "model": cfg.get("model"),
                "options": cfg.get("options", cfg["kind"] == "claude"),
                "input_label": cfg.get("input_label"),
                "input_type": cfg.get("input_type", "url"),
                "input_help": cfg.get("input_help"),
                "providers": cfg.get("providers"),
                "remember_model": sid in config.JOB_PIPELINE_RUNNERS,
                "engine": runner_engine(cfg),
            }
            for sid, cfg in config.SKILL_RUNNERS.items()
        ],
    }


def _cached_skill_catalog(force: bool = False) -> dict:
    """Return a cached catalogue, rebuilding it when stale or forced."""
    now = time.monotonic()
    with _SKILL_CATALOG_LOCK:
        cached = _SKILL_CATALOG["payload"]
        if (
            not force
            and cached is not None
            and now - float(_SKILL_CATALOG["built_at"]) < _SKILL_CATALOG_TTL
        ):
            return cached  # type: ignore[return-value]
        payload = _skill_catalog_payload()
        _SKILL_CATALOG["payload"] = payload
        _SKILL_CATALOG["built_at"] = time.monotonic()
        return payload


def _warm_skill_catalog() -> None:
    """Build the catalogue off the request path so the next Run visit is fast."""
    now = time.monotonic()
    with _SKILL_CATALOG_LOCK:
        cached = _SKILL_CATALOG["payload"]
        if (
            cached is not None
            and now - float(_SKILL_CATALOG["built_at"]) < _SKILL_CATALOG_TTL
        ):
            return
        if _SKILL_CATALOG["building"]:
            return
        _SKILL_CATALOG["building"] = True

    def build() -> None:
        try:
            # Not forced: if a page request filled the cache first, reuse it.
            _cached_skill_catalog()
        except Exception:  # noqa: BLE001 — a failed warm must not break the page
            pass
        finally:
            with _SKILL_CATALOG_LOCK:
                _SKILL_CATALOG["building"] = False

    threading.Thread(target=build, name="skill-catalog-warm", daemon=True).start()


_RUNS: dict[str, dict] = {}
_RUNS_LOCK = threading.Lock()
_SKILL_GAPS = "skill-gaps"
_skill_gaps_pending = False


class _BatchCancelled(Exception):
    pass


class _BatchRun:
    """Tracks only the subprocess groups owned by one cancellable batch item."""

    def __init__(self, run_id: str):
        self.run_id = run_id
        self.cancelled = False
        self.groups: set[int] = set()

    @staticmethod
    def _kill(group: int) -> None:
        try:
            os.killpg(group, signal.SIGKILL)
        except ProcessLookupError:
            pass

    def cancel_locked(self) -> None:
        if not self.cancelled:
            self.cancelled = True
            for group in self.groups:
                self._kill(group)

    @contextmanager
    def process(self, argv, **kwargs):
        with _RUNS_LOCK:
            if self.cancelled:
                raise _BatchCancelled
            proc = subprocess.Popen(argv, start_new_session=True, **kwargs)
            self.groups.add(proc.pid)
        try:
            with proc:
                yield proc
        finally:
            with _RUNS_LOCK:
                self.groups.remove(proc.pid)

    def run(self, argv, *, timeout, capture_output=False, check=False, **kwargs):
        if capture_output:
            kwargs.update(stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        with self.process(argv, **kwargs) as proc:
            try:
                stdout, stderr = proc.communicate(timeout=timeout)
            except subprocess.TimeoutExpired:
                self._kill(proc.pid)
                raise
            completed = subprocess.CompletedProcess(argv, proc.returncode, stdout, stderr)
            if check:
                completed.check_returncode()
            return completed

    def finish(self) -> bool:
        with _RUNS_LOCK:
            _BATCH_RUNS.pop(self.run_id, None)
            if entry := _RUNS.get(self.run_id):
                entry.pop("cancellable", None)
            return self.cancelled

    def register_locked(self) -> "_BatchRun":
        """Make this run reachable by single cancel and Stop all runs."""
        _BATCH_RUNS[self.run_id] = self
        if entry := _RUNS.get(self.run_id):
            entry["cancellable"] = True
        return self


_BATCH_RUNS: dict[str, _BatchRun] = {}


class RunRequest(BaseModel):
    skill: str
    model: str | None = None
    effort: str | None = None
    input: str | None = None
    email_evidence_consent: bool = False
    forge_tracker_consent: bool = False
    batch: bool = False
    # A caller that already created a private record (Motion Director's attempt)
    # passes its id so the record and the run share one provenance link.
    run_id: str | None = None


def _parse_job_reader_input(value: str) -> dict | None:
    """Accept the legacy job-id/URL line or a bounded pasted description."""
    if re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79} https?://\S{1,2000}", value):
        jid, url = value.split(" ", 1)
        return {"job_id": jid, "url": url, "source_type": "url"}
    match = re.fullmatch(r"([a-z0-9][a-z0-9-]{0,79})\n\n(.+)", value, re.DOTALL)
    if not match:
        return None
    description = match.group(2).strip()
    if len(description) < 100 or len(description) > 50_000 or "\x00" in description:
        return None
    return {"job_id": match.group(1), "url": "", "source_type": "pasted"}


def _log_run(entry: dict) -> None:
    """Append one JSON event per state change; preserve command and output path."""
    with config.RUNS_LOG.open("a") as fh:
        fh.write(
            json.dumps(
                {
                    "timestamp": datetime.now().astimezone().isoformat(),
                    **entry,
                },
                ensure_ascii=False,
            )
            + "\n"
        )


def _record_run_locked(entry: dict) -> None:
    _log_run(entry)
    _RUNS[entry["id"]] = entry
    completed = sorted(
        (key for key, run in _RUNS.items() if run["status"] != "running"),
        key=lambda key: _RUNS[key]["started"],
    )
    for stale in completed[:-MAX_RUNS_KEPT]:
        _RUNS.pop(stale, None)


def _reserve_skill_gaps_locked() -> tuple[dict, dict]:
    cfg = config.SKILL_RUNNERS[_SKILL_GAPS]
    spec, command = _resolve_run(cfg, RunRequest(skill=_SKILL_GAPS))
    run = {
        "id": uuid4().hex, "skill": _SKILL_GAPS, "label": cfg["label"],
        "provider": None, "model": None, "effort": "default", "status": "running",
        "started": datetime.now().strftime("%Y-%m-%d %H:%M:%S"), "command": command,
        "output": None, "duration": None, "preview": None,
    }
    _record_run_locked(run)
    return run.copy(), spec


def _launch_skill_gaps(run: dict, spec: dict) -> None:
    global _skill_gaps_pending
    try:
        threading.Thread(target=_execute_run, args=(run["id"], spec), daemon=True).start()
    except RuntimeError:
        with _RUNS_LOCK:
            _skill_gaps_pending = False
            active = _RUNS[run["id"]]
            active.update(status="failed", duration="0.0s", exit_code=-1,
                          finished=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                          preview="Could not start the local Skill Gaps worker. Run again.")
            _log_run(active)
        raise


def _queue_skill_gaps() -> tuple[dict, bool]:
    global _skill_gaps_pending
    with _RUNS_LOCK:
        for run in _RUNS.values():
            if run["skill"] == _SKILL_GAPS and run["status"] == "running":
                _skill_gaps_pending = True
                return run.copy(), True
        run, spec = _reserve_skill_gaps_locked()
    _launch_skill_gaps(run, spec)
    return run, False


_PREP_KIT = "prep-kit"
PREP_KIT_MODEL = "claude-sonnet-5-5"  # used when the tailoring run was not on a Claude model


def _finish_prep_kit(jid: str, returncode: int, raw: str) -> dict:
    """Publish the model's text; the result never echoes model output, which can hold contact details."""
    if returncode:
        return {"status": "failed", "exit_code": returncode, "body": f"Prep kit model exited with code {returncode}. Nothing saved."}
    try:
        prep_kit.publish(jid, raw)
    except ValueError as exc:
        return {"status": "failed", "exit_code": -1, "body": f"Prep kit output rejected: {str(exc)[:200]}. Nothing saved."}
    except Exception:
        return {"status": "failed", "exit_code": -1, "body": "Prep kit could not be saved. Nothing saved."}
    return {"status": "done", "exit_code": 0, "body": "Prep kit saved."}


def _run_prep_kit(run_id: str, jid: str, model: str, effort: str) -> None:
    """Worker body: gate, build the no-tool Claude call, then run it like any recorded run."""
    try:
        if refused := ai_usage.refusal(ai_usage.account_for("claude", model)):
            spec = {"kind": "error", "error": f"Prep kit not run: {refused}"}
        else:
            argv = [
                "claude", "-p", "--model", model, "--permission-mode", "dontAsk",
                "--permission-prompts", "none", "--tools", "", "--strict-mcp-config",
                "--no-session-persistence",
            ]
            if effort != "default":
                argv += ["--effort", effort]
            # The prompt goes over stdin so contact details never reach argv, `ps` or the ledger.
            spec = {"kind": "claude", "argv": argv, "stdin": prep_kit.prompt(jid), "prep_kit": jid}
    except ValueError as exc:
        spec = {"kind": "error", "error": f"Prep kit not run: {str(exc)[:200]}"}
    except Exception:
        spec = {"kind": "error", "error": "Prep kit not run: the request could not be prepared."}
    _execute_run(run_id, spec)


def _queue_prep_kit(jid: str, parent: dict) -> None:
    """Record and start an independent, no-tool Claude run after a tailored CV; never waits for the model."""
    claude = parent.get("provider") == "claude" and parent.get("model") in ALLOWED_MODELS
    model = parent["model"] if claude else PREP_KIT_MODEL
    effort = parent.get("effort") if claude and parent.get("effort") in ALLOWED_EFFORT else "default"
    run = {
        "id": uuid4().hex, "skill": _PREP_KIT, "label": "Prep kit", "provider": "claude",
        "model": model, "effort": effort, "status": "running",
        "started": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "command": f"claude -p --model {model} --tools none <prompt withheld>",
        "output": None, "duration": None, "preview": None, "parent": parent["id"],
    }
    with _RUNS_LOCK:
        _record_run_locked(run)
    try:
        threading.Thread(target=_run_prep_kit, args=(run["id"], jid, model, effort), daemon=True).start()
    except RuntimeError:
        with _RUNS_LOCK:
            run.update(status="failed", duration="0.0s", exit_code=-1,
                       finished=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                       preview="Could not start the Prep kit worker.")
            _log_run(run)
        raise


def _build_update_sheet_prompt() -> str:
    """Reuse the prompt already embedded in index.html so there is one copy."""
    today = date.today()
    src = (Path(__file__).resolve().parents[1] / "templates" / "index.html").read_text()
    m = re.search(r'<template id="update-sheet-prompt">(.*?)</template>', src, re.S)
    if not m:
        return (
            "Update the CloudTransition workspace so every dated file reflects today."
        )
    return (
        m.group(1)
        .replace("{{ today }}", today.isoformat())
        .replace("{{ current_week }}", str(current_week_of_year(today)))
    )




AUTO_MODEL = "auto"


def _account_load(acct: dict) -> str:
    """'Claude at 92%' from the fullest usage window, or why usage is unknown."""
    if acct.get("error"):
        return f"{acct['label']} usage unknown"
    peak = max((w["used_percent"] for w in acct.get("windows") or []), default=0)
    return f"{acct['label']} at {peak:.0f}%"


def _auto_pick(cfg: dict) -> tuple[str | None, str]:
    """The model "Auto" resolves to for this card, and a one-line reason.

    Agent cards that may only use OpenCode run its free model (no account). Every other
    model card tries Claude, then Codex (ChatGPT), and takes the first whose account has
    room. Returns (None, reason) when neither has room, so nothing is sent.
    """
    allowed = cfg.get("providers")
    if cfg["kind"] == "opencode-agent":
        catalogue, ok, why = _load_opencode_models()
        free = next((m["id"] for m in catalogue if not m["id"].startswith("openai/")), None) if ok else None
        if free:
            return f"opencode:{free}", f"Agent card: free OpenCode model {free}, no account used."
        if not (allowed and "claude" in allowed):
            return None, f"No free OpenCode model available ({why or 'empty catalogue'}); no request was sent."
    candidates = []
    if not allowed or "claude" in allowed:
        model = cfg.get("model", DEFAULT_CLAUDE_MODEL)
        candidates.append(("claude", f"claude:{model}"))
    if not allowed or "codex" in allowed:
        models, ok, _why = _load_codex_models()
        if ok and models:
            candidates.append(("chatgpt", f"codex:{models[0]['id']}"))
    accounts = {a["id"]: a for a in ai_usage.usage()["accounts"]}
    skipped = []
    for account_id, selection in candidates:
        acct = accounts[account_id]
        if acct["available"]:
            using = f"using {acct['label']}" + (" (Codex)" if account_id == "chatgpt" else "")
            return selection, f"{', '.join(skipped + [_account_load(acct)])}; {using}."
        skipped.append(_account_load(acct))
    if not candidates:
        return None, "No account-backed model fits this card; pick one by hand."
    return None, f"{' and '.join(skipped)}; no account has room, so no request was sent."




def _run_openrouter(model_id: str, prompt: str) -> dict:
    """Call the OpenRouter chat API. Returns {status, exit_code, body}.

    Never logs the API key. Returns a failed result when
    OPENROUTER_API_KEY is unset, so no model call is made.
    """
    api_key = os.environ.get(OPENROUTER_API_KEY_ENV)
    if not api_key:
        return {
            "status": "failed",
            "exit_code": -1,
            "body": (
                "OpenRouter is not configured: set OPENROUTER_API_KEY. "
                "No model call was made."
            ),
        }
    payload = json.dumps(
        {"model": model_id, "messages": [{"role": "user", "content": prompt}]}
    ).encode()
    request = urllib.request.Request(
        OPENROUTER_API_URL,
        data=payload,
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=RUN_TIMEOUT) as resp:
            body = resp.read().decode("utf-8", "replace")
            result = {"status": "done", "exit_code": 0, "body": body}
            try:
                data = json.loads(body)
                usage = data.get("usage") if isinstance(data, dict) else None
                cost = usage.get("cost") if isinstance(usage, dict) else None
                if type(cost) in (int, float) and 0 <= cost and math.isfinite(cost):
                    result["cost"] = cost
            except (ValueError, OverflowError):
                pass
            return result
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")[:2000]
        return {"status": "failed", "exit_code": -1, "body": body}
    except urllib.error.URLError as exc:
        return {
            "status": "failed",
            "exit_code": -1,
            "body": f"OpenRouter request failed: {exc}",
        }
    except OSError as exc:
        return {"status": "failed", "exit_code": -1, "body": f"OpenRouter error: {exc}"}


def _workspace_context(files: list[str]) -> str:
    """Inline a card's declared files for providers that cannot read them.

    Paths outside the workspace and privacy-flagged paths are skipped, and the
    rendered text is bounded so a request cannot balloon.
    """
    base = config.WORKSPACE.resolve()
    remaining = CONTEXT_MAX_CHARS
    parts: list[str] = []
    for rel in files:
        rel_path = Path(rel)
        target = (config.WORKSPACE / rel_path).resolve()
        try:
            target.relative_to(base)
        except ValueError:
            continue
        if wc.privacy_violation(rel_path.as_posix()) or not target.is_file():
            continue
        try:
            text = target.read_text(encoding="utf-8", errors="replace")
        except OSError:
            continue
        limited = text[: min(CONTEXT_MAX_FILE_CHARS, max(remaining, 0))]
        if not limited:
            break
        numbered = "\n".join(
            f"{number:>5}| {line}"
            for number, line in enumerate(limited.splitlines(), start=1)
        )
        suffix = "\n… truncated" if len(limited) < len(text) else ""
        parts.append(f"### {rel_path.as_posix()}\n{numbered}{suffix}")
        remaining -= len(numbered)
        if remaining <= 0:
            break
    if not parts:
        return ""
    return (
        "Workspace context follows because this provider cannot read files. "
        "Use it and cite line numbers as path:line.\n\n" + "\n\n".join(parts)
    )

def _provider_skill_prompt(prompt: str, provider: str) -> str:
    """Resolve the allowlisted card's slash skill for non-Claude providers."""
    match = re.match(r"^/([a-z0-9-]+)(?:\s+|$)", prompt)
    if provider == "claude" or not match:
        return prompt
    name = match.group(1)
    roots = (
        config.WORKSPACE / ".claude" / "skills",
        config.WORKSPACE / ".agents" / "skills",
        Path.home() / ".claude" / "skills",
        Path.home() / ".agents" / "skills",
    )
    source = next((root / name / "SKILL.md" for root in roots if (root / name / "SKILL.md").is_file()), None)
    if source is None:
        raise ValueError(f"Skill {name} is not installed; no run started")
    try:
        instructions = source.read_text(encoding="utf-8")
    except OSError as exc:
        raise ValueError(f"Skill {name} cannot be read; no run started") from exc
    if len(instructions) > CONTEXT_MAX_FILE_CHARS:
        raise ValueError(f"Skill {name} exceeds the prompt limit; no run started")
    access = (
        "You have no local file or command tools. Use the supplied context; report any "
        "missing references or capabilities instead of inventing results."
        if provider == "openrouter"
        else f"Resolve the skill's relative reference and script paths against {source.parent}."
    )
    return f"Apply the {name} skill to this task:\n{prompt[match.end():]}\n\n{access}\n\nSkill instructions ({source}):\n{instructions}"



def _resolve_run(cfg: dict, req: RunRequest, staging: str = "") -> tuple[dict, str]:
    """Build a run specification. Returns (run_spec, human-readable command).

    run_spec has a "kind" key: "shell", "claude", "codex", "opencode", or
    "openrouter". Subprocess kinds carry an "argv" list; OpenRouter carries
    "model" and "prompt" and is dispatched over HTTP in _execute_run.
    """
    if cfg["kind"] == "shell":
        argv = list(cfg["argv"])
        if cfg.get("input_argv") and req.input:
            argv.append(req.input)
        return {"kind": "shell", "argv": argv}, shlex.join(argv)

    today = date.today()
    if cfg.get("prompt") is None:
        prompt = _build_update_sheet_prompt()
    else:
        # Placeholders: {input} (validated form value), {today}, {week}, and
        # {staging} (a per-run folder path the server chose, never user input).
        prompt = cfg["prompt"].format(
            input=req.input or "",
            today=today.isoformat(),
            week=current_week_of_year(today),
            staging=staging,
        )

    options = cfg.get("options", True)
    if options and req.model is not None:
        parsed = _parse_model(req.model)
        if parsed is None:
            provider, model_id = "claude", cfg.get("model", DEFAULT_CLAUDE_MODEL)
        else:
            provider, model_id = parsed
    else:
        provider, model_id = "claude", cfg.get("model", DEFAULT_CLAUDE_MODEL)

    effort = req.effort if req.effort and req.effort != "default" else None
    prompt = _provider_skill_prompt(prompt, provider)


    # OpenRouter chats cannot read files, so inline the card's declared
    # workspace context for it. Local CLIs (claude/codex/opencode) read the
    # files themselves and must not get a copy in the prompt.
    if provider == "openrouter" and cfg.get("context_files"):
        if context := _workspace_context(cfg["context_files"]):
            prompt = f"{prompt}\n\n{context}"

    if provider == "claude":
        argv = [
            "claude",
            "-p",
            prompt,
            "--model",
            model_id,
            "--permission-mode",
            "dontAsk" if cfg.get("read_only") or cfg.get("permissions") else "acceptEdits",
            "--permission-prompts",
            "none",
        ]
        if cfg.get("read_only"):
            argv += [
                "--tools",
                "Read,Glob,Grep,Skill",
                "--allowedTools",
                "Read,Glob,Grep,Skill",
            ]
        if perms := cfg.get("permissions"):
            allow = [rule.replace("{staging}", staging) for rule in perms["allow"]]
            argv += ["--tools", ",".join(perms["tools"]), "--allowedTools", *allow]
            argv += ["--disallowedTools", *CLAUDE_SECRET_DENY]
            for d in perms.get("add_dirs", []):
                argv += ["--add-dir", d]
        if cfg["kind"] == "opencode-agent":
            # Same brief as the OpenCode agent; the card's allowlist above replaces its rules.
            instructions = forge_agents.agent_instructions(cfg.get("agent") or "")
            if instructions is None or not perms:
                return (
                    {"kind": "error", "error": "This agent card has no Claude definition or allowlist; no run started"},
                    "claude -p <prompt>",
                )
            argv += ["--append-system-prompt", instructions, "--no-session-persistence"]
        if effort:
            argv += ["--effort", effort]
        return {"kind": "claude", "argv": argv}, shlex.join(argv)

    if provider == "codex":
        exe = _resolve_codex_exe()
        if exe is None:
            return (
                {"kind": "error", "error": "codex executable not on PATH"},
                "codex exec -m <model> <prompt>",
            )
        sandbox = "read-only" if cfg.get("read_only") else "workspace-write"
        argv = [
            exe,
            "exec",
            "-m",
            model_id,
            "-s",
            sandbox,
            "-C",
            str(config.WORKSPACE),
            "--color",
            "never",
            prompt,
        ]
        if effort:
            argv += ["-c", f"model_reasoning_effort={effort}"]
        return {"kind": "codex", "argv": argv}, shlex.join(argv)

    if provider == "opencode":
        exe = _resolve_opencode_exe()
        if exe is None:
            return (
                {"kind": "error", "error": "opencode executable not on PATH"},
                "opencode run --standalone -m <model> <prompt>",
            )
        # --standalone avoids the shared background service so a stale service
        # registration cannot make the run hang.
        argv = [exe, "run", "--standalone"]
        if cfg.get("kind") == "opencode-agent":
            agent = cfg.get("agent")
            if not agent:
                return (
                    {
                        "kind": "error",
                        "error": "opencode-agent card has no agent configured",
                    },
                    "opencode run --standalone --agent <agent> -m <model> <prompt>",
                )
            argv += ["--agent", agent]
        argv += ["-m", model_id, prompt]
        return {"kind": "opencode", "argv": argv}, shlex.join(argv)

    # openrouter — dispatched over HTTP in _execute_run
    return (
        {"kind": "openrouter", "model": model_id, "prompt": prompt},
        f"openrouter {model_id} <prompt>",
    )


def _run_env() -> dict:
    """Child environment with PWD matching cwd.

    `opencode run` finds its project (agents, and the Location its relative
    permission paths are matched against) from $PWD, not the process cwd. The
    server's own PWD (e.g. dashboard-app/) would otherwise leak into runs.
    """
    return {**os.environ, "PWD": str(config.WORKSPACE)}


@contextmanager
def _private_opencode(exe: str, batch: _BatchRun | None = None):
    """Keep one authenticated loopback server alive through verification and execution."""
    env = _run_env()
    env.update(OPENCODE_SERVER_USERNAME="dashboard", OPENCODE_SERVER_PASSWORD=secrets.token_urlsafe(32))
    for key in ("NO_PROXY", "no_proxy"):
        env[key] = ",".join(filter(None, (env.get(key), "127.0.0.1")))
    start = batch.process if batch else subprocess.Popen
    run = batch.run if batch else subprocess.run
    with start(
        [exe, "serve", "--stdio", "--port", "0"],
        cwd=config.WORKSPACE, env=env,
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
    ) as server:
        try:
            if not select.select([server.stdout], [], [], 15)[0]:
                raise OSError("Private OpenCode server did not announce its address")
            try:
                url = json.loads(server.stdout.readline(4096))["url"]
            except (ValueError, TypeError, KeyError) as exc:
                raise OSError("Private OpenCode server did not announce a valid address") from exc
            if not isinstance(url, str) or not re.fullmatch(r"http://127\.0\.0\.1:[0-9]{1,5}", url):
                raise OSError("Private OpenCode server did not announce a loopback address")

            # The models API waits for plugins; debug agents can return built-ins too early.
            for _ in range(3):
                try:
                    ready = run(
                        [exe, "models", "--server", url], cwd=config.WORKSPACE, env=env,
                        stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, text=True, timeout=20,
                    )
                except subprocess.TimeoutExpired:
                    continue
                if ready.returncode == 0:
                    break
                if "Location plugins did not finish activating" not in ready.stderr:
                    raise OSError("Private OpenCode server could not load models")
            else:
                raise OSError("Private OpenCode server did not finish loading workspace plugins")
            yield url, env
        finally:
            server.terminate()
            try:
                server.wait(timeout=3)
            except subprocess.TimeoutExpired:
                server.kill()


def _opencode_resolved_agents(server: tuple[str, dict] | None = None, batch: _BatchRun | None = None) -> list | None:
    """`opencode debug agents` from the workspace root: OpenCode's own resolution
    of every agent's instructions and permission rules, or None if it gives no
    readable answer."""
    mode, env = (["--server", server[0]], server[1]) if server else (["--standalone"], _run_env())
    try:
        run = batch.run if batch else subprocess.run
        proc = run(
            [_resolve_opencode_exe() or "opencode", "debug", "agents", *mode],
            cwd=config.WORKSPACE,
            env=env,
            capture_output=True,
            text=True,
            timeout=60,
            check=False,
        )
        resolved = json.loads(proc.stdout) if proc.returncode == 0 else None
    except (OSError, subprocess.TimeoutExpired, ValueError):
        return None
    return resolved if isinstance(resolved, list) else None


def _verify_opencode_agent(
    run_id: str, verify: dict, server: tuple[str, dict] | None = None, batch: _BatchRun | None = None
) -> dict | None:
    """Check OpenCode's resolved agent against the definition hashed at launch.

    Records the outcome on the run. Fails closed: anything but "matched"
    (file changed, other instructions, unknown agent, a permission probe with
    the wrong effect, or no readable answer from OpenCode) returns a failed
    result and nothing launches. Returns None to go ahead.
    """
    expected = verify["expected"]
    current = forge_agents.launch_definition(verify["agent"])
    if current is None or current["sha256"] != expected["sha256"]:
        check = {"check": "mismatch", "detail": f"{expected['path']} changed or vanished after the run was requested."}
    else:
        resolved = _opencode_resolved_agents(server, batch) if batch else _opencode_resolved_agents(server)
        if resolved is not None:
            check = forge_agents.check_resolved_agent(verify["agent"], resolved, expected, verify.get("policy"))
        else:
            check = {
                "check": "unverified",
                "detail": "opencode debug agents gave no readable answer, so the definition could not be verified.",
            }
    with _RUNS_LOCK:
        entry = _RUNS.get(run_id)
        if entry is not None:
            entry["definition"].update(check)
    if check["check"] != "matched":
        return {"status": "failed", "exit_code": -1, "body": f"Not started: {check['detail']}"}
    return None


def _append_agent_event(agent: str, event: dict) -> str | None:
    """Append one JSON line to an agent's existing memory log; None on success.

    Never creates the memory folder (a missing one usually means the drive or
    workspace is not what we expect). Adds a newline first if the log lacks one.
    """
    log = Path(forge_agents.AGENT_STATE) / agent / "memory" / "log.jsonl"
    if not log.parent.is_dir():
        return f"{log.parent} is missing; memory event not recorded and nothing was created."
    line = json.dumps(event, ensure_ascii=False) + "\n"
    try:
        with _FILE_WRITE_LOCK, log.open("a+b") as fh:
            fh.seek(0, 2)
            if fh.tell():
                fh.seek(-1, 2)
                if fh.read(1) != b"\n":
                    line = "\n" + line
            fh.write(line.encode("utf-8"))
    except OSError as exc:
        return f"Memory event not recorded: {exc}"
    return None


def _stage_job_reading(job: dict) -> str | None:
    """Create this run's empty staging folder; None on success, else why not.

    Only under an existing workspace/agents/job-reader/ (never recreated if the
    drive or agent folder is missing).
    """
    root = Path(forge_agents.AGENT_STATE) / "job-reader"
    if not root.is_dir():
        return f"{root} is missing; nothing was created."
    try:
        (root / "staging" / job["run_id"]).mkdir(parents=True, exist_ok=False)
    except OSError as exc:
        return f"Cannot create the staging folder: {exc}"
    return None


def _discard_staging(job: dict) -> None:
    """Remove this run's staging folder only; other runs' folders are untouched."""
    shutil.rmtree(Path(forge_agents.AGENT_STATE) / "job-reader" / "staging" / job["run_id"], ignore_errors=True)


def _finish_job_reading(run_id: str, job: dict, result: dict, launched_at: datetime, exited_at: datetime) -> dict:
    """Validate the staged reading, publish it, then record the memory event.

    The agent can write only staging/<run id>/; publishing to outputs/ and the
    memory event are done here, so the agent cannot overwrite another job's
    output or its memory. Timestamps come from this process, never the model.
    A missing or invalid staged file fails the run visibly.
    """
    staged = Path(forge_agents.AGENT_STATE) / "job-reader" / "staging" / run_id
    if result["status"] == "done":
        data, error = forge_agents.validate_staged_reading(staged, job["job_id"])
        if error and error.startswith("No output written") and result["body"].lstrip().split("\n", 1)[0].strip() == "POSTING_UNAVAILABLE":
            error = "Could not read the job description. Try the employer’s direct posting URL."
    else:
        model_error = next((line for line in result["body"].splitlines()
                            if line.startswith("There's an issue with the selected model (")), None)
        data = None
        error = model_error or f"Job Reader exited with code {result['exit_code']}. Open run output for details."
    extras = sorted(p.name for p in staged.glob("*") if p.name != f"{job['job_id']}.json") if staged.is_dir() else []
    with _RUNS_LOCK:
        run = dict(_RUNS.get(run_id) or {"id": run_id})
    final = None
    if data:
        final = forge_agents.finalize_reading(data, run, launched_at, exited_at, datetime.now().astimezone())
        target = Path(forge_agents.AGENT_STATE) / "job-reader" / "outputs" / f"{job['job_id']}.json"
        try:
            with _FILE_WRITE_LOCK:
                _atomic_write(target, json.dumps(final, ensure_ascii=False, indent=2) + "\n")
        except OSError as exc:
            final, error = None, f"Could not publish the output: {exc}"
    _discard_staging(job)
    event = forge_agents.job_reader_event(
        run, job["job_id"], job["url"], final, error, source_type=job.get("source_type", "url")
    )
    memory_error = _append_agent_event("job-reader", event)
    check = (
        f"Output published: workspace/agents/job-reader/outputs/{job['job_id']}.json"
        if final
        else error if result["status"] != "done" else f"Output rejected: {error}"
    )
    if extras:
        check += f" (ignored other staged files: {', '.join(extras)})"
    if final:
        try:
            _queue_skill_gaps()
        except (OSError, RuntimeError):
            check += "\nSkill Gaps could not start; rerun it on Skills."
    memory = memory_error or f"Memory event recorded: {event['event']}"
    status = result["status"] if final and not memory_error else "failed"
    with _RUNS_LOCK:
        if run_id in _RUNS:
            _RUNS[run_id]["output_check"] = check
    return {**result, "status": status, "body": f"{result['body']}\n\n--- dashboard check ---\n{check}\n{memory}\n"}

def _run_email_check(run_id: str, argv: list, env: dict, handle: _BatchRun | None = None) -> dict:
    """Keep private mail inputs out of the general runner log."""
    folder = email_updates.state_path().parent.parent / "staging" / run_id
    try:
        folder.mkdir(mode=0o700)
    except OSError:
        return {"status": "failed", "exit_code": -1, "body": "Cannot create private Gmail staging. Nothing ran."}
    try:
        with _FILE_WRITE_LOCK:
            rows = (load_yaml(config.JOBS_FILE) or {}).get("active_applications") or []
        launched_at = datetime.now().astimezone().isoformat(timespec="seconds")
        path = email_updates.state_path()
        count, freshness = email_archive.stage(folder, rows, email_updates.last_check(path))
        proposals = []
        if count:
            staged = json.loads((folder / "input.json").read_text(encoding="utf-8"))
            proc = (handle.run if handle else subprocess.run)(
                argv, cwd=config.WORKSPACE, env=env, capture_output=True,
                timeout=RUN_TIMEOUT, check=False,
            )
            if proc.returncode:
                return {
                    "status": "failed", "exit_code": proc.returncode,
                    "body": f"{freshness} Gmail review model did not complete. No proposals saved.",
                }
            proposals, error = email_updates.validate(folder / "proposals.json", rows)
            if error:
                return {"status": "failed", "exit_code": -1, "body": "Gmail review returned an invalid proposal file. No proposals saved."}
            proposals = [p for p in proposals if email_archive.has_evidence(staged, p["evidence"])]
        totals = email_updates.merge(path, proposals, checked_at=launched_at)
        message = f"{freshness} Reviewed {count} candidate thread(s); {totals['added']} new, {totals['pending']} pending. Open Email updates to review."
    except email_archive.ArchiveError as exc:
        return {"status": "failed", "exit_code": -1, "body": str(exc)}
    except (OSError, ValueError, subprocess.TimeoutExpired):
        return {"status": "failed", "exit_code": -1, "body": "Gmail review could not be completed. No proposals saved."}
    finally:
        shutil.rmtree(folder, ignore_errors=True)
    with _RUNS_LOCK:
        if run_id in _RUNS:
            _RUNS[run_id]["output_check"] = message
    return {"status": "done", "exit_code": 0, "body": message}


def _execute_run(run_id: str, run_spec: dict) -> None:
    """Run the command to completion in a worker thread; record the result.

    run_spec["kind"] is "shell"/"claude"/"codex"/"opencode" (subprocess via
    run_spec["argv"]) or "openrouter" (HTTP via run_spec["model"]/prompt).
    """
    global _skill_gaps_pending
    out_path = config.RUNS_DIR / f"{run_id}.txt"
    started = time.time()
    batch: _BatchRun | None = run_spec.get("batch")
    # Every subprocess run gets a kill handle so Stop all runs can end it. OpenRouter runs are
    # HTTP calls with no process, so they stay in `not_cancellable` and finish on their own.
    handle = batch
    if handle is None and run_spec["kind"] not in ("error", "openrouter"):
        with _RUNS_LOCK:
            handle = _BatchRun(run_id).register_locked()
    cancelled_body = "Cancelled by Kill batch run." if batch else "Cancelled by Stop all runs."
    servers = ExitStack()
    prep_jid = None
    try:
        config.RUNS_DIR.mkdir(exist_ok=True)
        if run_spec["kind"] == "error":
            result = {
                "status": "failed",
                "exit_code": -1,
                "body": run_spec.get("error", "run spec error"),
            }
        elif run_spec["kind"] == "openrouter":
            result = _run_openrouter(run_spec["model"], run_spec["prompt"])
        else:
            argv, env = run_spec["argv"], _run_env()
            refused = None
            if verify := run_spec.get("verify_agent"):
                server = servers.enter_context(_private_opencode(argv[0], batch) if batch else _private_opencode(argv[0]))
                url, env = server
                refused = _verify_opencode_agent(run_id, verify, server, batch) if batch else _verify_opencode_agent(run_id, verify, server)
                argv = [*argv[:2], "--server", url, *argv[3:]]
                with _RUNS_LOCK:
                    if entry := _RUNS.get(run_id):
                        entry["command"] = shlex.join(argv)
            job = run_spec.get("job_reading")
            wording = run_spec.get("cv_wording")
            if refused:
                result = refused
            elif run_spec.get("email_updates"):
                result = _run_email_check(run_id, argv, env, handle)
            elif staging_error := _stage_job_reading(job) if job else cv_wording.prepare(wording["run_id"]) if wording else None:
                result = {"status": "failed", "exit_code": -1, "body": f"Not started: {staging_error}"}
            else:
                jid = run_spec.get("cv_documents")
                cv_launch = cv_documents.capture(jid) if jid else None
                launched_at = datetime.now().astimezone()
                try:
                    run = handle.run if handle else subprocess.run
                    proc = run(
                        argv,
                        cwd=config.WORKSPACE,
                        env=env,
                        capture_output=True,
                        text=True,
                        timeout=RUN_TIMEOUT,
                        check=False,
                        **({"input": run_spec["stdin"]} if run_spec.get("stdin") else {}),
                    )
                    # Close the cancellation window before publishing any new results.
                    if handle and handle.finish():
                        raise _BatchCancelled
                except BaseException:
                    if job:
                        _discard_staging(job)
                    raise
                body = proc.stdout + (
                    f"\n\n--- stderr ---\n{proc.stderr}" if proc.stderr.strip() else ""
                )
                result = {
                    "status": "done" if proc.returncode == 0 else "failed",
                    "exit_code": proc.returncode,
                    "body": body,
                }
                if prep := run_spec.get("prep_kit"):
                    result = _finish_prep_kit(prep, proc.returncode, proc.stdout)
                if job:
                    result = _finish_job_reading(run_id, job, result, launched_at, datetime.now().astimezone())
                if wording:
                    check = cv_wording.finish(wording["run_id"], wording["token"], result["status"] == "done")
                    run_spec["cv_wording"] = None
                    result = {**result, "body": f"{result['body']}\n\n--- dashboard check ---\n{check}\n"}
                if jid and result["status"] == "done":
                    ok, message = cv_documents.render(jid, cv_launch, run_id)
                    result = {**result, "body": f"{result['body']}\n\n--- dashboard check ---\n{message}\n"}
                    with _RUNS_LOCK:
                        if run_id in _RUNS:
                            _RUNS[run_id]["output_check"] = message
                    if ok:
                        prep_jid = jid
    except _BatchCancelled:
        result = {"status": "cancelled", "exit_code": -signal.SIGKILL, "body": cancelled_body}
    except subprocess.TimeoutExpired:
        result = {
            "status": "failed",
            "exit_code": -1,
            "body": f"Timed out after {RUN_TIMEOUT}s.",
        }
    except FileNotFoundError:
        result = {
            "status": "failed",
            "exit_code": -1,
            "body": f"Command not found: {run_spec['argv'][0]}. Is it on PATH?",
        }
    except OSError as exc:
        result = {"status": "failed", "exit_code": -1, "body": f"Failed to start: {exc}"}
        if run_spec.get("verify_agent"):
            with _RUNS_LOCK:
                definition = _RUNS.get(run_id, {}).get("definition", {})
                if definition.get("check") == "pending":
                    definition.update(check="unverified", detail=str(exc))
    finally:
        servers.close()
    if handle and handle.finish():
        result = {"status": "cancelled", "exit_code": -signal.SIGKILL, "body": cancelled_body}
    if wording := run_spec.get("cv_wording"):
        # Refused, timed out or failed to start: publish the failure and drop the staged facts.
        check = cv_wording.finish(wording["run_id"], wording["token"], False)
        result = {**result, "body": f"{result['body']}\n\n--- dashboard check ---\n{check}\n"}

    cost = result.get("cost")
    output = None
    try:
        out_path.write_text(result["body"], encoding="utf-8")
        output = str(out_path.relative_to(config.WORKSPACE))
    except OSError:
        result = {"status": "failed", "exit_code": -1, "body": "Could not save run output."}
    duration = f"{time.time() - started:.1f}s"

    successor = None
    parent = None
    with _RUNS_LOCK:
        entry = _RUNS.get(run_id)
        if entry is not None:
            entry.update(
                status=result["status"],
                exit_code=result["exit_code"],
                duration=duration,
                finished=datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
                output=output,
                preview=result["body"].strip()[-400:],
            )
            if cost is not None:
                entry["cost"] = cost
            try:
                _log_run(entry)
            except OSError:
                entry.update(status="failed", exit_code=-1, preview="Could not record run completion.")
            if prep_jid and entry["status"] == "done":
                parent = entry.copy()
            if _skill_gaps_pending and entry.get("skill") == _SKILL_GAPS:
                _skill_gaps_pending = False
                try:
                    successor = _reserve_skill_gaps_locked()
                except OSError:
                    entry.update(status="failed", exit_code=-1,
                                 preview="Could not queue fresh Skill Gaps results. Run again.")
    if successor:
        try:
            _launch_skill_gaps(*successor)
        except (OSError, RuntimeError):
            # The failed successor already has its own visible run state.
            pass
    if parent:
        try:
            _queue_prep_kit(prep_jid, parent)
        except Exception:  # best effort: the tailoring run already stands
            pass


@router.get("/api/skills/auto")
def api_auto_pick(skill: str):
    """What "Auto" would run for this card right now, with its one-line reason."""
    cfg = config.SKILL_RUNNERS.get(skill)
    if cfg is None or cfg["kind"] == "shell":
        return JSONResponse({"error": "No model choice for this card"}, status_code=404)
    model, reason = _auto_pick(cfg)
    return JSONResponse({"model": model, "reason": reason}, status_code=200 if model else 429)


@router.get("/api/skills/catalog")
def api_skill_catalog():
    """The buttons the UI should render, with provider-labelled model catalogues."""
    return JSONResponse(_cached_skill_catalog())


@router.post("/api/skills/catalog/refresh")
def api_skill_catalog_refresh():
    """Force a fresh read of the provider catalogues (Refresh models button)."""
    return JSONResponse(_cached_skill_catalog(force=True))


@router.post("/api/skills/run")
def api_skill_run(req: RunRequest, x_requested_with: str = Header(default="")):
    """Start one skill run in the background; return its id immediately."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)

    cfg = config.SKILL_RUNNERS.get(req.skill)
    if cfg is None:
        return JSONResponse({"error": "Unknown skill"}, status_code=400)
    if req.batch and req.skill not in ("job-reader", "cv-tailor"):
        return JSONResponse({"error": "This skill does not support batch runs"}, status_code=400)
    if cfg.get("post_run") == "email-updates" and not (req.email_evidence_consent and req.model):
        return JSONResponse({"error": "Confirm sharing Gmail excerpts with the selected model to run this check."}, status_code=403)
    if req.skill == "forge-review" and not (req.forge_tracker_consent and req.model):
        return JSONResponse({"error": "Confirm sharing the application tracker with the selected Forge model."}, status_code=403)

    # Validate the selected model against its provider, not just its prefix.
    # Allowing a provider on a card does not allow arbitrary or paid model IDs.
    auto_reason = None
    if cfg["kind"] == "shell":
        if req.model is not None or req.effort not in (None, "default"):
            return JSONResponse({"error": "Shell tools do not accept model or effort selections"}, status_code=400)
        provider, model_id = None, None
        valid_efforts = ["default"]
    else:
        if req.model == AUTO_MODEL:
            picked, auto_reason = _auto_pick(cfg)
            if picked is None:
                return JSONResponse({"error": auto_reason}, status_code=429)
            req.model = picked
        selection = req.model if cfg.get("options", True) and req.model is not None else cfg.get("model", DEFAULT_CLAUDE_MODEL)
        if req.model is None and cfg["kind"] == "opencode-agent":
            # Agent cards default to a free OpenCode model, never account usage.
            catalogue, ok, _reason = _load_opencode_models()
            free = next((m["id"] for m in catalogue if not m["id"].startswith("openai/")), None)
            if ok and free:
                selection = req.model = f"opencode:{free}"
        parsed = _parse_model(selection)
        if parsed is None:
            return JSONResponse({"error": "Unknown model"}, status_code=400)
        provider, model_id = parsed
        if provider == "claude":
            models = [{"id": model, "efforts": list(ALLOWED_EFFORT)} for model in ALLOWED_MODELS]
        else:
            loader = {
                "codex": _load_codex_models,
                "opencode": _load_opencode_models,
                "openrouter": _load_openrouter_models,
            }[provider]
            models, available, reason = loader()
            if not available:
                return JSONResponse({"error": reason}, status_code=400)
        selected = next((model for model in models if model["id"] == model_id), None)
        if selected is None:
            return JSONResponse({"error": f"Unknown model for {provider}"}, status_code=400)
        valid_efforts = selected["efforts"]
    effort = req.effort if req.effort is not None else "default"
    if auto_reason and effort == "default" and effort not in valid_efforts:
        effort = valid_efforts[0]  # Auto chose the model, so the browser could not offer its efforts
    if effort not in valid_efforts:
        return JSONResponse({"error": "Unsupported effort for this model"}, status_code=400)

    # Permission parity: refuse provider/card pairings that cannot enforce the
    # card's read-only or command/template boundary.
    allowed, reason = _card_allows_provider(cfg, provider)
    if not allowed:
        return JSONResponse({"error": reason}, status_code=400)

    # OpenRouter requires a configured API key before anything launches.
    if provider == "openrouter" and not os.environ.get(OPENROUTER_API_KEY_ENV):
        return JSONResponse(
            {
                "error": "OpenRouter is not configured: set OPENROUTER_API_KEY. No model call was made."
            },
            status_code=400,
        )

    job_reading_input = None
    if cfg.get("input_label"):
        value = (req.input or "").strip()
        if not value and cfg.get("input_optional"):
            req.input = None
        elif not value:
            return JSONResponse(
                {"error": f"{cfg['input_label']} is required"}, status_code=400
            )
        elif cfg.get("post_run") == "job-reading":
            job_reading_input = _parse_job_reader_input(value)
            if not job_reading_input:
                return JSONResponse(
                    {"error": "Enter a job id and URL, or a job id, blank line, and pasted description (100–50000 characters)."},
                    status_code=400,
                )
            req.input = value
        elif not re.match(cfg["input_pattern"], value):
            return JSONResponse(
                {"error": f"Not a valid {cfg['input_label']}"}, status_code=400
            )
        else:
            req.input = value
            if cfg.get("post_run") == "job-reading":
                jid, sep, url = value.partition(" ")
                if not sep:
                    jid, url = "", jid
                ashby = re.fullmatch(
                    r"https?://jobs\.ashbyhq\.com/([a-z0-9_-]+/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})"
                    r"(?:/application)?/?(?:[?#]\S*)?", url, re.IGNORECASE,
                )
                if ashby:
                    url = f"https://jobs.ashbyhq.com/{ashby[1]}"
                # A bare link is a learning target; Skill Gaps offers "Add as a lead" later.
                req.input = f"{jid or forge_agents.link_job_id(url)} {url}"

    if req.skill == _SKILL_GAPS:
        try:
            run, coalesced = _queue_skill_gaps()
        except (OSError, RuntimeError):
            return JSONResponse({"error": "Could not start the local Skill Gaps job. Run again."}, status_code=503)
        return JSONResponse({"ok": True, "run": run, "coalesced": coalesced})

    # Account-backed models (Claude CLI, Codex, OpenCode openai/*) start only when
    # that subscription has usage left; an unreadable usage check also refuses.
    if (account := ai_usage.account_for(provider, model_id)) and (refused := ai_usage.refusal(account)):
        return JSONResponse({"error": refused, "usage": account}, status_code=429)

    run_id = req.run_id or uuid4().hex
    # The server names private, per-run staging folders; never trust form input here.
    staging_agent = {"job-reading": "job-reader", "cv-wording": "cv-adapter", "email-updates": "gmail-reader"}.get(cfg.get("post_run"))
    staging = f"workspace/agents/{staging_agent}/staging/{run_id}" if staging_agent else ""
    try:
        run_spec, shown = _resolve_run(cfg, req, staging)
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    if job_reading_input and job_reading_input["source_type"] == "pasted":
        shown = "opencode run --standalone --agent job-reader [pasted job description]"

    # Agent cards: hash the definition OpenCode should load before anything runs.
    agent_id = cfg.get("agent") if cfg["kind"] == "opencode-agent" else None
    definition = None
    if agent_id:
        definition = forge_agents.launch_definition(agent_id)
        if definition is None:
            return JSONResponse(
                {"error": f".opencode/agents/{agent_id}.md is missing; run not started"}, status_code=400
            )

    entry = {
        "id": run_id,
        "skill": req.skill,
        "label": cfg["label"],
        "provider": provider,
        "model": model_id,
        "effort": effort,
        "status": "running",
        "started": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "command": shown,
        "output": None,
        "duration": None,
        "preview": None,
        **({"auto_reason": auto_reason} if auto_reason else {}),
    }
    if agent_id and run_spec["kind"] in ("opencode", "claude"):
        on_opencode = run_spec["kind"] == "opencode"
        entry.update(
            agent=agent_id,
            runner="opencode-agent" if on_opencode else "claude-agent",
            cwd=str(config.WORKSPACE),
            log=str(config.RUNS_LOG.relative_to(config.WORKSPACE)),
            finished=None,
            definition={
                **definition,
                "check": "pending" if on_opencode else "claude",
                "detail": "Not yet compared with OpenCode."
                if on_opencode
                else "Claude Code run: same instructions, limited by the card's tool allowlist instead of OpenCode's rules.",
            },
        )
        if on_opencode:
            # The dashboard resolves this path; OpenCode's own resolution is checked
            # in _verify_opencode_agent just before launch.
            run_spec["verify_agent"] = {"agent": agent_id, "expected": definition, "policy": cfg.get("policy")}
        if cfg.get("post_run") == "job-reading":
            # input_pattern already guarantees "<job id> <http(s) URL>".
            jid, url = req.input.split(" ", 1)
            run_spec["job_reading"] = {"job_id": jid, "url": url, "run_id": run_id}
        if cfg.get("post_run") == "cv-wording":
            # input_pattern already guarantees a 32-hex facts token.
            run_spec["cv_wording"] = {"run_id": run_id, "token": req.input}
    if cfg.get("post_run") == "cv-documents":
        # input_pattern already guarantees a job id.
        run_spec["cv_documents"] = req.input
    if cfg.get("post_run") == "email-updates":
        run_spec["email_updates"] = True
    with _RUNS_LOCK:
        # Check and reserve together: double-clicks must not start two processes,
        # and one agent runs one task at a time (its memory has one writer).
        for r in _RUNS.values():
            if r["status"] != "running":
                continue
            if r["skill"] == req.skill:
                return JSONResponse({"error": "Already running"}, status_code=409)
            if agent_id and r.get("agent") == agent_id:
                return JSONResponse(
                    {"error": f"{agent_id} is already running {r['label']}"}, status_code=409
                )
        try:
            _record_run_locked(entry)
        except OSError:
            return JSONResponse(
                {"error": "Cannot write runs.log; run not started"}, status_code=503
            )
        if req.batch and run_spec["kind"] in ("claude", "opencode"):
            run_spec["batch"] = _BatchRun(run_id).register_locked()

    threading.Thread(target=_execute_run, args=(run_id, run_spec), daemon=True).start()
    return JSONResponse({"ok": True, "run": entry})


@router.post("/api/skills/runs/cancel-all")
def api_cancel_all_runs(x_requested_with: str = Header(default="")):
    """Cancel every run with a process handle; report running ones (OpenRouter HTTP calls) that cannot be stopped."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    with _RUNS_LOCK:
        cancelled = list(_BATCH_RUNS)
        for batch in _BATCH_RUNS.values():
            batch.cancel_locked()
        uncancellable = [k for k, r in _RUNS.items() if r["status"] == "running" and k not in _BATCH_RUNS]
    return JSONResponse({"ok": True, "cancelled": cancelled, "not_cancellable": uncancellable})


@router.post("/api/skills/runs/{run_id}/cancel")
def api_cancel_batch_run(run_id: str, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    with _RUNS_LOCK:
        batch = _BATCH_RUNS.get(run_id)
        if batch is None:
            if run_id not in _RUNS:
                return JSONResponse({"error": "Run not found"}, status_code=404)
            return JSONResponse({"error": "Run is not cancellable or is already finishing"}, status_code=409)
        batch.cancel_locked()
    return JSONResponse({"ok": True})


LEDGER_PAGE_SIZE = 25


def runs_ledger(page: int = 1, per_page: int = LEDGER_PAGE_SIZE) -> dict:
    """Every run recorded in runs.log, one row per run id (its newest event), newest first.

    Old plain-text lines and anything that is not a JSON object with an id are skipped.
    """
    try:
        lines = config.RUNS_LOG.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        lines = []
    latest: dict[str, dict] = {}
    for line in lines:
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if isinstance(event, dict) and event.get("id"):
            latest[event["id"]] = event
    keep = ("id", "skill", "label", "provider", "model", "effort", "auto_reason", "status", "started", "finished", "duration", "exit_code", "output", "cost")
    rows = sorted(
        ({k: e.get(k) for k in keep} for e in latest.values()),
        key=lambda r: str(r["started"] or ""), reverse=True,
    )
    pages = max(1, -(-len(rows) // per_page))
    page = min(max(1, page), pages)
    return {"runs": rows[(page - 1) * per_page: page * per_page], "page": page, "pages": pages, "total": len(rows)}


@router.get("/api/skills/runs/ledger")
def api_runs_ledger(page: int = 1):
    return JSONResponse(runs_ledger(page))


@router.get("/runs", response_class=HTMLResponse)
def runs_ledger_page(request: Request, page: int = 1):
    return templates.TemplateResponse(request, "runs_ledger.html", runs_ledger(page))


@router.get("/api/skills/runs")
def api_skill_runs():
    """Current status of every tracked run, newest first."""
    with _RUNS_LOCK:
        runs = sorted(reversed(_RUNS.values()), key=lambda r: r["started"], reverse=True)
    return JSONResponse({"runs": runs})


@router.get("/api/ai/usage")
def api_ai_usage(refresh: bool = False):
    """Claude and ChatGPT subscription usage (header meter, run gate, job-autofill helper)."""
    return JSONResponse(ai_usage.usage(force=refresh))
