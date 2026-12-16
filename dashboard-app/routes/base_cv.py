"""Base CV tab APIs: edit resume/master.md, rebuild the agent copy, then apply per résumé.

Step 1 (`save`) writes the master and rebuilds base-cv.json. Step 2 (`apply`)
writes one ticked résumé at a time, after its own checks and page count.
"""

import importlib.util
import json
import re
from datetime import date, datetime, timezone
from pathlib import Path

from fastapi import APIRouter, Header, Request
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

from core import agents, config, cv_wording, resume_export
from core import master_resume as mr
from core import resume_variants as rv
from core.store import _FILE_WRITE_LOCK, _atomic_write
from routes.common import templates

router = APIRouter()
BUILDER = Path(__file__).resolve().parents[2] / "workspace/agents/cv-adapter/scripts/build_base_cv.py"
MONTH_RE = re.compile(r"^resume-(\d{4}-\d{2})-")


class SaveRequest(BaseModel):
    base_hash: str
    edit: dict


class ApplyRequest(BaseModel):
    variant: str
    change: dict
    choice: dict = {}
    variant_hash: str
    confirm_pages: bool = False


class ExportRequest(BaseModel):
    variant: str


class FactsRequest(BaseModel):
    facts: dict


class PreviewRequest(BaseModel):
    variant: str
    change: dict
    choice: dict = {}


def _resume_dir() -> Path:
    return config.WORKSPACE / "resume"


def _master() -> Path:
    return _resume_dir() / "master.md"


def _error(message: str, status: int) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


def _rebuild(text: str) -> dict:
    """Write base-cv.json from the saved master; the previous copy stays on failure."""
    out = Path(agents.AGENT_STATE) / "cv-adapter" / "outputs" / "base-cv.json"
    try:
        spec = importlib.util.spec_from_file_location("build_base_cv", BUILDER)
        builder = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(builder)
        base = builder.build(text, datetime.now(timezone.utc))
        with _FILE_WRITE_LOCK:
            _atomic_write(out, json.dumps(base, indent=2, ensure_ascii=False) + "\n")
    except (OSError, ValueError, StopIteration) as exc:
        return {"ok": False, "error": f"Agent copy not rebuilt; the previous copy was kept. {exc}"}
    return {"ok": True, "error": None}


def _previews(change: dict, master_text: str) -> dict:
    previews = {}
    for variant in rv.VARIANTS:
        path = rv.newest_variant(_resume_dir(), variant)
        if path is None:
            previews[variant] = {"status": "missing", "reason": "No résumé file for this variant.", "before": [], "after": []}
            continue
        text = path.read_text(encoding="utf-8")
        try:
            proposal = rv.propose(text, rv.normalize_change(change, master_text), master_text)
        except rv.VariantEditError as exc:
            proposal = {"status": "not_offered", "reason": str(exc), "before": [], "after": []}
        proposal.pop("op", None)
        previews[variant] = {**proposal, "file": path.relative_to(config.WORKSPACE).as_posix(),
                             "variant_hash": mr.content_hash(text)}
    return previews


@router.get("/api/base-cv")
def base_cv():
    try:
        text = _master().read_text(encoding="utf-8")
    except OSError:
        return _error("resume/master.md not found.", 404)
    return {"hash": mr.content_hash(text), "doc": mr.parse(text)}


@router.post("/api/base-cv/save")
def base_cv_save(req: SaveRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    with _FILE_WRITE_LOCK:
        try:
            text = _master().read_text(encoding="utf-8")
        except OSError:
            return _error("resume/master.md not found.", 404)
        try:
            updated, change = mr.apply_edit(text, req.edit, base_hash=req.base_hash, today=date.today())
        except mr.MasterConflict as exc:
            return _error(str(exc), 409)
        except mr.MasterEditError as exc:
            return _error(str(exc), 400)
        _atomic_write(_master(), updated)
    return {"ok": True, "hash": mr.content_hash(updated), "doc": mr.parse(updated), "change": change,
            "rebuild": _rebuild(updated), "previews": _previews(change, updated)}


def _variant_path(variant: str) -> Path | None:
    return rv.newest_variant(_resume_dir(), variant) if variant in rv.VARIANTS else None


def _publish(path: Path, text: str) -> dict:
    month = MONTH_RE.match(path.name).group(1)
    out = _resume_dir() / month
    out.mkdir(exist_ok=True)
    return resume_export.export(text, path.stem, out)


@router.post("/api/base-cv/apply")
def base_cv_apply(req: ApplyRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    if req.variant not in rv.VARIANTS:
        return _error("Unknown résumé.", 400)
    path = _variant_path(req.variant)
    if path is None:
        return _error("No résumé file for this variant.", 404)
    text, master_text = path.read_text(encoding="utf-8"), _master().read_text(encoding="utf-8")
    if mr.content_hash(text) != req.variant_hash:
        return _error("This résumé changed since the preview; reload.", 409)
    try:
        updated = rv.apply(text, req.change, master_text, req.choice, variant_hash=req.variant_hash)
    except rv.VariantEditError as exc:
        return _error(str(exc), 422)
    measured = resume_export.export(updated, path.stem, path.parent, publish=False)
    if not req.confirm_pages and (not measured["ok"] or measured["pages"] > 2):
        return {"needs_confirmation": True, "pages": measured["pages"], "error": measured["error"]}
    with _FILE_WRITE_LOCK:
        if mr.content_hash(path.read_text(encoding="utf-8")) != req.variant_hash:
            return _error("This résumé changed since the preview; reload.", 409)
        _atomic_write(path, updated)
    exported = _publish(path, updated)
    return {"ok": True, "variant_hash": mr.content_hash(updated), "pages": exported["pages"] or measured["pages"], "export": exported}


@router.post("/api/base-cv/export")
def base_cv_export(req: ExportRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    path = _variant_path(req.variant)
    if path is None:
        return _error("Unknown résumé.", 400)
    return {"ok": True, "export": _publish(path, path.read_text(encoding="utf-8"))}


@router.post("/api/base-cv/rebuild")
def base_cv_rebuild(x_requested_with: str = Header(default="")):
    """Rebuild the agent copy from the current master; nothing else is written."""
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    try:
        text = _master().read_text(encoding="utf-8")
    except OSError:
        return _error("resume/master.md not found.", 404)
    return _rebuild(text)


@router.post("/api/base-cv/facts")
def base_cv_facts(req: FactsRequest, x_requested_with: str = Header(default="")):
    """Stage facts for one wording run; the browser then starts `cv-wording` with the token."""
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    try:
        return {"token": cv_wording.stage_facts(req.facts)}
    except cv_wording.WordingError as exc:
        return _error(str(exc), 400)
    except OSError:
        return _error("Could not stage the facts. Check workspace access.", 500)


@router.get("/api/base-cv/wording/{run_id}")
def base_cv_wording(run_id: str):
    result = cv_wording.load_result(run_id)
    return result if result is not None else _error("No result yet.", 404)


def load_view() -> dict | None:
    """Template context for the tab: the master's hash and parsed sections."""
    try:
        text = _master().read_text(encoding="utf-8")
    except OSError:
        return None
    return {"hash": mr.content_hash(text), "doc": mr.parse(text)}


@router.get("/base-cv/sections", response_class=HTMLResponse)
def base_cv_sections(request: Request):
    view = load_view()
    if view is None:
        return HTMLResponse("<p class=\"empty-state\">resume/master.md was not found.</p>", status_code=404)
    return templates.TemplateResponse(request, "_base_cv_sections.html", {"base_cv": view}, headers={"Cache-Control": "no-store"})


@router.post("/api/base-cv/preview")
def base_cv_preview(req: PreviewRequest, x_requested_with: str = Header(default="")):
    """Recompute one résumé's proposal for a different row choice."""
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    path = _variant_path(req.variant)
    if path is None:
        return _error("Unknown résumé.", 400)
    text, master_text = path.read_text(encoding="utf-8"), _master().read_text(encoding="utf-8")
    try:
        proposal = rv.propose(text, rv.normalize_change(req.change, master_text), master_text, req.choice)
    except rv.VariantEditError as exc:
        return _error(str(exc), 422)
    proposal.pop("op", None)
    return {**proposal, "variant_hash": mr.content_hash(text)}
