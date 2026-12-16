"""Money tab: totals come from the plan rows, and Verify rewrites exactly one line."""

from __future__ import annotations

import sys
from datetime import date
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import app as module  # noqa: E402
from core import config, money  # noqa: E402

TRACKER = """\
# keep me
income:
  status: "No income recorded."
  tax_set_aside_rate: 0.30
budget:
  month: "2026-11"
  status: draft
  plan:
    - {id: pay, flow: income, group: "Income", category: "Pay", amount: 2700, priority: "Must verify", verified: null, note: "n"}
    - {id: rent, flow: expense, group: "Housing", category: "Rent", amount: 1200, priority: "Essential", verified: "2026-11-20", note: "n"}
    - {id: food, flow: expense, group: "Housing", category: "Groceries", amount: 400, priority: "Essential", verified: null, note: "n"}
    - {id: card, flow: debt, group: "Debt repayment", category: "Card payment", amount: 3728, priority: "Review", verified: null, note: "n"}

# comment between lists
bills:
  - {id: rent, name: "Rent", typical: 1200, due_day: null, autopay: null, verified: null}

debts:
  - {id: card, name: "Card", balance: null, apr: null, minimum: null, draft_payment: 3728, due_day: null, verified: null, note: "n"}
"""


@pytest.fixture
def tracker(tmp_path, monkeypatch):
    path = tmp_path / "tracker.yml"
    path.write_text(TRACKER)
    monkeypatch.setattr(config, "MONEY_CANDIDATES", [path])
    return path


def test_view_totals_gap_and_sections(tracker):
    view = money.build_money_view()
    assert (view["income"], view["outflow"], view["gap"]) == (2700, 5328, -2628)
    housing, debt = view["sections"]
    assert (housing["name"], housing["planned"], housing["verified_count"]) == ("Housing", 1600, 1)
    assert housing["verified_pct"] == 75.0  # 1200 of 1600 verified
    assert view["income_pct"] == round(2700 / 5328 * 100, 3)
    assert (view["verified"], view["checkable"]) == (1, 6)


def test_set_verified_touches_one_line_in_the_named_list(tracker):
    text = tracker.read_text()
    updated = money.set_verified(text, "bills", "rent", "2026-11-24")
    changed = [(a, b) for a, b in zip(text.splitlines(), updated.splitlines()) if a != b]
    assert len(changed) == 1 and changed[0][1].startswith("  - {id: rent, name:")
    assert 'verified: "2026-11-24"' in changed[0][1]
    # same id in the plan list is untouched; undo restores the original text
    assert money.set_verified(updated, "bills", "rent", None) == text
    undone_plan = money.set_verified(text, "plan", "rent", None)
    assert "verified: null, note" in undone_plan.splitlines()[9]


@pytest.mark.parametrize("kind,item", [("plan", "missing"), ("debts", "rent"), ("nope", "card")])
def test_set_verified_refuses_unknown_items(tracker, kind, item):
    with pytest.raises(money.MoneyEditError):
        money.set_verified(tracker.read_text(), kind, item, "2026-11-24")


def test_verify_endpoint_writes_date_and_guards_csrf(tracker, monkeypatch):
    monkeypatch.setattr(money, "date", type("D", (), {"today": staticmethod(lambda: date(2026, 11, 24)), "fromisoformat": date.fromisoformat}))
    body = {"kind": "debts", "id": "card", "verified": True}
    with TestClient(module.app) as client:
        assert client.post("/api/money/verify", json=body).status_code == 403
        r = client.post("/api/money/verify", json=body, headers={"X-Requested-With": "XMLHttpRequest"})
        assert r.json() == {"ok": True, "verified": "2026-11-24"}
        bad = client.post("/api/money/verify", json={**body, "id": "ghost"}, headers={"X-Requested-With": "XMLHttpRequest"})
        assert bad.status_code == 400
    assert tracker.read_text().startswith("# keep me\n")
    assert money.build_money_view()["debts"][0]["verified"] == "2026-11-24"


XHR = {"X-Requested-With": "XMLHttpRequest"}
PLAN_FORM = {"category": "Rent", "amount": "$1,350", "group": "Housing", "flow": "expense", "priority": "Essential", "note": "New lease"}


def test_edit_rewrites_one_line_and_moves_the_totals(tracker):
    before = tracker.read_text().splitlines()
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": "plan", "id": "rent", "fields": PLAN_FORM, "verified": True})
        assert r.json() == {"ok": True, "id": "rent"}
        panel = client.get("/money/panel").text
    after = tracker.read_text().splitlines()
    changed = [b for a, b in zip(before, after) if a != b]
    # amount, note change; the existing verified date is kept, not restamped
    assert changed == ['    - {id: rent, flow: expense, group: "Housing", category: "Rent", amount: 1350, priority: "Essential", verified: "2026-11-20", note: "New lease"}']
    view = money.build_money_view()
    assert (view["outflow"], view["gap"]) == (5478, -2778)
    assert "$5,478" in panel and "Where the plan goes" in panel


def test_add_then_remove_returns_the_file_to_its_original_bytes(tracker):
    text = tracker.read_text()
    form = {"name": "Card", "draft_payment": "50", "balance": "1200.5", "apr": "24.99", "minimum": "", "due_day": "15", "note": ""}
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": "debts", "fields": form})
        assert r.json()["id"] == "card-2"  # unique within debts
        added = money.build_money_view()["debts"][-1]
        assert (added["balance"], added["apr"], added["minimum"], added["due_day"], added["verified"]) == (1200.5, 24.99, None, 15, None)
        client.post("/api/money/item", headers=XHR, json={"action": "delete", "kind": "debts", "id": "card-2"})
    assert tracker.read_text() == text


@pytest.mark.parametrize(
    "kind,fields,message",
    [
        ("plan", {**PLAN_FORM, "amount": "-5"}, "between 0"),
        ("plan", {**PLAN_FORM, "amount": ""}, "required"),
        ("plan", {**PLAN_FORM, "flow": "gift"}, "one of"),
        ("plan", {**PLAN_FORM, "note": "a\nb"}, "one line"),
        ("plan", {**PLAN_FORM, "verified": "x"}, "unknown field"),
        ("bills", {"name": "Gym", "typical": "50", "due_day": "32", "autopay": "yes"}, "between 0 and 31"),
        ("debts", {"name": "X", "draft_payment": "", "balance": "", "apr": "150", "minimum": "", "due_day": "", "note": ""}, "between 0 and 100"),
    ],
)
def test_invalid_input_is_refused_and_nothing_is_written(tracker, kind, fields, message):
    text = tracker.read_text()
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": kind, "id": "rent" if kind != "debts" else "card", "fields": fields})
    assert r.status_code == 400 and message in r.json()["error"]
    assert tracker.read_text() == text


def test_item_endpoint_needs_csrf_header(tracker):
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", json={"action": "delete", "kind": "plan", "id": "rent"})
    assert r.status_code == 403


def test_dashboard_defers_money_plan_to_panel_request(tracker, monkeypatch):
    monkeypatch.setattr(config, "MISSION_CONTROL_UPSTREAM", "http://127.0.0.1:1")
    monkeypatch.setattr(module.run_routes, "_warm_skill_catalog", lambda: None)
    with TestClient(module.app) as client:
        shell = client.get("/")
        panel = client.get("/money/panel")
    assert shell.status_code == 200 and 'id="page-money"' in shell.text
    assert "Where the plan goes" not in shell.text
    assert panel.status_code == 200 and "Where the plan goes" in panel.text
    assert "$5,328" in panel.text


def test_hand_written_lines_missing_keys_still_render(tmp_path, monkeypatch):
    path = tmp_path / "tracker.yml"
    path.write_text(
        'budget:\n  plan:\n    - {id: pay, flow: income, group: "Income", category: "Pay", amount: 5000}\n'
        '    - {id: rent, flow: expense, group: "Housing", category: "Rent", amount: 1200}\n'
        'bills:\n  - {id: x, name: "X"}\ndebts:\n  - {id: d, name: "D"}\n'
    )
    monkeypatch.setattr(config, "MONEY_CANDIDATES", [path])
    with TestClient(module.app) as client:
        r = client.get("/money/panel")
    assert r.status_code == 200
    assert "Surplus $3,800" in r.text and "Past income" not in r.text


SUBS = """\
  - {id: gpt, name: "ChatGPT Plus", typical: 20, due_day: 5, autopay: true, kind: ai, job: chat, verified: null}
  - {id: claude, name: "Claude Pro", typical: 20, due_day: 9, autopay: true, kind: ai, job: Chat, verified: null}
  - {id: drive, name: "Drive", typical: 2.99, due_day: null, autopay: null, kind: app, job: storage, verified: null}
"""


def test_tagged_bills_total_and_overlap_flag(tracker):
    tracker.write_text(tracker.read_text().replace("verified: null}\n\ndebts:", "verified: null}\n" + SUBS + "\ndebts:"))
    view = money.build_money_view()
    assert (view["subscriptions_total"], view["subscriptions_count"]) == (42.99, 3)
    assert view["subscription_overlaps"] == [{"kind": "ai", "job": "chat", "names": ["ChatGPT Plus", "Claude Pro"]}]
    rent = next(b for b in view["bills"] if b["id"] == "rent")
    assert rent["kind"] is None and "overlap" not in rent  # untagged bill: not counted, not flagged
    with TestClient(module.app) as client:
        panel = client.get("/money/panel").text
    assert "$42.99/mo" in panel and "Overlap: ChatGPT Plus, Claude Pro" in panel


def test_untagged_bill_edit_writes_no_kind_keys(tracker):
    before = tracker.read_text()
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": "bills", "id": "rent",
                        "fields": {"name": "Rent", "typical": "1200", "due_day": "", "autopay": "unknown"}})
        assert r.json() == {"ok": True, "id": "rent"}
    assert tracker.read_text() == before
    assert money.build_money_view()["subscriptions_count"] == 0


def _rev(kind, item_id):
    view = money.build_money_view()
    rows = view["bills"] if kind == "bills" else view["debts"] if kind == "debts" else [r for s in view["sections"] for r in s["rows"]] + view["income_rows"]
    return next(r["rev"] for r in rows if r["id"] == item_id)


def test_stale_save_and_verify_are_refused_and_leave_the_file_alone(tracker):
    rev = _rev("plan", "rent")
    # Another tab (or a hand edit) changes the rent line after this page loaded.
    tracker.write_text(tracker.read_text().replace("amount: 1200,", "amount: 1250,"))
    changed = tracker.read_text()
    with TestClient(module.app) as client:
        save = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": "plan", "id": "rent", "fields": PLAN_FORM, "rev": rev})
        verify = client.post("/api/money/verify", headers=XHR, json={"kind": "plan", "id": "rent", "verified": True, "rev": rev})
        delete = client.post("/api/money/item", headers=XHR, json={"action": "delete", "kind": "plan", "id": "rent", "rev": rev})
    assert [r.status_code for r in (save, verify, delete)] == [409, 409, 409]
    assert save.json()["current"]["amount"] == 1250 and save.json()["stale"] is True
    assert tracker.read_text() == changed  # byte-identical


def test_matching_rev_still_saves(tracker):
    rev = _rev("plan", "rent")
    with TestClient(module.app) as client:
        r = client.post("/api/money/item", headers=XHR, json={"action": "save", "kind": "plan", "id": "rent", "fields": PLAN_FORM, "rev": rev})
        assert r.json() == {"ok": True, "id": "rent"}
        fresh = _rev("plan", "rent")
        v = client.post("/api/money/verify", headers=XHR, json={"kind": "plan", "id": "rent", "verified": False, "rev": fresh})
    assert v.status_code == 200 and fresh != rev
