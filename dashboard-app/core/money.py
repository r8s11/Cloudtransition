"""Money tab: read finance/tracker.yml into the view, and edit its plan rows, bills and debts.

The tracker keeps every plan row, bill and debt as one flow-style line
(`- {id: rent, ..., verified: null, ...}`), so an edit re-renders exactly that
line (add inserts one, delete drops one) and leaves comments and the other rows
untouched. Every write re-parses the whole file as a guard before it lands.
"""

from __future__ import annotations

import hashlib
import json
import math
import re
from datetime import date
from pathlib import Path

import yaml

from core import config
from core.store import _FILE_WRITE_LOCK, _atomic_write, load_yaml

# list name -> (section header line, item indent) in tracker.yml
LISTS = {"plan": ("  plan:", "    "), "bills": ("bills:", "  "), "debts": ("debts:", "  "), "experiments": ("experiments:", "  ")}

FLOWS = ("expense", "income", "debt", "savings")
PRIORITIES = ("Review", "Must verify", "Essential", "Important", "Flexible", "Estimate")
AUTOPAY = {"unknown": None, "yes": True, "no": False}
BILL_KINDS = ("none", "ai", "app")  # optional subscription tag; "none" is stored as no key
EXPERIMENT_OUTCOMES = ("none", "no_reply", "conversation", "payment")  # recorded at review; never revenue
EXPERIMENT_STATUSES = ("active", "stopped")  # repeat keeps active with a new date; stop closes it
OPTIONAL_KEYS = ("kind", "job")  # written only when set, so untagged lines keep their bytes
MAX_MONEY = 10_000_000
MAX_TEXT = 200

# The edit form and the server validation both read this; `type` picks coercion and input.
FIELDS = {
    "plan": [
        {"key": "category", "label": "Category", "type": "text", "required": True},
        {"key": "amount", "label": "Planned per month ($)", "type": "money", "required": True},
        {"key": "group", "label": "Section", "type": "text", "required": True, "list": "moneyGroups"},
        {"key": "flow", "label": "Flow", "type": "choice", "options": FLOWS},
        {"key": "priority", "label": "Priority", "type": "choice", "options": PRIORITIES},
        {"key": "note", "label": "Note", "type": "text", "wide": True},
    ],
    "bills": [
        {"key": "name", "label": "Bill", "type": "text", "required": True},
        {"key": "typical", "label": "Typical amount ($)", "type": "money"},
        {"key": "due_day", "label": "Due day of month", "type": "day"},
        {"key": "autopay", "label": "Autopay", "type": "autopay"},
        {"key": "kind", "label": "Subscription kind", "type": "choice", "options": BILL_KINDS},
        {"key": "job", "label": "Job it does (e.g. chat, storage)", "type": "text"},
    ],
    "experiments": [
        {"key": "idea", "label": "Chosen idea", "type": "text", "required": True, "wide": True},
        {"key": "offer", "label": "Offer", "type": "text", "required": True, "wide": True},
        {"key": "audience", "label": "Audience", "type": "text", "required": True, "wide": True},
        {"key": "price", "label": "Price ($)", "type": "money"},
        {"key": "review_date", "label": "Review date", "type": "date", "required": True},
        {"key": "outcome", "label": "Outcome", "type": "choice", "options": EXPERIMENT_OUTCOMES},
        {"key": "status", "label": "Status", "type": "choice", "options": EXPERIMENT_STATUSES},
    ],
    "debts": [
        {"key": "name", "label": "Debt", "type": "text", "required": True},
        {"key": "draft_payment", "label": "Payment per month ($)", "type": "money"},
        {"key": "balance", "label": "Current balance ($)", "type": "money"},
        {"key": "apr", "label": "APR (%)", "type": "percent"},
        {"key": "minimum", "label": "Minimum payment ($)", "type": "money"},
        {"key": "due_day", "label": "Due day of month", "type": "day"},
        {"key": "note", "label": "Note", "type": "text", "wide": True},
    ],
}
# Key order of a rendered line; keys a hand-edited line adds are kept after these.
ORDER = {
    "plan": ("id", "flow", "group", "category", "amount", "priority", "verified", "note"),
    "bills": ("id", "name", "typical", "due_day", "autopay", "kind", "job", "verified"),
    "debts": ("id", "name", "balance", "apr", "minimum", "draft_payment", "due_day", "verified", "note"),
    "experiments": ("id", "idea", "offer", "audience", "price", "review_date", "outcome", "status"),
}
_BARE = ("id", "flow")  # slug-like values written unquoted


class MoneyEditError(ValueError):
    """The edit could not be applied safely; nothing was written."""


def tracker_path() -> Path | None:
    return next((p for p in config.MONEY_CANDIDATES if p.exists()), None)


def _verified(value) -> str | None:
    return str(value) if value else None


def _pct(value, scale) -> float:
    return round(value / scale * 100, 3) if scale else 0


# ── View ───────────────────────────────────────────────────────
def build_money_view() -> dict:
    """Everything the Money tab draws, computed from the plan rows (never from cached totals)."""
    path = tracker_path()
    if path is None:
        return {"available": False}
    try:
        data = load_yaml(path)
    except (OSError, yaml.YAMLError):
        return {"available": False, "error": "finance/tracker.yml could not be read"}

    budget = data.get("budget") or {}
    plan = [r for r in budget.get("plan") or [] if isinstance(r, dict)]
    for r in plan:
        # A hand-written line may omit keys; the template reads every ORDER key.
        for key in ORDER["plan"]:
            r.setdefault(key, None)
        r["verified"] = _verified(r.get("verified"))
        r["amount"] = r.get("amount") or 0
    # Expenses, then debt, then savings: what the shortfall eats last sits at the end of the rule.
    flow_order = {"expense": 0, "debt": 1, "savings": 2}
    out_rows = sorted((r for r in plan if r.get("flow") != "income"), key=lambda r: flow_order.get(r.get("flow"), 0))
    income_rows = [r for r in plan if r.get("flow") == "income"]
    income = sum(r["amount"] for r in income_rows)
    outflow = sum(r["amount"] for r in out_rows)
    scale = max(income, outflow) or 1

    sections: dict[str, dict] = {}
    for r in out_rows:
        name = r.get("group") or "Other"
        s = sections.setdefault(name, {"name": name, "rows": [], "planned": 0, "verified_amount": 0})
        s["rows"].append(r)
        s["planned"] += r["amount"]
        if r["verified"]:
            s["verified_amount"] += r["amount"]
    spend_rank = 0
    for s in sections.values():
        s["width"] = _pct(s["planned"], scale)
        s["share"] = round(s["planned"] / outflow * 100) if outflow else 0
        s["verified_pct"] = _pct(s["verified_amount"], s["planned"])
        s["verified_count"] = sum(1 for r in s["rows"] if r["verified"])
        # Flow ink (tokens.css --flow-*): debt and savings own a hue; spending sections
        # step down one violet ramp in rule order (cycles past four sections).
        flow = s["rows"][0].get("flow")
        if flow in ("debt", "savings"):
            s["tone"] = "debt" if flow == "debt" else "kept"
        else:
            s["tone"] = f"out-{spend_rank % 4 + 1}"
            spend_rank += 1
        for r in s["rows"]:
            r["tone"] = s["tone"]
    for r in income_rows:
        r["tone"] = "in"

    # "Where the plan goes": the ten largest outflow rows, bars relative to the largest.
    ranked = sorted(out_rows, key=lambda r: -r["amount"])
    top, rest = ranked[:10], ranked[10:]
    peak_row = top[0]["amount"] if top else 0
    for r in top:
        r["bar"] = _pct(r["amount"], peak_row)

    bills = [b for b in data.get("bills") or [] if isinstance(b, dict)]
    debts = [d for d in data.get("debts") or [] if isinstance(d, dict)]
    experiments = [e for e in data.get("experiments") or [] if isinstance(e, dict)]
    for kind, items in (("bills", bills), ("debts", debts), ("experiments", experiments)):
        for item in items:
            for key in ORDER[kind]:
                item.setdefault(key, None)
            item["verified"] = _verified(item.get("verified"))
    checkable = plan + bills + debts
    # Each row carries the hash of its tracker line; a write sends it back so a stale tab is refused.
    lines = path.read_text().splitlines(keepends=True)
    for kind, items in (("plan", plan), ("bills", bills), ("debts", debts), ("experiments", experiments)):
        for item in items:
            try:
                item["rev"] = line_rev(lines[_locate(lines, kind, str(item.get("id")))])
            except MoneyEditError:
                item["rev"] = None  # hand-written duplicate or odd line: edits will report it

    # AI/app subscriptions: monthly total, and bills that do the same job (job defaults to the kind).
    tagged = [b for b in bills if b.get("kind") in ("ai", "app")]
    jobs: dict[tuple, list[dict]] = {}
    for b in tagged:
        jobs.setdefault((b["kind"], str(b.get("job") or b["kind"]).strip().lower()), []).append(b)
    overlaps = [{"kind": k, "job": j, "names": [b["name"] for b in bs]} for (k, j), bs in jobs.items() if len(bs) > 1]
    for o in overlaps:
        for b in jobs[(o["kind"], o["job"])]:
            b["overlap"] = o["job"]

    history = [h for h in data.get("history") or [] if isinstance(h, dict)]
    peak = max(
        (max(h.get("reported_income") or 0, h.get("reported_outflow") or 0, h.get("planned_outflow") or 0) for h in history),
        default=0,
    )
    hist_top = math.ceil(peak / 1000) * 1000 or 1
    for h in history:
        h["in_h"] = _pct(h.get("reported_income") or 0, hist_top)
        h["out_h"] = _pct(h.get("reported_outflow") or 0, hist_top)
        h["plan_h"] = _pct(h.get("planned_outflow") or 0, hist_top)
        h["margin"] = round((h.get("reported_income") or 0) - (h.get("reported_outflow") or 0), 2)

    income_info = data.get("income") or {}
    return {
        "available": True,
        "file": "/".join(path.parts[-2:]),
        "month": str(budget.get("month") or ""),
        "status": str(budget.get("status") or ""),
        "source": budget.get("source") or "",
        "income": income,
        "outflow": outflow,
        "gap": income - outflow,
        "income_pct": _pct(income, scale),
        "income_rows": income_rows,
        "sections": list(sections.values()),
        "groups": sorted({r.get("group") for r in plan if r.get("group")}),
        "top_categories": top,
        "rest_count": len(rest),
        "rest_total": sum(r["amount"] for r in rest),
        "verified": sum(1 for r in checkable if r["verified"]),
        "checkable": len(checkable),
        "bills": bills,
        "debts": debts,
        "experiments": experiments,
        "subscriptions_total": round(sum(b.get("typical") or 0 for b in tagged), 2),
        "subscriptions_count": len(tagged),
        "subscription_overlaps": overlaps,
        "debt_payments": sum(d.get("draft_payment") or 0 for d in debts),
        "history": history,
        "history_ticks": [hist_top, hist_top / 2, 0],
        "audit": [a for a in data.get("audit") or [] if isinstance(a, dict)],
        "income_status": income_info.get("status") or "",
        "tax_rate": income_info.get("tax_set_aside_rate"),
        "weekly": (data.get("weekly_check") or {}).get("cadence") or "",
        "fields": FIELDS,
    }


# ── Validation ─────────────────────────────────────────────────
def _number(raw: str, label: str, upper: float) -> float | int | None:
    raw = (raw or "").strip().replace(",", "").lstrip("$")
    if not raw:
        return None
    try:
        value = float(raw)
    except ValueError as exc:
        raise MoneyEditError(f"{label} must be a number") from exc
    if not math.isfinite(value) or value < 0 or value > upper:
        raise MoneyEditError(f"{label} must be between 0 and {upper:,.0f}")
    value = round(value, 2)
    return int(value) if value.is_integer() else value


def clean_fields(kind: str, raw: dict) -> dict:
    """Coerce the form's strings to stored values; refuse unknown or invalid fields."""
    if kind not in FIELDS:
        raise MoneyEditError("unknown list")
    known = {f["key"] for f in FIELDS[kind]}
    extra = set(raw) - known
    if extra:
        raise MoneyEditError(f"unknown field {sorted(extra)[0]!r}")
    out = {}
    for f in FIELDS[kind]:
        key, label, kind_ = f["key"], f["label"], f["type"]
        value = raw.get(key, "")
        if not isinstance(value, str):
            raise MoneyEditError(f"{label} must be text")
        if kind_ == "text":
            value = value.strip()
            if "\n" in value or "\r" in value or len(value) > MAX_TEXT:
                raise MoneyEditError(f"{label} must be one line of at most {MAX_TEXT} characters")
            if key in OPTIONAL_KEYS and not value:
                value = None  # unset optional keys are not written (see _render)
        elif kind_ == "choice":
            if key == "kind" and value in ("", "none"):
                value = None  # optional tag: a form that omits it leaves the bill untagged
            elif value not in f["options"]:
                raise MoneyEditError(f"{label} must be one of: {', '.join(f['options'])}")
        elif kind_ == "money":
            value = _number(value, label, MAX_MONEY)
        elif kind_ == "percent":
            value = _number(value, label, 100)
        elif kind_ == "day":
            value = _number(value, label, 31)
            if value is not None and (not isinstance(value, int) or value < 1):
                raise MoneyEditError(f"{label} must be a whole day from 1 to 31")
        elif kind_ == "date":
            value = value.strip()
            if not value:
                if f.get("required"):
                    raise MoneyEditError(f"{label} is required")
                value = None
            else:
                try:
                    date.fromisoformat(value)
                except ValueError as exc:
                    raise MoneyEditError(f"{label} must be YYYY-MM-DD") from exc
        elif kind_ == "autopay":
            if value not in AUTOPAY:
                raise MoneyEditError(f"{label} must be unknown, yes or no")
            value = AUTOPAY[value]
        if f.get("required") and value in (None, ""):
            raise MoneyEditError(f"{label} is required")
        out[key] = value
    return out


# ── Line editing ───────────────────────────────────────────────
def _scalar(key: str, value) -> str:
    if value is None:
        return "null"
    if isinstance(value, bool):
        return "true" if value else "false"
    if isinstance(value, (int, float)):
        return str(value)
    if key in _BARE:
        return str(value)
    return json.dumps(str(value), ensure_ascii=False)  # JSON strings are valid YAML double-quoted scalars


def _render(kind: str, indent: str, item: dict) -> str:
    keys = [k for k in ORDER[kind] if k in item] + [k for k in item if k not in ORDER[kind]]
    keys = [k for k in keys if not (k in OPTIONAL_KEYS and item[k] in (None, ""))]
    return f"{indent}- {{{', '.join(f'{k}: {_scalar(k, item[k])}' for k in keys)}}}\n"


def _section_span(lines: list[str], header: str, indent: str) -> tuple[int, int]:
    try:
        start = next(i for i, line in enumerate(lines) if line.rstrip("\n") == header)
    except StopIteration as exc:
        raise MoneyEditError(f"{header.strip()} not found in the tracker") from exc
    end = start + 1
    while end < len(lines):
        line = lines[end]
        if line.strip() and not line.lstrip().startswith("#") and not line.startswith(indent):
            break
        end += 1
    return start + 1, end


def _item_lines(lines: list[str], kind: str) -> list[int]:
    header, indent = LISTS[kind]
    start, end = _section_span(lines, header, indent)
    return [i for i in range(start, end) if lines[i].startswith(f"{indent}- {{")]


def _locate(lines: list[str], kind: str, item_id: str) -> int:
    if kind not in LISTS:
        raise MoneyEditError("unknown list")
    prefix = f"{LISTS[kind][1]}- {{id: {item_id},"
    hits = [i for i in _item_lines(lines, kind) if lines[i].startswith(prefix)]
    if len(hits) != 1:
        raise MoneyEditError(f"{kind} item {item_id!r} not found once")
    return hits[0]


def _parse_line(line: str) -> dict:
    item = yaml.safe_load(line.strip()[2:])
    if not isinstance(item, dict):
        raise MoneyEditError("tracker line is not a mapping")
    return item


def _items(data: dict, kind: str) -> list:
    items = (data.get("budget") or {}).get("plan") if kind == "plan" else data.get(kind)
    return [i for i in items or [] if isinstance(i, dict)]


def _check(updated: str, kind: str, item_id: str, expect: dict | None) -> str:
    """Re-parse the whole file: the item exists once with the expected values (or is gone)."""
    try:
        data = yaml.safe_load(updated) or {}
    except yaml.YAMLError as exc:
        raise MoneyEditError("edit would leave the tracker unreadable") from exc
    match = [i for i in _items(data, kind) if str(i.get("id")) == item_id]
    if expect is None:
        ok = not match
    else:
        ok = len(match) == 1 and all(
            (_verified(match[0].get(k)) if k == "verified" else match[0].get(k)) == v for k, v in expect.items()
        )
    if not ok:
        raise MoneyEditError("edit did not produce the expected value")
    return updated


def update_item(text: str, kind: str, item_id: str, changes: dict) -> str:
    lines = text.splitlines(keepends=True)
    i = _locate(lines, kind, item_id)
    item = _parse_line(lines[i])
    item.update(changes)
    lines[i] = _render(kind, LISTS[kind][1], item)
    return _check("".join(lines), kind, item_id, changes)


def _slug(name: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-") or "item"
    return slug if slug[0].isalpha() else f"item-{slug}"


def add_item(text: str, kind: str, fields: dict) -> tuple[str, str]:
    """Append one item after the list's last line; its id is a unique slug of its name."""
    if kind not in LISTS:
        raise MoneyEditError("unknown list")
    lines = text.splitlines(keepends=True)
    try:
        rows = _item_lines(lines, kind)
    except MoneyEditError:
        if kind != "experiments":
            raise
        if lines and not lines[-1].endswith("\n"):
            lines[-1] += "\n"
        lines.append("experiments:\n")
        rows = []
    if not rows:
        if kind != "experiments":
            # shortcut: needs one existing line to anchor on; write the first item by hand
            raise MoneyEditError(f"{kind} has no rows to add after")
        header, indent = LISTS[kind]
        start, _ = _section_span(lines, header, indent)
        taken = set()
        base = _slug(fields.get("offer") or fields.get("idea") or "")
        item_id, n = base, 2
        while item_id in taken:
            item_id, n = f"{base}-{n}", n + 1
        item = {k: None for k in ORDER[kind]} | fields | {"id": item_id}
        lines.insert(start, _render(kind, indent, item))
        return _check("".join(lines), kind, item_id, fields), item_id
    taken = {str(_parse_line(lines[i]).get("id")) for i in rows}
    base = _slug(fields.get("category") or fields.get("name") or fields.get("offer") or fields.get("idea") or "")
    item_id, n = base, 2
    while item_id in taken:
        item_id, n = f"{base}-{n}", n + 1
    item = {k: None for k in ORDER[kind]} | fields | {"id": item_id}
    lines.insert(rows[-1] + 1, _render(kind, LISTS[kind][1], item))
    return _check("".join(lines), kind, item_id, fields), item_id


def delete_item(text: str, kind: str, item_id: str) -> str:
    lines = text.splitlines(keepends=True)
    del lines[_locate(lines, kind, item_id)]
    return _check("".join(lines), kind, item_id, None)


def set_verified(text: str, kind: str, item_id: str, verified: str | None) -> str:
    """Return `text` with one item's `verified:` set to a date string or null."""
    if verified is not None:
        date.fromisoformat(verified)  # ValueError -> caller's 400
    return update_item(text, kind, item_id, {"verified": verified})


# ── File writes (locked read-modify-write) ─────────────────────
def _path() -> Path:
    path = tracker_path()
    if path is None:
        raise FileNotFoundError("finance/tracker.yml")
    return path


class MoneyStaleError(MoneyEditError):
    """The row changed in the file since the page showed it; nothing was written."""

    def __init__(self, current: dict):
        super().__init__("This row changed in finance/tracker.yml since Money loaded; showing the current figures.")
        self.current = current


def line_rev(line: str) -> str:
    return hashlib.sha1(line.rstrip("\r\n").encode()).hexdigest()[:12]


def _guard(text: str, kind: str, item_id: str, rev: str | None) -> None:
    """Refuse a write to a row whose line no longer matches what the page displayed."""
    if rev is None:
        return
    lines = text.splitlines(keepends=True)
    line = lines[_locate(lines, kind, item_id)]
    if line_rev(line) != rev:
        raise MoneyStaleError(_parse_line(line))


def write_verified(kind: str, item_id: str, verified: bool, today: date | None = None, rev: str | None = None) -> str | None:
    """Returns the stored date (or None)."""
    path = _path()
    value = (today or date.today()).isoformat() if verified else None
    with _FILE_WRITE_LOCK:
        text = path.read_text()
        _guard(text, kind, item_id, rev)
        _atomic_write(path, set_verified(text, kind, item_id, value))
    return value


def save_item(
    kind: str, item_id: str | None, raw: dict, verified: bool, today: date | None = None, rev: str | None = None
) -> str:
    """Add (item_id None) or update one item from form strings. Returns its id."""
    fields = clean_fields(kind, raw)
    path = _path()
    stamp = (today or date.today()).isoformat()
    with _FILE_WRITE_LOCK:
        text = path.read_text()
        if item_id is None:
            fields["verified"] = stamp if verified else None
            updated, item_id = add_item(text, kind, fields)
        else:
            _guard(text, kind, item_id, rev)
            lines = text.splitlines(keepends=True)
            current = _verified(_parse_line(lines[_locate(lines, kind, item_id)]).get("verified"))
            fields["verified"] = (current or stamp) if verified else None
            updated = update_item(text, kind, item_id, fields)
        _atomic_write(path, updated)
    return item_id


def remove_item(kind: str, item_id: str, rev: str | None = None) -> None:
    path = _path()
    with _FILE_WRITE_LOCK:
        text = path.read_text()
        _guard(text, kind, item_id, rev)
        _atomic_write(path, delete_item(text, kind, item_id))
