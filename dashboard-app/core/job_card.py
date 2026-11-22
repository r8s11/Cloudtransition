"""A2UI v1.0 card for one published Job Reader output, and the agent side of its buttons.

The card is built from the validated job JSON, so no model writes UI and no prompt grows.
Posting text is untrusted: it goes into the data model and is bound with `@path`,
never into component ids or the component tree.
"""

import json
import re
from pathlib import Path

from a2ui.core.basic_catalog import BasicCatalog
from a2ui.core.schema import ProtocolVersion
from a2ui.utils import RendererState

from core import agents

CATALOG = BasicCatalog(ProtocolVersion.V1_0)
JOB_ID = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")  # same as the cv-tailor card's input_pattern
TAILOR, SKIP = "tailor_cv", "skip_job"
SHOWN = 3  # items per section; the full reading stays on the Interviews tab


class CardError(ValueError):
    pass


def surface_id(jid: str) -> str:
    return f"job-{jid}"


def load(jid: str) -> dict | None:
    """The published reading, or None when missing, unreadable or malformed."""
    if not JOB_ID.match(jid):
        raise CardError("Invalid job id.")
    path = Path(agents.AGENT_STATE) / "job-reader" / "outputs" / f"{jid}.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, ValueError):
        return None
    # The file name is the job id cv-tailor reads; some older outputs carry a different inner job_id.
    if not isinstance(data, dict) or agents.reading_type_errors(data):
        return None
    return data


def _text(cid: str, path: str, variant: str = "body") -> dict:
    return {"id": cid, "component": "Text", "text": {"@path": path}, "variant": variant}


def _button(cid: str, label: str, event: str, variant: str) -> list[dict]:
    return [
        {"id": cid, "component": "Button", "child": f"{cid}_label", "variant": variant,
         "action": {"event": {"name": event, "context": {"jobId": {"@path": "/jobId"}}}}},
        {"id": f"{cid}_label", "component": "Text", "text": label},
    ]


def card(jid: str, job: dict) -> dict:
    """One `createSurface` message, checked against the Basic catalog before it is returned."""
    sections = [{"label": label, "items": job[key][:SHOWN]} for key, label in agents.READING_FIELDS if job[key]]
    body = ["title", "company"]
    components = [_text("title", "/title"), _text("company", "/company", "caption")]
    for i, section in enumerate(sections):
        body.append(f"s{i}")
        components.append(_text(f"s{i}", f"/sections/{i}/label", "caption"))
        for j in range(len(section["items"])):
            body.append(f"s{i}_{j}")
            components.append(_text(f"s{i}_{j}", f"/sections/{i}/items/{j}"))
    body += ["status", "actions"]
    components += [
        _text("status", "/status", "caption"),
        {"id": "actions", "component": "Row", "children": ["tailor", "skip"], "justify": "start"},
        *_button("tailor", "Tailor CV", TAILOR, "primary"),
        *_button("skip", "Skip", SKIP, "borderless"),
        {"id": "body", "component": "Column", "children": body},
        {"id": "root", "component": "Card", "child": "body"},
    ]
    message = {"version": "1.0", "createSurface": {
        "surfaceId": surface_id(jid), "catalogId": CATALOG.catalog_id, "components": components,
        "dataModel": {"jobId": jid, "title": job["title"], "company": job["company"],
                      "sections": sections, "status": ""},
    }}
    state = RendererState([CATALOG])
    state.apply(message)
    state.check_topology([surface_id(jid)])
    return message


def status(jid: str, text: str) -> dict:
    return {"version": "1.0", "updateDataModel": {"surfaceId": surface_id(jid), "path": "/status", "value": text}}


def delete(jid: str) -> dict:
    return {"version": "1.0", "deleteSurface": {"surfaceId": surface_id(jid)}}
