"""Triage inbox on Jev: the filing rules, the edit, and the failure paths."""

import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from scripts import triage_jev  # noqa: E402

TASKS = """# Tasks

_Last updated: 2026-11-06_

## Inbox

- [ ] setup jev
- [ ] rotate the router password

## Active

### DevOps block — automation builds (weekly)

- [ ] Seed the candidate list: pull 3 scriptable manual steps
- [ ] Build #1: pick the smallest one

### Debt plan (inventory not yet complete)

- [ ] List all debts: balance, APR, minimum payment

---

## Recurring (weekly, light)

- [ ] ~10-min review
"""


def reply(fits, section, confidence=0.9, probabilities=None, learning=0.1):
    """Synthetic TypeSafe response for offline filing tests."""
    return {
        "model": "jev-1.14",
        "answers": {
            "part_of_learning_program": {"type": "noul", "noul": learning},
            "fits_existing_section": {"type": "noul", "noul": fits},
            "best_section": {
                "type": "choice",
                "choice": section,
                "confidence": confidence,
                "probabilities": probabilities or {section: confidence},
            },
        },
        "usage": {"input_tokens": 120, "output_tokens": 12},
    }


# ── Reading the file ─────────────────────────────────────────────────────────


def test_inbox_lines_are_unchecked_items_inside_the_inbox_section_only():
    lines = TASKS.split("\n")
    found = [triage_jev.item_text(lines[i]) for i in triage_jev.inbox_lines(lines)]
    assert found == ["setup jev", "rotate the router password"]


def test_destinations_are_third_level_headings_only():
    sections = triage_jev.destinations(TASKS.split("\n"))
    assert [s["name"] for s in sections] == [
        "devops_block_automation_builds_weekly",
        "debt_plan_inventory_not_yet_complete",
    ]
    assert sections[0]["heading"] == "DevOps block — automation builds (weekly)"
    # Nothing from inside a section travels in the state.
    assert set(sections[0]) == {"name", "heading"}
    assert "~10-min review" not in [s["heading"] for s in sections]


def test_descriptive_names_of_duplicate_headings_stay_unique():
    text = "\n".join(["### Same heading", "- [ ] one", "### Same heading", "- [ ] four"])
    sections = triage_jev.destinations(text.split("\n"))
    assert [s["name"] for s in sections] == ["same_heading", "same_heading_2"]


# ── The questions ────────────────────────────────────────────────────────────


def test_payload_names_every_section_and_carries_the_item():
    sections = triage_jev.destinations(TASKS.split("\n"))
    payload = triage_jev.build_payload("setup jev", sections)
    assert payload["model"] == triage_jev.MODEL
    assert payload["state"]["item_to_file"] == {"text": "setup jev"}
    questions = payload["questions"]
    assert questions["fits_existing_section"]["type"] == "noul"
    # The null case is asked separately: a Choice always picks something.
    assert questions["best_section"]["type"] == "choice"
    assert set(questions["best_section"]["criteria"]) == {s["name"] for s in sections}
    for section in sections:
        assert section["heading"] in questions["best_section"]["criteria"][section["name"]]


# ── The truth table ──────────────────────────────────────────────────────────


def test_confident_yes_files_the_item():
    verdict, details = triage_jev.decide(reply(0.93, "debt_plan_inventory_not_yet_complete"))
    assert verdict == "file"
    assert details["section"] == "debt_plan_inventory_not_yet_complete"


def test_no_matching_section_holds_the_item():
    verdict, details = triage_jev.decide(reply(0.12, "debt_plan_inventory_not_yet_complete"))
    assert verdict == "hold"
    assert "no existing section" in details["reason"]


def test_unsettled_noul_holds_the_item():
    verdict, details = triage_jev.decide(reply(0.55, "debt_plan_inventory_not_yet_complete"))
    assert verdict == "hold"
    assert "unsettled" in details["reason"]


def test_split_sections_hold_the_item():
    verdict, details = triage_jev.decide(
        reply(
            0.95,
            "debt_plan_inventory_not_yet_complete",
            confidence=0.41,
            probabilities={
                "debt_plan_inventory_not_yet_complete": 0.41,
                "devops_block_automation_builds_weekly": 0.39,
            },
        )
    )
    assert verdict == "hold"
    assert "split" in details["reason"]
    assert "debt_plan" in details["reason"] and "devops_block" in details["reason"]


# ── Recorded live answers ────────────────────────────────────────────────────


def test_thresholds_hold_against_recorded_live_answers():
    """Replay real jev-latest output; these are the cases the rules were read against."""
    fixture = json.loads(
        (Path(__file__).parent / "fixtures" / "jev_triage_rehearsal.json").read_text(
            encoding="utf-8"
        )
    )
    expected = {
        "Add the two credit card balances and their APRs to the debt spreadsheet": (
            "file",
            "debt_plan_inventory_not_yet_complete",
        ),
        # Automation work, but also documentation the Playbook block owns: held.
        "Write a tutorial-format guide for the robocopy backup script I built": ("hold", ""),
        "Renew the passport before it expires in April": ("hold", ""),
        "Sort out the printer situation": ("hold", ""),
    }
    assert {case["item"] for case in fixture["cases"]} == set(expected)
    for case in fixture["cases"]:
        # Historical answers predate the learning question. Replay the non-learning branch.
        case["answer"]["answers"]["part_of_learning_program"] = {"type": "noul", "noul": 0.1}
        verdict, details = triage_jev.decide(case["answer"])
        want_verdict, want_section = expected[case["item"]]
        assert verdict == want_verdict, case["item"]
        if want_section:
            assert details["section"] == want_section
        else:
            assert details["reason"]


# ── The edit ─────────────────────────────────────────────────────────────────


def test_move_appends_to_the_section_and_keeps_every_other_line():
    moves = [("- [ ] setup jev", "Debt plan (inventory not yet complete)")]
    result = triage_jev.apply_moves(TASKS, moves)
    assert result == TASKS.replace(
        "- [ ] setup jev\n", ""
    ).replace(
        "- [ ] List all debts: balance, APR, minimum payment",
        "- [ ] List all debts: balance, APR, minimum payment\n- [ ] setup jev",
    )
    assert result.count("- [ ] setup jev") == 1


def test_empty_inbox_keeps_its_heading():
    text = "## Inbox\n\n- [ ] only item\n\n## Active\n\n### Somewhere\n\n- [ ] existing\n"
    result = triage_jev.apply_moves(text, [("- [ ] only item", "Somewhere")])
    assert "## Inbox\n\n## Active" in result
    assert "- [ ] existing\n- [ ] only item" in result


def test_section_of_prose_gets_a_separated_task_line():
    text = "## Inbox\n\n- [ ] a task\n\n## Active\n\n### Prose only\n\nSome words about it.\n\n## Next\n"
    result = triage_jev.apply_moves(text, [("- [ ] a task", "Prose only")])
    assert "Some words about it.\n\n- [ ] a task\n\n## Next" in result


# ── Running it ───────────────────────────────────────────────────────────────


@pytest.fixture
def tasks_file(tmp_path, monkeypatch):
    path = tmp_path / "TASKS.md"
    path.write_text(TASKS, encoding="utf-8")
    monkeypatch.setattr(triage_jev, "TASKS_FILE", path)
    monkeypatch.setattr(triage_jev, "JOURNAL_FILE", tmp_path / "triage-moves.json")
    return path


def test_missing_key_fails_without_touching_the_file(tasks_file, capsys):
    def no_key(payload):
        raise RuntimeError("TYPESAFE_API_KEY is not set; no model call was made")

    assert triage_jev.main([], client=no_key) == 3
    assert tasks_file.read_text(encoding="utf-8") == TASKS
    assert "TYPESAFE_API_KEY" in capsys.readouterr().err


def test_api_failure_never_reads_as_no_section_fits(tasks_file, capsys):
    def broken(payload):
        raise RuntimeError("TypeSafe returned HTTP 500: boom")

    out = triage_jev.main([], client=broken)
    captured = capsys.readouterr()
    assert out == 3
    assert "stays in Inbox" not in captured.out
    assert "HTTP 500" in captured.err
    assert tasks_file.read_text(encoding="utf-8") == TASKS


def test_confident_run_files_and_reports_the_destination(tasks_file, capsys):
    def client(payload):
        item = payload["state"]["item_to_file"]["text"]
        if item == "setup jev":
            return reply(0.91, "devops_block_automation_builds_weekly")
        return reply(0.2, "debt_plan_inventory_not_yet_complete")

    assert triage_jev.main([], client=client) == 0
    result = tasks_file.read_text(encoding="utf-8")
    assert "- [ ] Build #1: pick the smallest one\n- [ ] setup jev" in result
    # The held item kept its exact place and wording.
    assert "## Inbox\n\n- [ ] rotate the router password" in result
    out = capsys.readouterr().out
    assert "setup jev\n    -> DevOps block — automation builds (weekly)" in out
    assert "rotate the router password\n    -> stays in Inbox" in out


def test_dry_run_calls_jev_and_writes_nothing(tasks_file, capsys):
    def client(payload):
        return reply(0.91, "devops_block_automation_builds_weekly")

    assert triage_jev.main(["--dry-run"], client=client) == 0
    assert tasks_file.read_text(encoding="utf-8") == TASKS
    assert "would move" in capsys.readouterr().out


def test_payload_mode_prints_the_request_without_calling(tasks_file, capsys):
    def client(payload):  # pragma: no cover - must not be reached
        raise AssertionError("no call expected")

    assert triage_jev.main(["--payload"], client=client) == 0
    printed = capsys.readouterr().out
    assert '"model": "jev-latest"' in printed
    assert "setup jev" in printed


def test_empty_inbox_exits_cleanly(tasks_file, capsys):
    tasks_file.write_text("# Tasks\n\n## Inbox\n\n## Active\n", encoding="utf-8")

    def client(payload):  # pragma: no cover - must not be reached
        raise AssertionError("no call expected")

    assert triage_jev.main([], client=client) == 0
    assert "Inbox is empty" in capsys.readouterr().out


# ── Undo one move ────────────────────────────────────────────────────────────


def _file(tasks_file, section="devops_block_automation_builds_weekly", learning=0.1):
    """File the first Inbox item (the second stays put) and return its journal record."""
    def client(payload):
        if payload["state"]["item_to_file"]["text"].startswith("rotate the router"):
            return reply(0.2, section)
        return reply(0.91, section, learning=learning)

    assert triage_jev.main([], client=client) == 0
    records = json.loads(triage_jev.JOURNAL_FILE.read_text(encoding="utf-8"))
    assert len(records) == 1
    return records[0]


def test_undo_restores_the_item_and_removes_only_the_filed_line(tasks_file):
    record = _file(tasks_file)
    assert record["inbox_line"] == "- [ ] setup jev"
    assert record["filed_line"] == "- [ ] setup jev" and record["priority_added"] is False
    # Work continues between filing and undo: an unrelated task is added by hand.
    tasks_file.write_text(
        tasks_file.read_text(encoding="utf-8").replace(
            "- [ ] List all debts: balance, APR, minimum payment",
            "- [ ] List all debts: balance, APR, minimum payment\n- [ ] Confirm the December rent split",
        ),
        encoding="utf-8",
    )
    edited = tasks_file.read_text(encoding="utf-8")
    assert triage_jev.main(["--undo", record["id"]]) == 0
    result = tasks_file.read_text(encoding="utf-8")
    assert "- [ ] Confirm the December rent split" in result
    assert "- [ ] Build #1: pick the smallest one\n- [ ] setup jev" in edited
    assert "- [ ] Build #1: pick the smallest one\n- [ ] setup jev" not in result
    assert "## Inbox\n\n- [ ] setup jev\n- [ ] rotate the router password" in result
    assert json.loads(triage_jev.JOURNAL_FILE.read_text(encoding="utf-8"))[0]["undone_at"]
    # An already undid move cannot be applied twice.
    assert triage_jev.main(["--undo", record["id"]]) == 1
    assert tasks_file.read_text(encoding="utf-8") == result


def test_undo_removes_only_the_priority_marker_triage_added(tasks_file):
    tasks_file.write_text(
        TASKS.replace("setup jev", "Finish the Python primer exercises")
        + "\n### AWS recertification\n",
        encoding="utf-8",
    )
    record = _file(tasks_file, "aws_recertification", learning=0.9)
    assert record["filed_line"] == "- [ ] **Priority:** Finish the Python primer exercises"
    assert record["priority_added"] is True
    assert triage_jev.main(["--undo"]) == 0  # newest move when no id is given
    result = tasks_file.read_text(encoding="utf-8")
    assert "- [ ] **Priority:** Finish the Python primer exercises" not in result
    assert "## Inbox\n\n- [ ] Finish the Python primer exercises" in result
    assert "### AWS recertification\n" in result  # the empty section stays


def test_undo_keeps_a_priority_marker_the_item_already_had(tasks_file):
    tasks_file.write_text(
        TASKS.replace("setup jev", "**Priority:** setup jev"), encoding="utf-8"
    )
    record = _file(tasks_file)
    assert record["priority_added"] is False
    assert triage_jev.main(["--undo"]) == 0
    assert "## Inbox\n\n- [ ] **Priority:** setup jev" in tasks_file.read_text(encoding="utf-8")


def test_undo_refuses_a_changed_filed_line_and_writes_nothing(tasks_file, capsys):
    record = _file(tasks_file)
    # Someone edits the filed wording after triage; undo must not guess.
    tasks_file.write_text(
        tasks_file.read_text(encoding="utf-8").replace(
            "- [ ] setup jev", "- [ ] setup jev and the TypeSafe key"
        ),
        encoding="utf-8",
    )
    changed = tasks_file.read_text(encoding="utf-8")
    assert triage_jev.main(["--undo", record["id"]]) == 1
    err = capsys.readouterr().err
    assert "changed" in err and "recorded: - [ ] setup jev" in err
    assert "current:  - [ ] setup jev and the TypeSafe key" in err
    assert tasks_file.read_text(encoding="utf-8") == changed


def test_undo_refuses_when_two_identical_lines_match(tasks_file, capsys):
    record = _file(tasks_file)
    # A hand edit adds the same task under the same section: which one is triage's?
    tasks_file.write_text(
        tasks_file.read_text(encoding="utf-8").replace(
            "- [ ] Build #1: pick the smallest one\n- [ ] setup jev",
            "- [ ] Build #1: pick the smallest one\n- [ ] setup jev\n- [ ] setup jev",
        ),
        encoding="utf-8",
    )
    twice = tasks_file.read_text(encoding="utf-8")
    assert triage_jev.main(["--undo", record["id"]]) == 1
    assert "ambiguous" in capsys.readouterr().err
    assert tasks_file.read_text(encoding="utf-8") == twice


def test_undo_of_an_unknown_move_is_refused(tasks_file, capsys):
    assert triage_jev.main(["--undo", "nope"]) == 1
    assert "No recorded triage move" in capsys.readouterr().err
    assert tasks_file.read_text(encoding="utf-8") == TASKS


def test_learning_track_files_priority_without_rewriting_index(tasks_file, capsys):
    index = tasks_file.with_name("LEARNING.md")
    catalogue = "## Courses\n| Path | Track |\n| --- | --- |\n| `private/path` | Python primer: private course details |\n"
    index.write_text(catalogue)
    tasks_file.write_text(TASKS.replace("setup jev", "Finish the Python primer exercises")
                          + "\n### AWS recertification\n\n### Job-search skills\n")
    assert triage_jev.main(["--payload"]) == 0
    printed = capsys.readouterr().out
    assert '"part_of_learning_program"' in printed and "Python primer" in printed
    assert "private/path" not in printed and "private course details" not in printed
    def client(payload):
        if payload["state"]["item_to_file"]["text"] == "Finish the Python primer exercises":
            return reply(.95, "track_python_primer", learning=.7)
        return reply(.9, "devops_block_automation_builds_weekly", learning=.3)
    assert triage_jev.main([], client=client) == 0
    result = tasks_file.read_text()
    assert "### Job-search skills\n\n- [ ] **Priority:** Finish the Python primer exercises" in result
    assert "- [ ] Build #1: pick the smallest one\n- [ ] rotate the router password" in result
    assert index.read_text() == catalogue


@pytest.mark.parametrize(("learning", "section"), [
    (.5, "aws_recertification"), (.9, "debt"), (.1, "aws_recertification"),
])
def test_uncertain_or_conflicting_learning_answer_holds(learning, section):
    verdict, _ = triage_jev.decide(reply(.9, section, learning=learning), frozenset({"aws_recertification"}))
    assert verdict == "hold"
