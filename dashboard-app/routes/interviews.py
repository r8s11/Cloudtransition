"""Interviews and Career APIs: tracker edits, Interview mode, prep sheet, work-search log."""

import json
import re
from datetime import date, timedelta
from pathlib import Path

import yaml
from fastapi import APIRouter, Header, Query, Request
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response
from pydantic import BaseModel

from core import agents, config, cv_documents, prep_kit, skill_gaps
from core import interview_editor as ie
from core import now as now_engine
from core import work_search as ws
from core.interview_view import attach_agents, build_interview_view
from core.store import _FILE_WRITE_LOCK, _atomic_write, load_yaml
from routes.common import templates

router = APIRouter()


class WorkSearchRequest(BaseModel):
    id: str
    date: str
    activity_type: str
    description: str
    position: str = ""
    employer: str
    address: str = ""
    result: str = ""


@router.get("/api/career/work-search")
def work_search_report(start: date | None = None, around: date | None = None):
    """One week: from `start` (a claim week can start any day), else the Monday–Sunday
    week containing `around` (or today). The browser never guesses a week start."""
    from datetime import timedelta

    if start is None:
        day = around or date.today()
        start = day - timedelta(days=day.weekday())
    try:
        return ws.report(load_yaml(config.JOBS_FILE), start)
    except (ValueError, yaml.YAMLError, OverflowError) as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)


@router.get("/api/career/work-search.csv")
def work_search_csv(start: date):
    try:
        body = ws.csv_text(ws.report(load_yaml(config.JOBS_FILE), start))
    except (ValueError, yaml.YAMLError, OverflowError) as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    name = f"work-search-activities-{start.isoformat()}.csv"
    return Response(body, media_type="text/csv; charset=utf-8",
                    headers={"Content-Disposition": f'attachment; filename="{name}"'})


@router.post("/api/career/work-search")
def work_search_save(req: WorkSearchRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if not config.JOBS_FILE.is_file():
        return JSONResponse({"error": "Application tracker not found"}, status_code=404)
    try:
        with _FILE_WRITE_LOCK:
            text = config.JOBS_FILE.read_text(encoding="utf-8")
            updated = ws.save(text, req.model_dump())
            _atomic_write(config.JOBS_FILE, updated)
    except (ValueError, yaml.YAMLError) as exc:
        return JSONResponse({"error": str(exc)}, status_code=400)
    except OSError:
        return JSONResponse({"error": "Could not save activity. Check tracker permissions and try again."}, status_code=500)
    return {"ok": True}

# ── Interview dashboard writes ─────────────────────────────────────────────
# Each endpoint edits only the lines it owns in interviews/job-applications.yml
# (see interview_editor.py), then answers with the rebuilt row so the page can
# update without a reload.
class InterviewFieldRequest(BaseModel):
    company: str
    role: str
    field: str
    value: str
    expected_status: str | None = None


class InterviewNextStepRequest(BaseModel):
    company: str
    role: str
    task: str
    date: str | None = None


class InterviewSignalRequest(BaseModel):
    company: str
    role: str
    date: str
    stage: str
    notes: str | None = None


class InterviewTextRequest(BaseModel):
    company: str
    role: str
    field: str
    text: str
    # append: add `text` after the stored block under the file lock; expected: the stored block
    # the caller saw, so a stale tab gets a 409 instead of a lost or duplicated answer.
    append: bool = False
    expected: str | None = None


class InterviewTargetRequest(BaseModel):
    company: str
    role: str


class InterviewCreateRequest(BaseModel):
    company: str
    role: str
    status: str = "new_lead"
    priority: str = "medium"
    location: str | None = None
    salary_range: str | None = None
    job_url: str | None = None
    next_step: str | None = None
    date: str | None = None
    track: str = "it"
    # A reading saved from a pasted link (Skills → Role prep → Add as a lead).
    reading_job_id: str | None = None


def _interview_target(company: str, role: str) -> tuple[str, str] | None:
    company, role = company.strip(), role.strip()
    if not company or not role or len(company) > 200 or len(role) > 200:
        return None
    return company, role


def _adopt_reading(source: str, jid: str) -> None:
    """Move a reading saved under another job id (a pasted link) to the new row's id.

    Interviews and CV Adapter find readings by the row's job id. An existing
    reading for that id is kept; Skill Gaps collapses the duplicate by URL.
    """
    root = Path(agents.AGENT_STATE) / "job-reader" / "outputs"
    src, dst = root / f"{source}.json", root / f"{jid}.json"
    if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,79}", source) or not jid or source == jid:
        return
    if dst.exists() or src.is_symlink() or not src.is_file():
        return
    try:
        data = json.loads(src.read_text(encoding="utf-8"))
        if not isinstance(data, dict):
            raise ValueError("not a JSON object")
        _atomic_write(dst, json.dumps({**data, "job_id": jid}, ensure_ascii=False, indent=2) + "\n")
        src.unlink()
    except (OSError, ValueError) as exc:
        raise ie.InterviewEditError(f"Lead not added: could not move its reading ({exc})") from exc


def _interview_write(edit, company: str, role: str, *, insert_request: Request | None = None):
    """Apply one editor function under the file lock, then return the new row."""
    if not config.JOBS_FILE.exists():
        return JSONResponse({"error": "Application tracker not found"}, status_code=404)
    with _FILE_WRITE_LOCK:
        text = config.JOBS_FILE.read_text(encoding="utf-8")
        try:
            updated = edit(text)
        except ie.InterviewStatusConflict as exc:
            return JSONResponse({"error": str(exc)}, status_code=409)
        except ie.InterviewEditError as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)
        _atomic_write(config.JOBS_FILE, updated)

    today = date.today()
    view = build_interview_view(yaml.safe_load(updated), today)
    row = next(
        (
            r
            for r in view["interview_rows"]
            if r["company"] == company and r["role"] == role
        ),
        None,
    )
    # Agent state rides along so a saved posting URL can unlock "Read posting" in place.
    result = {"ok": True, "row": attach_agents(row) if row else None, "counts": view["interview_counts"]}
    if insert_request is not None and row is not None:
        result["html"] = templates.env.get_template("pages/interviews.html").render(
            **view, today=today.isoformat(), new_application=row, interview_fragment="application",
            is_local=insert_request.url.hostname in {"127.0.0.1", "localhost"},
        )
    return JSONResponse(result)


def _csrf_ok(x_requested_with: str) -> bool:
    return x_requested_with == "XMLHttpRequest"


@router.post("/api/interviews/field")
def interview_field(
    req: InterviewFieldRequest, x_requested_with: str = Header(default="")
):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target

    def edit(text: str) -> str:
        # Applied from the status menu on a new lead takes the same writer as the one-tap button.
        current = str(ie._validate(text, company, role).get("status") or "")
        if req.field == "status" and req.value == "applied" and (current or "new_lead") == "new_lead":
            if req.expected_status is not None and current != req.expected_status:
                raise ie.InterviewStatusConflict("The job status changed. Reload and review it before saving.")
            today = date.today()
            return ie.mark_applied(text, company, role, today, "applied", today + timedelta(days=now_engine.FOLLOW_UP_DAYS))
        return ie.set_field(text, company, role, req.field, req.value, expected_status=req.expected_status)

    return _interview_write(edit, company, role)


@router.post("/api/interviews/next-step")
def interview_next_step(
    req: InterviewNextStepRequest, x_requested_with: str = Header(default="")
):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target
    return _interview_write(
        lambda text: ie.set_next_step(text, company, role, req.task, req.date or ""),
        company,
        role,
    )


@router.post("/api/interviews/timeline")
def interview_timeline(
    req: InterviewSignalRequest, x_requested_with: str = Header(default="")
):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target
    return _interview_write(
        lambda text: ie.append_timeline(
            text, company, role, req.date, req.stage, req.notes or ""
        ),
        company,
        role,
    )


@router.post("/api/interviews/applied")
def interview_applied(
    req: InterviewTargetRequest, x_requested_with: str = Header(default="")
):
    """One tap after submitting an application: log it, park it, schedule the follow-up.

    Appends an `applied` timeline entry dated today, sets status `waiting` and
    makes the first next step a follow-up a week out, in one atomic write.
    """
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target
    today = date.today()
    return _interview_write(
        lambda text: ie.mark_applied(text, company, role, today, "waiting", today + timedelta(days=now_engine.FOLLOW_UP_DAYS)),
        company,
        role,
    )


# ── Sent résumé snapshot ─────────────────────────────────────────────────
# A download is not evidence of submission: the user names the file they sent,
# and a private copy is kept apart from the latest export.
class SentResumeRequest(BaseModel):
    company: str
    role: str
    path: str = ""  # empty clears the record


@router.get("/api/interviews/sent-files")
def sent_files(company: str = Query(...), role: str = Query(...)):
    """The row's current PDF/Word exports, for choosing which one was sent."""
    target = _interview_target(company, role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    data = load_yaml(config.JOBS_FILE) if config.JOBS_FILE.exists() else {}
    row = next(
        (e for e in (data or {}).get("active_applications") or []
         if isinstance(e, dict) and str(e.get("company") or "") == target[0] and str(e.get("role") or "") == target[1]),
        None,
    )
    if row is None:
        return JSONResponse({"error": "Application not found"}, status_code=404)
    jid = agents.row_job_id(row)
    return JSONResponse(
        {"files": [{"format": ext, "path": str(path), "name": path.name} for ext, path in cv_documents.exports_for(jid)]}
    )


@router.post("/api/interviews/sent")
def record_sent_resume(req: SentResumeRequest, x_requested_with: str = Header(default="")):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target
    data = load_yaml(config.JOBS_FILE) if config.JOBS_FILE.exists() else {}
    row = next(
        (e for e in (data or {}).get("active_applications") or []
         if isinstance(e, dict) and str(e.get("company") or "") == company and str(e.get("role") or "") == role),
        None,
    )
    if row is None:
        return JSONResponse({"error": "Application not found"}, status_code=404)
    jid = agents.row_job_id(row)
    if not req.path:
        stored = ""
        for ext in ("pdf", "docx"):
            old = cv_documents.sent_path(jid, ext)
            old.unlink(missing_ok=True)
    else:
        allowed = {str(path): ext for ext, path in cv_documents.exports_for(jid)}
        if req.path not in allowed:
            return JSONResponse(
                {"error": "Choose one of this application's exported PDF or Word files."}, status_code=400
            )
        snapshot = cv_documents.record_sent(jid, Path(req.path))
        stored = str(snapshot.relative_to(config.WORKSPACE))

    def edit(text: str) -> str:
        return ie.set_field(text, company, role, "sent_resume", stored)

    result = _interview_write(edit, company, role)
    if isinstance(result, JSONResponse) and result.status_code != 200:
        return result
    return {"ok": True, "sent_resume": stored}


@router.get("/api/interviews/sent")
def download_sent_resume(company: str = Query(...), role: str = Query(...)):
    """The recorded snapshot for exactly this application; other rows get 404."""
    target = _interview_target(company, role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    data = load_yaml(config.JOBS_FILE) if config.JOBS_FILE.exists() else {}
    row = next(
        (e for e in (data or {}).get("active_applications") or []
         if isinstance(e, dict) and str(e.get("company") or "") == target[0] and str(e.get("role") or "") == target[1]),
        None,
    )
    if row is None:
        return JSONResponse({"error": "Application not found"}, status_code=404)
    path = cv_documents.sent_file(agents.row_job_id(row))
    if path is None or not path.is_file():
        return JSONResponse({"error": "No sent résumé recorded for this application."}, status_code=404)
    return FileResponse(path, filename=path.name, media_type="application/octet-stream")


def _pitch(jid: str) -> str | None:
    """The stored pitch for exactly this application (its row job id)."""
    kit = prep_kit.load(jid)
    return kit["pitch"] if kit else None


@router.get("/api/interviews/detail")
def interview_detail(
    company: str = Query(..., min_length=1, max_length=200),
    role: str = Query(..., min_length=1, max_length=200),
):
    """One application as the Interview mode dialog needs it."""
    view = build_interview_view(load_yaml(config.JOBS_FILE), date.today())
    row = next(
        (
            r
            for r in view["interview_rows"]
            if r["company"] == company.strip() and r["role"] == role.strip()
        ),
        None,
    )
    if row is None:
        return JSONResponse({"error": "Application not found"}, status_code=404)
    return JSONResponse({
        "ok": True,
        "row": {**attach_agents(row), "pitch": _pitch(row["job_id"])},
        "skill_requirements": _skill_requirements(row["job_id"]),
    })


class SkillEvidenceRequest(BaseModel):
    skill: str
    kind: str = "project"
    example: str


def _skill_requirements(job_id: str) -> list[dict]:
    """The posting's skill requirements with the examples the user linked to them."""
    role = skill_gaps.select_gaps_role(skill_gaps.load_current(), job_id)["role"]
    return [
        {
            "skill": row["skill"],
            "text": row["text"],
            "kind": row["kind"],
            "linked": row.get("linked") or [],
        }
        for row in (role or {}).get("requirements") or []
        if row.get("skill")
    ]


@router.post("/api/interviews/skill-evidence")
def add_skill_evidence(req: SkillEvidenceRequest, x_requested_with: str = Header(default="")):
    """Link one concrete example to a skill. Résumé files are never touched."""
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Refused"}, status_code=403)
    skill, example = req.skill.strip(), req.example.strip()
    if not skill or not example:
        return JSONResponse({"error": "Skill and example are required"}, status_code=400)
    kind = req.kind.strip().casefold()
    if kind not in skill_gaps.EVIDENCE_KINDS:
        kind = "project"
    entry = {"skill": skill, "kind": kind, "example": example, "created": date.today().isoformat()}
    with _FILE_WRITE_LOCK:
        state = {}
        if config.SKILL_EVIDENCE_FILE.exists():
            try:
                loaded = json.loads(config.SKILL_EVIDENCE_FILE.read_text(encoding="utf-8"))
                state = loaded if isinstance(loaded, dict) else {}
            except (OSError, ValueError):
                state = {}
        entries = [row for row in state.get("entries") or [] if isinstance(row, dict)]
        entries.append(entry)
        config.SKILL_EVIDENCE_FILE.parent.mkdir(parents=True, exist_ok=True)
        _atomic_write(config.SKILL_EVIDENCE_FILE, json.dumps({"entries": entries}, indent=2) + "\n")
    return JSONResponse({"ok": True, "entry": entry, "linked": skill_gaps.load_skill_evidence().get(skill_gaps._key(skill), [])})


@router.get("/interviews/sheet", response_class=HTMLResponse)
def interview_sheet(
    request: Request,
    company: str = Query(..., min_length=1, max_length=200),
    role: str = Query(..., min_length=1, max_length=200),
):
    """Standalone printable prep sheet: browser Print → PDF for offline use."""
    view = build_interview_view(load_yaml(config.JOBS_FILE), date.today())
    row = next(
        (
            r
            for r in view["interview_rows"]
            if r["company"] == company.strip() and r["role"] == role.strip()
        ),
        None,
    )
    if row is None:
        return HTMLResponse("Application not found", status_code=404)
    return templates.TemplateResponse(
        request,
        "interview_sheet.html",
        {"row": row, "pitch": _pitch(row["job_id"]), "printed": date.today().isoformat(), "workspace": str(config.WORKSPACE)},
    )


@router.post("/api/interviews/text")
def interview_text(
    req: InterviewTextRequest, x_requested_with: str = Header(default="")
):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    if req.field not in ie.TEXT_BLOCKS:
        return JSONResponse({"error": "Unknown field"}, status_code=400)
    company, role = target

    def edit(text: str) -> str:
        if not req.append:
            return ie.set_text_block(text, company, role, req.field, req.text)
        stored = ie._validate(text, company, role).get(req.field) or ""
        if not isinstance(stored, str):
            raise ie.InterviewEditError(f"{req.field} holds structured data; not overwriting it")
        stored = stored.strip("\n")
        if req.expected is not None and stored != req.expected.replace("\r\n", "\n").strip("\n"):
            raise ie.InterviewStatusConflict("Notes changed since this card loaded. Reload Today and try again.")
        added = req.text.replace("\r\n", "\n").strip("\n")
        return ie.set_text_block(text, company, role, req.field, f"{stored}\n\n{added}" if stored else added)

    return _interview_write(edit, company, role)


@router.post("/api/interviews/create")
def interview_create(
    request: Request, req: InterviewCreateRequest, x_requested_with: str = Header(default="")
):
    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    target = _interview_target(req.company, req.role)
    if not target:
        return JSONResponse({"error": "Company and role are required"}, status_code=400)
    company, role = target

    def edit(text: str) -> str:
        updated = ie.add_application(
            text,
            company=company,
            role=role,
            status=req.status,
            priority=req.priority,
            location=req.location or "",
            salary_range=req.salary_range or "",
            job_url=req.job_url or "",
            next_step=req.next_step or "",
            due=req.date or "",
            track=req.track,
        )
        if req.reading_job_id:
            _adopt_reading(req.reading_job_id, agents.row_job_id(ie._validate(updated, company, role)))
        return updated

    return _interview_write(edit, company, role, insert_request=request)


# ── Email updates ──────────────────────────────────────────────────────────
# Gmail Reader checks leave proposals in email-updates.json (see
# core/email_updates.py); nothing reaches the tracker until Apply here.
class EmailUpdateIdsRequest(BaseModel):
    ids: list[str]


@router.get("/api/email-updates")
def email_updates_list():
    from core import email_updates as eu

    try:
        state = eu.load_state(eu.state_path())
    except eu.EmailUpdatesError as exc:
        return JSONResponse({"error": str(exc)}, status_code=500)
    return JSONResponse(
        {"proposals": state["pending"], "last_check": state["last_check"]},
        headers={"Cache-Control": "private, no-store"},
    )


@router.post("/api/email-updates/apply")
def email_updates_apply(
    req: EmailUpdateIdsRequest, x_requested_with: str = Header(default="")
):
    """Apply the chosen proposals in one tracker write, or none of them."""
    from core import email_updates as eu

    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if not config.JOBS_FILE.exists():
        return JSONResponse({"error": "Application tracker not found"}, status_code=404)
    path = eu.state_path()
    with _FILE_WRITE_LOCK:
        try:
            state = eu.load_state(path)
            picked = eu.pick(state, req.ids)
            updated = eu.apply_to_text(config.JOBS_FILE.read_text(encoding="utf-8"), picked)
        except (eu.StaleUpdate, ie.InterviewStatusConflict) as exc:
            return JSONResponse({"error": str(exc)}, status_code=409)
        except eu.EmailUpdatesError as exc:
            return JSONResponse({"error": str(exc)}, status_code=500)
        except ValueError as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)
        _atomic_write(config.JOBS_FILE, updated)
        ids = [p["id"] for p in picked]
        eu.resolve(state, ids, "applied")
        try:
            eu.save_state(path, state)
        except OSError as exc:
            # The tracker already moved on, so applying again answers 409, never a second write.
            return JSONResponse(
                {"error": f"The tracker was updated, but the email list was not saved: {exc}"},
                status_code=500,
            )

    view = build_interview_view(load_yaml(config.JOBS_FILE), date.today())
    targets = {(p["company"], p["role"]) for p in picked}
    rows = [attach_agents(r) for r in view["interview_rows"] if (r["company"], r["role"]) in targets]
    return {
        "ok": True,
        "applied": ids,
        "proposals": state["pending"],
        "rows": rows,
        "counts": view["interview_counts"],
    }


@router.post("/api/email-updates/dismiss")
def email_updates_dismiss(
    req: EmailUpdateIdsRequest, x_requested_with: str = Header(default="")
):
    from core import email_updates as eu

    if not _csrf_ok(x_requested_with):
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    path = eu.state_path()
    with _FILE_WRITE_LOCK:
        try:
            state = eu.load_state(path)
            ids = [p["id"] for p in eu.pick(state, req.ids)]
        except eu.StaleUpdate as exc:
            return JSONResponse({"error": str(exc)}, status_code=409)
        except eu.EmailUpdatesError as exc:
            return JSONResponse({"error": str(exc)}, status_code=500)
        except ValueError as exc:
            return JSONResponse({"error": str(exc)}, status_code=400)
        eu.resolve(state, ids, "dismissed")
        try:
            eu.save_state(path, state)
        except OSError as exc:
            return JSONResponse({"error": f"The email list was not saved: {exc}"}, status_code=500)
    return {"ok": True, "dismissed": ids, "proposals": state["pending"]}
