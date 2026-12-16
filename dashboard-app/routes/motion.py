"""Motion Director routes: private reference uploads.

The upload endpoint stages bounded media into a server-owned attempt
directory. It never resolves a caller-supplied path and nothing leaves the
workspace.
"""

from __future__ import annotations

from uuid import uuid4

from fastapi import APIRouter, Header, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel

from core.motion_director import ProductionInputError, validate_production
from core.motion_store import add_attempt, create_production
from core.motion_uploads import UploadRejected, stage_upload
from routes import runs as run_routes

router = APIRouter()


def _error(message: str, status: int) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


def _parse_multipart_file(body: bytes, content_type: str) -> tuple[dict, bytes, str | None]:
    """Extract the ``file`` field from a multipart/form-data body.

    Returns (fields, file_bytes, filename). ``fields`` holds the non-file text
    fields. stdlib only: python-multipart is not available and cannot be
    installed offline.
    """
    if not content_type.lower().startswith("multipart/form-data"):
        raise ValueError("Request must be multipart/form-data")
    parts = content_type.split("boundary=", 1)
    if len(parts) != 2 or not parts[1].strip():
        raise ValueError("Missing multipart boundary")
    boundary = parts[1].strip().encode()
    separator = b"--" + boundary
    chunks = body.split(separator)
    fields: dict[str, str] = {}
    file_name: str | None = None
    file_data: bytes | None = None
    for chunk in chunks[1:-1]:
        if chunk.startswith(b"--"):
            continue
        if chunk.startswith(b"\r\n"):
            chunk = chunk[2:]
        if not chunk:
            continue
        head, _, body_part = chunk.partition(b"\r\n\r\n")
        if not body_part:
            continue
        if body_part.endswith(b"\r\n"):
            body_part = body_part[:-2]
        headers: dict[bytes, bytes] = {}
        for line in head.split(b"\r\n"):
            if b":" not in line:
                continue
            key, _, value = line.partition(b":")
            headers[key.strip().lower()] = value.strip()
        disposition = headers.get(b"content-disposition", b"").decode(errors="replace")
        field_name = None
        name = None
        for token in disposition.split(";"):
            token = token.strip()
            if token.startswith("name="):
                field_name = token[len("name="):].strip().strip('"')
            elif token.startswith("filename="):
                name = token[len("filename="):].strip().strip('"')
        if field_name == "file":
            file_name = name
            file_data = body_part
        else:
            fields[field_name or ""] = body_part.decode(errors="replace")
    if file_data is None:
        raise ValueError("No file field in upload")
    return fields, file_data, file_name


@router.post("/api/motion-director/uploads")
async def api_motion_uploads(request: Request, x_requested_with: str = Header(default="")):
    """Stage one reference upload into a private attempt.

    Expects multipart/form-data: production_id, attempt_id, and file.
    """
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)

    body = await request.body()
    content_type = request.headers.get("content-type", "")
    try:
        fields, file_data, file_name = _parse_multipart_file(body, content_type)
    except ValueError as exc:
        return _error(str(exc), 400)

    production_id = fields.get("production_id", "")
    attempt_id = fields.get("attempt_id", "")
    try:
        result = stage_upload(production_id, attempt_id, file_name, file_data)
    except (UploadRejected, OSError, ValueError) as exc:
        return _error(str(exc), 400)
    return JSONResponse({"ok": True, "upload": result}, status_code=200)


class ProductionRequest(BaseModel):
    production: dict
    model: str | None = None
    file_sharing_consent: bool = False


@router.post("/api/motion-director/productions")
def api_motion_production(req: ProductionRequest, x_requested_with: str = Header(default="")):
    """Validate a production, then admit its run through the existing skill-run API.

    The attempt record is created here so the model reads its inputs from disk;
    the run is admitted through ``api_skill_run``, which enforces the selected
    model, the provider gate and single-flight duplicate admission. Invalid or
    duplicate requests start no process.
    """
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    try:
        inputs = validate_production(req.production)
    except ProductionInputError as exc:
        return JSONResponse({"error": exc.errors}, status_code=400)
    # References are uploaded media that would reach the model; sharing them with
    # the provider needs explicit consent. Keep them local otherwise.
    if inputs["references"] and not req.file_sharing_consent:
        return _error(
            "Confirm sharing the uploaded references with the selected model to run this production.",
            403,
        )
    run_id = uuid4().hex
    production = create_production(inputs)
    attempt = add_attempt(production["id"], inputs, run_id)
    ref = f"{production['id']}/attempts/{attempt['id']}"
    return run_routes.api_skill_run(
        run_routes.RunRequest(skill="motion-director", model=req.model, input=ref, run_id=run_id),
        x_requested_with="XMLHttpRequest",
    )
