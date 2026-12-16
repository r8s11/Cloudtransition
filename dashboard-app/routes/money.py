"""Money tab: the panel fragment, Verify/Undo, and add/edit/remove of plan rows, bills and debts."""

from typing import Literal

from fastapi import APIRouter, Header, Request
from fastapi.responses import HTMLResponse, JSONResponse
from pydantic import BaseModel

from core import money
from routes.common import templates

router = APIRouter()
Kind = Literal["plan", "bills", "debts", "experiments"]


def _write(fn, *args):
    try:
        return fn(*args), None
    except money.MoneyStaleError as exc:
        return None, JSONResponse({"error": str(exc), "stale": True, "current": exc.current}, status_code=409)
    except FileNotFoundError:
        return None, JSONResponse({"error": "finance/tracker.yml not found"}, status_code=404)
    except (money.MoneyEditError, ValueError) as exc:
        return None, JSONResponse({"error": str(exc)}, status_code=400)
    except OSError:
        return None, JSONResponse(
            {"error": "Could not write finance/tracker.yml. Check permissions and try again."}, status_code=500
        )


@router.get("/money/panel", response_class=HTMLResponse)
def money_panel(request: Request):
    """The Money tab alone, so a save redraws totals, rule and charts from the file."""
    return templates.TemplateResponse(request, "pages/money.html", {"money": money.build_money_view()})


class VerifyRequest(BaseModel):
    kind: Kind
    id: str
    verified: bool = True
    rev: str | None = None  # hash of the row as displayed; a mismatch answers 409


@router.post("/api/money/verify")
def verify_item(req: VerifyRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if req.kind == "experiments":
        return JSONResponse({"error": "Experiments record an outcome at review, not a verified amount"}, status_code=400)
    stored, error = _write(money.write_verified, req.kind, req.id, req.verified, None, req.rev)
    return error or {"ok": True, "verified": stored}


class ItemRequest(BaseModel):
    action: Literal["save", "delete"]
    kind: Kind
    id: str | None = None
    fields: dict = {}
    verified: bool = False
    rev: str | None = None


@router.post("/api/money/item")
def edit_item(req: ItemRequest, x_requested_with: str = Header(default="")):
    if x_requested_with != "XMLHttpRequest":
        return JSONResponse({"error": "Missing CSRF header"}, status_code=403)
    if req.action == "delete":
        if not req.id:
            return JSONResponse({"error": "Which item to remove?"}, status_code=400)
        _, error = _write(money.remove_item, req.kind, req.id, req.rev)
        return error or {"ok": True, "id": None}
    item_id, error = _write(money.save_item, req.kind, req.id, req.fields, req.verified, None, req.rev)
    return error or {"ok": True, "id": item_id}
