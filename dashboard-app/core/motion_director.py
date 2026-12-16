"""Motion Director production input contract.

Validates one production request before any model call or renderer launch. The
server-owned catalogue of templates, dated cities and approved brand assets is
resolved here, so a request can only name ids the dashboard owns. Briefs,
references and asset ids are untrusted input.
"""

from __future__ import annotations

from datetime import date

from core.motion_catalogue import resolve as resolve_catalogue

MODES = ("storyboard", "render")
QUALITIES = ("preview", "final")
RATIOS = ("9:16", "16:9", "1:1")

BRIEF_MAX = 4000
DURATION_MIN = 5
DURATION_MAX = 60
REFERENCE_MAX = 10
ASSET_MAX = 20
_ID_MAX = 128
_SLUG_MAX = 64

_FIELDS = (
    "mode",
    "brief",
    "template",
    "city",
    "start_date",
    "end_date",
    "duration",
    "ratio",
    "quality",
    "references",
    "assets",
)


class ProductionInputError(ValueError):
    """Every invalid field, as ``{field: message}``, in one exception."""

    def __init__(self, errors: dict[str, str]):
        self.errors = errors
        super().__init__("; ".join(f"{field}: {message}" for field, message in errors.items()))


def _slug(value: object) -> bool:
    return isinstance(value, str) and 0 < len(value) <= _SLUG_MAX and value.replace("-", "a").isalnum() and value[0].isalnum()


def _id_list(value: object, field: str, limit: int, errors: dict[str, str]) -> list[str] | None:
    if value is None:
        return []
    if not isinstance(value, list):
        errors[field] = f"{field.capitalize()} must be a list of ids"
        return None
    if len(value) > limit:
        errors[field] = f"{field.capitalize()} accepts at most {limit} ids"
        return None
    out = []
    for item in value:
        if not isinstance(item, str) or not item or len(item) > _ID_MAX:
            errors[field] = f"Each {field[:-1]} must be a non-empty id of at most {_ID_MAX} characters"
            return None
        out.append(item)
    return out


def _parsed_date(value: object, field: str, errors: dict[str, str]) -> str | None:
    if value is None:
        return None
    if not isinstance(value, str):
        errors[field] = f"{field.replace('_', ' ').capitalize()} must be YYYY-MM-DD"
        return None
    try:
        return date.fromisoformat(value).isoformat()
    except ValueError:
        errors[field] = f"{field.replace('_', ' ').capitalize()} must be YYYY-MM-DD"
        return None


def validate_production(payload: object) -> dict:
    """Return the normalized production, or raise ``ProductionInputError``.

    Valid combinations pass once. Every invalid field is reported together with
    a message naming the field, so the route can answer before launch.
    """
    errors: dict[str, str] = {}
    if not isinstance(payload, dict):
        raise ProductionInputError({"request": "Production must be an object"})

    unknown = [key for key in payload if key not in _FIELDS]
    for key in unknown:
        errors[key] = "Unknown field"

    mode = payload.get("mode")
    if mode not in MODES:
        errors["mode"] = f"Mode must be one of: {', '.join(MODES)}"

    brief = payload.get("brief")
    if not isinstance(brief, str) or not brief.strip():
        errors["brief"] = "Brief is required"
    elif len(brief.strip()) > BRIEF_MAX:
        errors["brief"] = f"Brief must be at most {BRIEF_MAX} characters"
    else:
        brief = brief.strip()

    template = payload.get("template")
    if not _slug(template):
        errors["template"] = "Template must be a non-empty id"
    city = payload.get("city")
    if city is not None and not _slug(city):
        errors["city"] = "City must be a non-empty id"

    raw_start = payload.get("start_date")
    raw_end = payload.get("end_date")
    start = _parsed_date(raw_start, "start_date", errors)
    end = _parsed_date(raw_end, "end_date", errors)
    if (raw_start is None) != (raw_end is None):
        errors["dates"] = "Start and end dates must be provided together"
    if start and end and start > end:
        errors["end_date"] = "End date must be on or after start date"

    duration = payload.get("duration")
    if isinstance(duration, bool) or not isinstance(duration, int):
        errors["duration"] = f"Duration must be a whole number of seconds between {DURATION_MIN} and {DURATION_MAX}"
    elif not DURATION_MIN <= duration <= DURATION_MAX:
        errors["duration"] = f"Duration must be between {DURATION_MIN} and {DURATION_MAX} seconds"

    ratio = payload.get("ratio")
    if ratio not in RATIOS:
        errors["ratio"] = f"Ratio must be one of: {', '.join(RATIOS)}"

    quality = payload.get("quality")
    if mode == "render":
        if quality is None:
            errors["quality"] = "Quality is required when mode is render"
        elif quality not in QUALITIES:
            errors["quality"] = f"Quality must be one of: {', '.join(QUALITIES)}"
    elif quality is not None:
        errors["quality"] = "Quality is only valid when mode is render"

    references = _id_list(payload.get("references"), "references", REFERENCE_MAX, errors)
    assets = _id_list(payload.get("assets"), "assets", ASSET_MAX, errors)

    resolved, catalogue_errors = resolve_catalogue(
        {
            "template": template,
            "city": city,
            "start_date": start,
            "end_date": end,
            "duration": duration,
            "assets": assets,
        }
    )
    errors.update(catalogue_errors)

    if errors:
        raise ProductionInputError(errors)
    return {
        "mode": mode,
        "brief": brief,
        "template": template,
        "city": city,
        "start_date": start,
        "end_date": end,
        "duration": duration,
        "ratio": ratio,
        "quality": quality,
        "references": references,
        "assets": assets,
        **resolved,
    }