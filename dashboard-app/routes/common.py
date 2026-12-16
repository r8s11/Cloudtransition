"""Jinja environment shared by every router that renders a page."""

from pathlib import Path

from fastapi.templating import Jinja2Templates

from core.skill_gaps import cv_row
from core.today import _routine_plain_text, md_inline


def usd(value) -> str:
    """$1,200 / $2,931.38 / −$1,928 (true minus); blank stays an em dash."""
    if value is None or value == "":
        return "\u2014"
    v = float(value)
    body = f"{abs(v):,.0f}" if v == int(v) else f"{abs(v):,.2f}"
    return ("\u2212$" if v < 0 else "$") + body


templates = Jinja2Templates(directory=Path(__file__).resolve().parents[1] / "templates")
templates.env.filters["md"] = md_inline
templates.env.filters["plain"] = _routine_plain_text
templates.env.filters["usd"] = usd
templates.env.globals["cv_row"] = cv_row
