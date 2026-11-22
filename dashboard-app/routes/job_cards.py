"""A2UI agent endpoints for Job Reader cards: serve a card, answer its button actions."""

import json

from a2ui.core.exceptions import A2uiValidationError
from a2ui.rpc import A2uiRendererActionMessage, RendererToAgentMessageProcessor
from fastapi import APIRouter, Header
from fastapi.responses import JSONResponse

from core import job_card
from routes import runs as run_routes

router = APIRouter()


def _error(message: str, status: int) -> JSONResponse:
    return JSONResponse({"error": message}, status_code=status)


@router.get("/api/jobs/{jid}/a2ui")
def job_card_surface(jid: str):
    try:
        job = job_card.load(jid)
    except job_card.CardError as exc:
        return _error(str(exc), 400)
    if job is None:
        return _error("No published Job Reader output for this job.", 404)
    return {"messages": [job_card.card(jid, job)]}


def _start_tailor(jid: str) -> str:
    response = run_routes.api_skill_run(run_routes.RunRequest(skill="cv-tailor", input=jid), x_requested_with="XMLHttpRequest")
    body = json.loads(response.body)
    if response.status_code != 200:
        return f"CV Adapter not started: {body.get('error', response.status_code)}"
    return f"CV Adapter started (run {body['run']['id']}). Follow it on the Run tab."


@router.post("/api/jobs/a2ui")
async def job_card_action(message: dict, x_requested_with: str = Header(default="")):
    """One v1.0 renderer-to-agent message; replies are agent-to-renderer messages."""
    if x_requested_with != "XMLHttpRequest":
        return _error("Missing CSRF header", 403)
    replies: list[dict] = []

    def on_action(msg: A2uiRendererActionMessage) -> bool:
        action = msg.action
        jid = action.context.get("jobId")
        if not isinstance(jid, str) or not job_card.JOB_ID.match(jid) or action.surface_id != job_card.surface_id(jid):
            raise job_card.CardError("Action does not match a job card.")
        if action.name == job_card.SKIP:
            replies.append(job_card.delete(jid))
        elif action.name == job_card.TAILOR:
            replies.append(job_card.status(jid, _start_tailor(jid)))
        else:
            return False
        return True

    processor = RendererToAgentMessageProcessor([job_card.CATALOG], on_action=on_action)
    try:
        result = await processor.process_message(message)
    except (A2uiValidationError, job_card.CardError) as exc:
        return _error(str(exc), 400)
    if not result.handled:
        return _error("This card does not handle that message.", 422)
    sdk_replies = [r.model_dump(by_alias=True, exclude_unset=True) for r in result.replies]
    return {"messages": sdk_replies + replies}
