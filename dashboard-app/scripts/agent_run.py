#!/usr/bin/env python3
"""Start one agent run through the running dashboard's own runner.

Posts to the dashboard's POST /api/skills/run, so the run gets the same
catalogue, free-model gate, definition check, job-reader staging and publish
step, memory event and Run-tab record as a button press. Nothing executes in
this process, and the dashboard must be running on 127.0.0.1:8000.

  scout                        Scout scan
  job-reader COMPANY ROLE URL  read one posting (company and role as the tracker has them)
  job-reader --id JOB_ID URL   same, for a row whose stored or derived id you already have
  cv-adapter base              build the base CV
  cv-adapter tailor JOB_ID     tailor the CV to one job (job id required)

Job ids are derived from company and role the way the dashboard derives them
(core/agents.job_id, or the row's stored job_id). An id the tracker does not
know is refused before any run starts.
  forge                        refused: Forge has no dashboard runner

Add --wait to block until the run finishes and exit 1 if it failed.
Only free models (id ending -free or :free) are ever sent: the dashboard's
OpenCode catalogue may also list openai/* models billed to the ChatGPT
account, and this script never selects them. --model picks another free one.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.request

import sys as _sys
from pathlib import Path as _Path

_sys.path.insert(0, str(_Path(__file__).resolve().parents[1]))

DASHBOARD = "http://127.0.0.1:8000"
RUNS_LOG = _Path(__file__).resolve().parents[2] / "runs.log"
CSRF = {"X-Requested-With": "XMLHttpRequest"}
POLL_SECONDS = 10

# Command -> (Run-tab card id, card input). Cards and their gates live in
# dashboard-app/core/config.py SKILL_RUNNERS; the server re-validates everything.
FORGE_REFUSAL = "Forge is the coordinator and has no dashboard runner. Nothing ran."


def _call(method: str, path: str, body: dict | None = None):
    data = json.dumps(body).encode() if body is not None else None
    headers = {**CSRF, "Content-Type": "application/json"} if body is not None else dict(CSRF)
    req = urllib.request.Request(DASHBOARD + path, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as resp:
            return json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as exc:
        try:
            detail = json.loads(exc.read() or b"{}").get("error", exc.reason)
        except (ValueError, AttributeError):
            detail = exc.reason
        raise SystemExit(f"Refused by dashboard ({exc.code}): {detail}. Nothing ran.")
    except (urllib.error.URLError, OSError) as exc:
        raise SystemExit(f"Dashboard not reachable at {DASHBOARD} ({exc}). Nothing ran.")


def _is_free(model_id: str) -> bool:
    return model_id.endswith("-free") or model_id.endswith(":free")


def _free_opencode_model(wanted: str | None) -> str:
    """A free model from the dashboard's OpenCode catalogue: `wanted`, else the first."""
    catalog = _call("GET", "/api/skills/catalog")
    if not catalog.get("provider_available", {}).get("opencode"):
        reason = catalog.get("provider_unavailable_reason", {}).get("opencode")
        raise SystemExit(f"OpenCode unavailable on the dashboard: {reason}. Nothing ran.")
    free = [m["id"] for m in catalog["provider_models"]["opencode"] if _is_free(m["id"])]
    if wanted is not None and wanted not in free:
        raise SystemExit(f"{wanted} is not a free model in the dashboard catalogue. Nothing ran.")
    if not free:
        raise SystemExit("The dashboard lists no free OpenCode model. Nothing ran.")
    return f"opencode:{wanted or free[0]}"


def _resolve_job_id(company: str | None, role: str | None, job_id: str | None) -> str:
    """The tracker's id for one application; refused when the tracker does not know it."""
    from core import agents
    from core.store import load_yaml
    from core import config

    data = load_yaml(config.JOBS_FILE) if config.JOBS_FILE.exists() else {}
    rows = [e for e in (data or {}).get("active_applications") or [] if isinstance(e, dict)]
    ids = {agents.row_job_id(e) for e in rows}
    if job_id:
        jid = job_id.strip()
    elif company and role:
        match = next(
            (e for e in rows if str(e.get("company") or "").casefold() == company.casefold()
             and str(e.get("role") or "").casefold() == role.casefold()), None)
        jid = agents.row_job_id(match) if match else agents.job_id(company, role)
    else:
        raise SystemExit("Give COMPANY and ROLE, or --id JOB_ID. Nothing ran.")
    if jid in ids:
        return jid
    if jid.startswith("link-") and agents.load_job_reading(jid):
        return jid  # a posting read from a pasted link, not yet a tracker row
    raise SystemExit(f"{jid} is not a job id in {config.JOBS_FILE.name}. Nothing ran.")


def _final_from_log(run_id: str) -> dict | None:
    """Last finished event for one run from runs.log, for when a restart dropped it from memory."""
    try:
        lines = RUNS_LOG.read_text(encoding="utf-8", errors="replace").splitlines()
    except OSError:
        return None
    last = None
    for line in lines:
        try:
            event = json.loads(line)
        except ValueError:
            continue
        if isinstance(event, dict) and event.get("id") == run_id and event.get("status") not in (None, "running"):
            last = event
    return last


def _build(args: argparse.Namespace) -> tuple[str, str | None]:
    if args.agent == "forge":
        raise SystemExit(FORGE_REFUSAL)
    if args.agent == "scout":
        return "scout-scan", None
    if args.agent == "job-reader":
        jid = _resolve_job_id(args.company, args.role, args.id)
        return "job-reader", f"{jid} {args.url}"
    if args.step == "base":
        return "cv-base", None
    return "cv-tailor", _resolve_job_id(None, None, args.job_id)


def _wait(run_id: str) -> int:
    while True:
        time.sleep(POLL_SECONDS)
        runs = _call("GET", "/api/skills/runs").get("runs", [])
        run = next((r for r in runs if r["id"] == run_id), None)
        if run is None:
            logged = _final_from_log(run_id)  # a dashboard restart drops memory, not runs.log
            if logged is None:
                raise SystemExit(f"Run {run_id} is no longer tracked by the dashboard.")
            print(json.dumps(logged, indent=2))
            return 0 if logged["status"] == "done" else 1
        if run["status"] != "running":
            print(json.dumps(run, indent=2))
            return 0 if run["status"] == "done" else 1


def main(argv: list[str] | None = None) -> int:
    # --wait/--model are accepted after the agent arguments, where callers put them.
    common = argparse.ArgumentParser(add_help=False)
    common.add_argument("--wait", action="store_true", help="wait for the run to finish")
    common.add_argument("--model", help="free OpenCode model id, e.g. opencode-go/hy4-flash-free")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = parser.add_subparsers(dest="agent", required=True)
    sub.add_parser("scout", parents=[common])
    jr = sub.add_parser("job-reader", parents=[common])
    jr.add_argument("company", nargs="?", help="company as the tracker spells it")
    jr.add_argument("role", nargs="?", help="role as the tracker spells it")
    jr.add_argument("url", nargs="?", help="one posting URL")
    jr.add_argument("--id", help="an existing tracker or link- job id, instead of company and role")
    cv = sub.add_parser("cv-adapter")
    steps = cv.add_subparsers(dest="step", required=True)
    steps.add_parser("base", parents=[common])
    tailor = steps.add_parser("tailor", parents=[common])
    tailor.add_argument("job_id", help="tracker or link- job id whose Job Reader output exists")
    sub.add_parser("forge", parents=[common])
    args = parser.parse_args(argv)

    if args.agent == "job-reader" and args.id:
        # `--id JOB_ID URL` leaves the URL in the first positional slot.
        if args.role or args.url:
            raise SystemExit("Use either COMPANY ROLE URL or --id JOB_ID URL. Nothing ran.")
        args.url, args.company = args.company, None
    if args.agent == "job-reader" and not args.url:
        raise SystemExit("job-reader needs COMPANY ROLE URL, or --id JOB_ID URL. Nothing ran.")
    card, card_input = _build(args)
    body: dict = {"skill": card, "model": _free_opencode_model(args.model)}
    if card_input is not None:
        body["input"] = card_input
    started = _call("POST", "/api/skills/run", body)["run"]
    print(json.dumps({k: started[k] for k in ("id", "label", "status", "model", "output")}, indent=2))
    if not args.wait:
        return 0
    return _wait(started["id"])


if __name__ == "__main__":
    sys.exit(main())
