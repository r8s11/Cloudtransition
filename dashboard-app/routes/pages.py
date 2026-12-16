"""Dashboard pages: the tabbed shell, Skill registry, Mission Control proxy and assistant state."""

import http.client
import ipaddress
import json
import math
import re
import urllib.error
import urllib.request
from datetime import date, datetime
from typing import Literal

from fastapi import APIRouter, Header, Query, Request
from fastapi.responses import HTMLResponse, JSONResponse, Response
from pydantic import BaseModel

from core import agents as forge_agents
from core import arms_report
from core import connections
from core import config
from core import now as now_engine
from core import outreach
from core import prep_kit
from core import skill_inventory
from core import skill_rows_jev
from core import skill_confirmed
from core import skills as skill_reg
from core import skill_gaps
from core.agents import build_agents_view
from core.interview_view import attach_agents, build_interview_view, it_only, next_interview_action
from core.store import load_yaml
from core.tasks import parse_all_realms, parse_tasks_from_file
from core.today import (
    build_today_view,
    command_centre,
    current_week_of_year,
    live_projects,
    parse_routine_folds,
)
from core import views
from routes import calendar
from routes import base_cv as base_cv_routes
from routes import runs as run_routes
from routes.common import templates

router = APIRouter()


# ── Build Context ─────────────────────────────────────────────
def _interview_leads_context(rows: list[dict], scan: dict | None) -> dict:
    tracked = {(r["company"].casefold(), r["role"].casefold()) for r in rows}
    gig = forge_agents.load_latest_scan("gig-scan")
    today = date.today().isoformat()
    # Tracker rows that today's Scout or gig scan pulled: the list tags them and "Today's scan" filters to them.
    marks = forge_agents.scan_marks(scan, today) | forge_agents.scan_marks(gig["scan"], today)
    for row in rows:
        row["pulled"] = marks.get((row["company"].strip().casefold(), row["role"].strip().casefold()))
        # Stable sort key for the list: first found today leads its pipeline group, otherwise tracker order.
        row["pulled_rank"] = 0 if row["pulled"] and row["pulled"]["new"] else 1
    return {
        "agent_scan": scan,
        "scan_is_today": bool(scan and scan.get("date") == today),
        "gig_scan_is_today": bool(gig["scan"] and gig["scan"].get("date") == today),
        "interview_scout_leads": forge_agents.scout_leads(scan, tracked),
        "interview_gig_leads": forge_agents.scout_leads(gig["scan"], tracked, gig=True),
        "gig_scan": gig["scan"],
        "gig_scan_files": gig["files"],
        "gig_scan_error": gig["error"],
    }


def _approvals() -> dict:
    """Today's Approvals inbox: pending Gmail Reader proposals (the only queued approvals yet)."""
    from core import email_updates as eu

    try:
        return {"pending": eu.load_state(eu.state_path())["pending"], "error": None}
    except eu.EmailUpdatesError as exc:
        return {"pending": [], "error": str(exc)}


def build_context(*, skill_job: str | None = None) -> dict:
    """Read the workspace and compose the dashboard shell's eager data."""
    skills_data = skill_gaps.load_skill_inventory()
    goals_data = load_yaml(config.GOALS_FILE)
    jobs_data = load_yaml(config.JOBS_FILE)
    network_data = load_yaml(config.NETWORK_FILE)
    realm_tasks = parse_all_realms()
    today = date.today()
    current_week = current_week_of_year(today)

    interview_view = build_interview_view(jobs_data, today)
    for interview_row in interview_view["interview_rows"]:
        attach_agents(interview_row)
    agents_view = build_agents_view()

    # Night gigs are their own track (Interviews splits them); Today's IT flow and counts never see them.
    it_jobs = it_only(jobs_data)
    it_rows = [r for r in interview_view["interview_rows"] if r["track"] == "it"]

    # Today: routine folds, Next up and live projects
    fold_steps = parse_routine_folds(today)
    today_view = build_today_view(realm_tasks, fold_steps, today)
    live = live_projects(realm_tasks, today)

    return {
        "today": today.isoformat(),
        "fold_steps": fold_steps,
        **today_view,
        **command_centre(
            realm_tasks,
            today_view,
            len(live),
            next_interview_action(interview_view["interview_rows"], today),
            interview_view["interview_counts"],
        ),
        # Today's "Now" card: one directive from the clock, routine.md and the tracker.
        "now_plan": now_engine.build_now(
            datetime.now(),
            it_jobs,
            it_rows,
            today_view["routine"],
            [t for t in realm_tasks["active"] if t["realm"] == "tasks"],
        ),
        "practice": prep_kit.practice_card(it_rows),
        **views.build_education_view(load_yaml(config.EDU_FILE)),
        **views.build_course_view(config.COURSE_LESSONS),
        **views.build_progress_view(current_week),
        "realm_tasks": realm_tasks,
        "realms": config.REALMS,
        **views.build_skills_view(skills_data or {}),
        "base_cv": base_cv_routes.load_view(),
        "skill_gaps": skill_gaps.select_gaps_role(
            skill_gaps.load_current(inventory=skills_data, jobs=jobs_data), skill_job,
        ) if skill_job is not None else None,
        "skill_categories": skill_inventory.categories(),
        "skill_gap_last": run_routes._last_finished_run("skill-gaps"),
        **views.build_career_view(jobs_data, goals_data, network_data),
        **outreach.build_outreach_view(it_jobs, today_view["routine"], today),
        **interview_view,
        **views.build_projects_view(),
        "live_projects": live,
        **views.build_books_view(load_yaml(config.BOOKS_FILE)),
        **agents_view,
        "job_pipeline_runners": config.JOB_PIPELINE_RUNNERS,
        "agent_card_runs": {
            agent: {"skill": skill, "last": run_routes._last_finished_run(skill)}
            for agent, skill in config.AGENT_CARD_RUNNERS.items()
        },
        **_interview_leads_context(interview_view["interview_rows"], agents_view["agent_scan"]),
        "last_scout_run": run_routes._last_finished_run("scout-scan"),
        "last_gig_run": run_routes._last_finished_run("gig-scan"),
        "arms": arms_report.load(),
        "approvals": _approvals(),
    }


# ── Routes ────────────────────────────────────────────────────
@router.get("/", response_class=HTMLResponse)
def dashboard(request: Request, skill_job: str | None = None):
    # The Run tab reads this catalogue; build it while the page renders.
    run_routes._warm_skill_catalog()
    ctx = build_context(skill_job=skill_job)
    # Tailscale serve arrives with the tailnet Host; Mission links are Mac-only.
    ctx["is_local"] = request.url.hostname in {"127.0.0.1", "localhost"}
    return templates.TemplateResponse(request, "index.html", ctx)


@router.get("/api/arms/report")
def arms_report_details():
    return JSONResponse(arms_report.load(), headers={"Cache-Control": "no-store"})


@router.get("/skills/gaps", response_class=HTMLResponse)
def skill_gaps_fragment(request: Request, skill_job: str | None = None):
    gaps = skill_gaps.select_gaps_role(skill_gaps.load_current(), skill_job)
    return templates.TemplateResponse(
        request,
        "_skill_gaps.html",
        {"skill_gaps": gaps, "skill_categories": skill_inventory.categories(), "base_cv": base_cv_routes.load_view(),
         "inventory_rev": skill_inventory.file_rev()},
        headers={"Cache-Control": "no-store"},
    )


class SkillAddRequest(BaseModel):
    name: str
    category: str
    proficiency: str


@router.post("/api/skills/inventory")
def add_skill(req: SkillAddRequest, x_requested_with: str = Header(default="")):
    """Record a demanded skill in the inventory at the level the operator picked."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    try:
        return JSONResponse(skill_inventory.add_skill(req.name, req.category, req.proficiency))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    except OSError:
        return JSONResponse({"error": "Could not write the skills inventory."}, status_code=500)


class RowSuggestRequest(BaseModel):
    skills: list[dict]


@router.post("/api/skills/cv-rows")
def suggest_cv_rows(req: RowSuggestRequest, x_requested_with: str = Header(default="")):
    """Ask Jev (paid) which master.md Skills row each listed skill fits. Suggests only; writes nothing."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    skills = []
    for item in req.skills[: skill_rows_jev.MAX_SKILLS + 1]:
        name = item.get("name") if isinstance(item, dict) else None
        category = item.get("category") if isinstance(item, dict) else ""
        if not isinstance(name, str) or not name.strip() or len(name) > 80 or not isinstance(category, (str, type(None))):
            return JSONResponse({"error": "Each skill needs a name of 1-80 characters."}, status_code=400)
        skills.append({"name": name.strip(), "category": (category or "").strip()[:120]})
    if len(skills) > skill_rows_jev.MAX_SKILLS:
        return JSONResponse({"error": f"Ask about at most {skill_rows_jev.MAX_SKILLS} skills at once."}, status_code=400)
    view = base_cv_routes.load_view()
    if view is None or "skills" in {e["section"] for e in view["doc"]["errors"]}:
        return JSONResponse({"error": "master.md's Skills section cannot be read here; fix it first."}, status_code=409)
    rows = [{"category": r["category"], "items": [*r["items"], *r["building"]]} for r in view["doc"]["skills"]]
    try:
        return JSONResponse({"suggestions": skill_rows_jev.suggest(skills, rows)})
    except skill_rows_jev.RowSuggestError as exc:
        return JSONResponse({"error": str(exc)}, status_code=502)


class ConfirmRequest(BaseModel):
    skill: str
    confirmed: bool = True


@router.post("/api/skills/confirm")
def confirm_skill(req: ConfirmRequest, x_requested_with: str = Header(default="")):
    """Mark a skill "I have this" (or undo). A priority mark only; edits no CV or inventory."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    try:
        return JSONResponse(skill_confirmed.set_confirmed(req.skill, req.confirmed))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    except OSError:
        return JSONResponse({"error": "Could not write the confirmed-skills file."}, status_code=500)


class LearningRequest(BaseModel):
    skills: list[str]


@router.post("/api/skills/learning")
def add_learning_plan(req: LearningRequest, x_requested_with: str = Header(default="")):
    """Add selected in-demand skills to skills_to_develop (the learning/review plan)."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if not req.skills or len(req.skills) > 30:
        return JSONResponse({"error": "Pick between 1 and 30 skills."}, status_code=400)
    analysis = skill_gaps.load_current()
    context = {
        " ".join(row["skill"].casefold().split()): {"required": row["required"], "preferred": row["preferred"]}
        for row in analysis["ranking"] + analysis["on_hand"]
    }
    try:
        return JSONResponse(skill_inventory.add_learning(req.skills, context))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    except OSError:
        return JSONResponse({"error": "Could not write the learning plan."}, status_code=500)


class LearningRemoveRequest(BaseModel):
    skill: str
    rev: str = ""


@router.post("/api/skills/learning/remove")
def remove_learning_plan(req: LearningRemoveRequest, x_requested_with: str = Header(default="")):
    """Close a learned skill: drop exactly one skills_to_develop entry; the CV is untouched."""
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    try:
        return JSONResponse(skill_inventory.remove_learning(req.skill, req.rev))
    except ValueError as exc:
        return JSONResponse({"error": str(exc)}, status_code=409)
    except OSError:
        return JSONResponse({"error": "Could not write the learning plan."}, status_code=500)


@router.get("/tab/{name}", response_class=HTMLResponse)
def tab_fragment(request: Request, name: Literal["today", "career"]):
    """Today or Career re-rendered from the files, so static/refresh.js can swap the parts an
    edit in another tab changed (`tracker:changed`) without reloading the page."""
    return templates.TemplateResponse(
        request, f"pages/{name}.html", build_context(), headers={"Cache-Control": "no-store"}
    )


@router.get("/interviews/updates", response_class=HTMLResponse)
def interview_updates(request: Request, part: Literal["pipeline", "leads"]):
    """Render only the agent results that can change independently of the editor."""
    rows = build_interview_view(load_yaml(config.JOBS_FILE))["interview_rows"]
    if part == "pipeline":
        ctx = {"interview_rows": [attach_agents(row) for row in rows if row["track"] == "it"]}
    else:
        ctx = _interview_leads_context(rows, forge_agents.load_latest_scan()["scan"])
    return templates.TemplateResponse(
        request, "pages/interviews.html", {**ctx, "interview_fragment": part},
        headers={"Cache-Control": "no-store"},
    )


@router.get("/agents/skills", response_class=HTMLResponse)
def skill_registry(request: Request):
    """Read-only Skill Registry: what OpenCode registers, and what each agent may load.

    Access comes from OpenCode's own resolved rules (`opencode debug agents`),
    so this page takes a few seconds; it never changes a skill or an agent.
    """
    registry = skill_reg.discover_skills()
    agent_ids = [a["slug"] for a in forge_agents.discover_agents()["agents"] if a["discovered"]]
    resolved = run_routes._opencode_resolved_agents()
    matrix = skill_reg.agent_matrix(resolved, registry["skills"], agent_ids)
    for row in matrix:
        row["approved"] = skill_reg.approved_skills(row, registry["skills"])
    loaders = {
        s["id"]: [r["agent"] for r in matrix if r.get("evaluated") and r["access"].get(s["id"]) == "loadable"]
        for s in registry["skills"]
    }
    return templates.TemplateResponse(
        request,
        "skills_registry.html",
        {"registry": registry, "matrix": matrix, "loaders": loaders, "opencode_ok": resolved is not None},
    )


@router.get("/connections", response_class=HTMLResponse)
def connections_page(request: Request):
    """Which keys and logins this server process sees: set or missing, last 4 only."""
    return templates.TemplateResponse(
        request, "connections.html", {"rows": connections.status()}, headers={"Cache-Control": "no-store"}
    )


@router.post("/api/connections/{service}/test")
def test_connection(service: str, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if service not in connections.SERVICES:
        return JSONResponse({"error": "Unknown service"}, status_code=404)
    return JSONResponse(connections.test(service), headers={"Cache-Control": "no-store"})


@router.get("/mission-control")
@router.get("/mission-control/{path:path}", response_class=HTMLResponse)
def mission_control(request: Request, path: str = ""):
    return proxy_mission_control(path, request.url.query)


@router.post("/mission-control/{path:path}")
async def mission_control_post(path: str, request: Request):
    """Forward only Pause mission and Stop all runs; other writes answer 405."""
    if not config.MISSION_CONTROL_WRITE_ALLOWLIST.match(path):
        return JSONResponse(
            {"error": "Only pause and stop-runs are writable through the dashboard"},
            status_code=405,
        )
    body = await request.body()
    upstream = config.MISSION_CONTROL_UPSTREAM + "/" + path.lstrip("/")
    req = urllib.request.Request(
        upstream,
        data=body,
        method="POST",
        headers={"Content-Type": "application/json"},
    )
    try:
        with urllib.request.urlopen(req, timeout=config.MISSION_CONTROL_TIMEOUT) as resp:
            return Response(
                content=resp.read(),
                media_type=resp.headers.get("Content-Type", "application/json"),
                status_code=resp.status,
            )
    except urllib.error.HTTPError as exc:
        return Response(
            content=exc.read(),
            media_type=exc.headers.get("Content-Type", "application/json"),
            status_code=exc.code,
        )
    except (urllib.error.URLError, OSError):
        return JSONResponse({"error": "Mission Control is offline"}, status_code=502)


# Read-only live state for the bot/ personal assistant (Brain). One aggregating
# GET so any agent can answer from current data without scraping HTML.
ASSISTANT_SECTIONS = ("tasks", "interviews", "runs", "missions", "calendar")
_RUN_LOG_SAFE = ("timestamp", "id", "skill", "status", "model", "provider", "duration", "exit_code")
_ASSISTANT_HEADERS = {"Cache-Control": "no-store"}
_ASSISTANT_HOST = re.compile(r"(127\.0\.0\.1|localhost|\[::1\])(:\d{1,5})?", re.IGNORECASE)
_ASSISTANT_ROWS_MAX = 100
_ASSISTANT_TEXT_MAX = 160
_ASSISTANT_UPSTREAM_MAX = 1 << 20
_ASSISTANT_LINK_OR_EMAIL = re.compile(r"https?://\S+|\S+@\S+", re.IGNORECASE)


def _assistant_local_only(request: Request) -> bool:
    """True only for a direct loopback call: loopback socket peer, exact loopback Host,
    no proxy/tailnet forwarding headers and no browser cross-site markers.

    `tailscale serve` reaches this app from 127.0.0.1 too, but adds forwarding
    headers and the tailnet Host, so the headers and Host checks are what refuse it.
    """
    try:
        peer = ipaddress.ip_address(request.client.host if request.client else "")
        peer = getattr(peer, "ipv4_mapped", None) or peer
    except ValueError:
        return False
    hosts = request.headers.getlist("host")
    if not peer.is_loopback or len(hosts) != 1 or not _ASSISTANT_HOST.fullmatch(hosts[0]):
        return False
    for name in request.headers.keys():
        if name in ("forwarded", "via", "x-real-ip") or name.startswith(("x-forwarded-", "tailscale-")):
            return False
    # Browsers attach Origin to cross-origin reads and Sec-Fetch-Site to every fetch.
    return not request.headers.get("origin") and request.headers.get("sec-fetch-site", "none") in (
        "none",
        "same-origin",
    )


def _assistant_text(value, limit: int = _ASSISTANT_TEXT_MAX) -> str:
    """Free text for the assistant: one line, no links or e-mail addresses, length-capped."""
    text = _ASSISTANT_LINK_OR_EMAIL.sub("[redacted]", " ".join(str(value or "").split()))
    return "".join(ch for ch in text if ch.isprintable())[:limit]


def _assistant_scalar(value):
    """Keep a number or short string as-is; anything structured becomes None."""
    if isinstance(value, str):
        return _assistant_text(value, 80)
    if isinstance(value, float) and not math.isfinite(value):
        return None
    return value if isinstance(value, (int, float, bool)) else None


@router.get("/api/assistant/state")
def assistant_state(request: Request, include: str = Query(default="tasks,interviews,runs,missions")):
    if not _assistant_local_only(request):
        return JSONResponse(
            {"error": "Loopback requests only"}, status_code=403, headers=_ASSISTANT_HEADERS
        )
    wanted = [part.strip() for part in include.split(",") if part.strip()]
    unknown = [part for part in wanted if part not in ASSISTANT_SECTIONS]
    if unknown or not wanted:
        return JSONResponse(
            {"error": f"unknown section: {', '.join(unknown) or include}"},
            status_code=400,
            headers=_ASSISTANT_HEADERS,
        )
    out: dict = {"generated_at": datetime.now().astimezone().isoformat()}
    if "tasks" in wanted:
        realms = []
        for realm in config.REALMS:
            items = parse_tasks_from_file(config.WORKSPACE / realm["file"], realm["id"])
            done = sum(1 for item in items if item["done"])
            realms.append(
                {
                    "id": realm["id"],
                    "name": realm["name"],
                    "file": realm["file"],
                    "open": len(items) - done,
                    "done": done,
                }
            )
        out["tasks"] = {"source": "workspace realm files", "realms": realms}
    if "interviews" in wanted:
        view = build_interview_view(load_yaml(config.JOBS_FILE), date.today())
        rows = view["interview_rows"]
        out["interviews"] = {
            "source": "interviews/job-applications.yml",
            "counts": view["interview_counts"],
            "truncated": len(rows) > _ASSISTANT_ROWS_MAX,
            # No contact emails, no posting URLs, no notes: the assistant needs state, not PII.
            # The next step is free text from the tracker, so it is scrubbed of links and addresses.
            "rows": [
                {
                    "company": _assistant_text(row["company"]),
                    "role": _assistant_text(row["role"]),
                    "status": row["status"],
                    "status_label": row["status_label"],
                    "next_step": {
                        "task": _assistant_text(row["next_step"]["task"]),
                        "date": row["next_step"]["date"],
                    }
                    if row["next_step"]
                    else None,
                    "overdue": row["overdue"],
                }
                for row in rows[:_ASSISTANT_ROWS_MAX]
            ],
        }
    if "runs" in wanted:
        with run_routes._RUNS_LOCK:
            live = sorted(run_routes._RUNS.values(), key=lambda run: run["started"], reverse=True)
        recent = []
        try:
            for line in config.RUNS_LOG.read_text().splitlines()[-20:]:
                try:
                    entry = json.loads(line)
                except ValueError:
                    continue
                if isinstance(entry, dict):
                    recent.append({key: _assistant_scalar(entry.get(key)) for key in _RUN_LOG_SAFE})
        except (OSError, UnicodeError):
            pass
        out["runs"] = {
            "source": "run engine + runs.log",
            "live": [
                {key: _assistant_scalar(run.get(key)) for key in ("id", "skill", "status", "started", "model", "provider")}
                for run in live[:_ASSISTANT_ROWS_MAX]
            ],
            "recent": recent,
        }
    if "missions" in wanted:
        try:
            with urllib.request.urlopen(
                f"{config.MISSION_CONTROL_UPSTREAM}/api/missions",
                timeout=config.MISSION_CONTROL_STATUS_TIMEOUT,
            ) as resp:
                raw = resp.read(_ASSISTANT_UPSTREAM_MAX + 1)
            if len(raw) > _ASSISTANT_UPSTREAM_MAX:
                raise ValueError("response too large")
            data = json.loads(raw)
            if not isinstance(data, list):
                raise ValueError("unexpected response")
            out["missions"] = {
                "source": config.MISSION_CONTROL_UPSTREAM,
                "rows": [
                    {
                        "id": _assistant_scalar(mission.get("id")),
                        "title": _assistant_text(mission.get("title")),
                        "status": _assistant_scalar(mission.get("status")),
                        "priority": _assistant_scalar(mission.get("priority")),
                    }
                    for mission in data[:_ASSISTANT_ROWS_MAX]
                    if isinstance(mission, dict)
                ],
            }
        except (OSError, ValueError, http.client.HTTPException) as exc:
            out["missions"] = {"unavailable": f"Mission Control not reachable: {type(exc).__name__}"}
    if "calendar" in wanted:
        try:
            agenda = calendar.calendar_service.snapshot()["agenda"]
            items = agenda["items"]
            out["calendar"] = {
                "source": "cached calendar agenda",
                "state": _assistant_scalar(agenda["state"]),
                "updated": _assistant_scalar(agenda["updated"]),
                "truncated": bool(agenda.get("truncated")) or len(items) > _ASSISTANT_ROWS_MAX,
                "agenda": [
                    {key: _assistant_scalar(item.get(key)) for key in ("kind", "title", "date", "start", "end", "all_day", "stale")}
                    for item in items[:_ASSISTANT_ROWS_MAX]
                ],
            }
        except (OSError, ValueError, TypeError, KeyError, RuntimeError) as exc:
            out["calendar"] = {"unavailable": type(exc).__name__}
    return JSONResponse(out, headers=_ASSISTANT_HEADERS)


# ── Connected systems: Mission Control ─────────────────────────
OFFLINE_CARD = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>Mission Control offline</title>
<style>
  body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;
       background:#131722;color:#e6e9ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,sans-serif;}
  .card{max-width:420px;text-align:center;padding:2rem;border:1px solid #232838;border-radius:14px;}
  h1{font-size:1.15rem;margin:0 0 .5rem;color:#7c9eff;}
  p{color:#8b93a7;font-size:.9rem;line-height:1.5;margin:.4rem 0;}
  code{background:#1b2130;border:1px solid #232838;padding:.15em .45em;border-radius:6px;font-size:.85em;}
</style></head>
<body><div class="card">
  <h1>&#x1F6AB; Mission Control offline</h1>
  <p>The agentic-os API on 127.0.0.1:8790 is not answering. Restart it:</p>
  <p><code>launchctl kickstart -k gui/$(id -u)/com.cloudtransition.mission-control</code></p>
  <p>First install: see <code>agentic-os/launchd/</code>. Then reload this tab.</p>
</div></body></html>"""


# Injected first in the proxied page's <head>: every same-origin fetch carries the
# header app.py's browser_safety requires on POST. The page's own code is unchanged.
CSRF_FETCH_SHIM = (
    "<script>(()=>{const f=window.fetch;window.fetch=(input,init={})=>{"
    "const url=new URL(input instanceof Request?input.url:String(input),location.href);"
    "if(url.origin!==location.origin)return f(input,init);"
    "const h=new Headers(init.headers||(input instanceof Request?input.headers:undefined));"
    "h.set('X-Requested-With','XMLHttpRequest');return f(input,{...init,headers:h});};})();</script>"
)


def proxy_mission_control(path: str = "", query: str = ""):
    """Reverse proxy to the agentic-os Mission Control server (:8790).

    HTML responses are rewritten so every root-absolute /api/ URL (double-quoted,
    single-quoted or template literal) lands back through this proxy. Other responses,
    including upstream 4xx/5xx, pass through with their own status and body; only a
    connection failure shows the offline card.
    """
    upstream = config.MISSION_CONTROL_UPSTREAM + "/" + path.lstrip("/") + (f"?{query}" if query else "")
    try:
        with urllib.request.urlopen(upstream, timeout=config.MISSION_CONTROL_TIMEOUT) as resp:
            status = getattr(resp, "status", 200)
            ctype = resp.headers.get("Content-Type", "")
            body = resp.read()
    except urllib.error.HTTPError as exc:  # the server answered: relay its error as-is
        return Response(content=exc.read(), media_type=exc.headers.get("Content-Type", ""), status_code=exc.code)
    except (urllib.error.URLError, OSError):
        return HTMLResponse(OFFLINE_CARD, status_code=502)

    if "text/html" not in ctype:
        return Response(content=body, media_type=ctype, status_code=status)

    html = body.decode(errors="replace")
    for quote in ('"', "'", "`"):
        html = html.replace(f"{quote}/api/", f"{quote}/mission-control/api/")
    head = re.search(r"<head[^>]*>", html, re.IGNORECASE)
    at = head.end() if head else 0
    html = html[:at] + CSRF_FETCH_SHIM + html[at:]
    return HTMLResponse(html, status_code=status)
