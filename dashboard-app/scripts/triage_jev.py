#!/usr/bin/env python3
"""Triage the TASKS.md Inbox with Jev, filing each item under a section.

Jev judges section fit and learning-program membership. Code files confident
matches in TASKS.md, keeping the original wording and marking learning items
as priority. LEARNING.md is a read-only index, never a task destination file.

    python3 dashboard-app/scripts/triage_jev.py            # file items, edit TASKS.md
    python3 dashboard-app/scripts/triage_jev.py --dry-run  # call Jev, print, no write
    python3 dashboard-app/scripts/triage_jev.py --payload  # print the request, no call
    python3 dashboard-app/scripts/triage_jev.py --undo     # reverse the newest move
    python3 dashboard-app/scripts/triage_jev.py --undo ID  # reverse one recorded move

Each filed move is recorded in runs/triage-moves.json (its exact Inbox line,
the line written, the destination and whether triage added the priority marker).
Undo re-inserts that one Inbox line and removes exactly the line triage wrote;
it refuses, showing the difference, when that line changed or matches twice.

Exit codes: 0 filed, nothing to do or undone; 1 undo refused; 2 not configured;
3 API failure. A failure never writes TASKS.md and never reads as "no section fits".
"""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path
from uuid import uuid4

WORKSPACE = Path(__file__).resolve().parents[2]
DASHBOARD = Path(__file__).resolve().parents[1]
if str(DASHBOARD) not in sys.path:  # the runner starts this from the workspace root
    sys.path.insert(0, str(DASHBOARD))

from core.store import _FILE_WRITE_LOCK, _atomic_write  # noqa: E402

TASKS_FILE = WORKSPACE / "TASKS.md"
# One record per filed move, enough to re-insert the exact Inbox line and drop
# the exact line triage wrote. Operational history, not a backup of TASKS.md.
JOURNAL_FILE = DASHBOARD / "runs" / "triage-moves.json"

API_URL = "https://api.typesafe.ai/v1/systemone"
API_KEY_ENV = "TYPESAFE_API_KEY"
MODEL = "jev-latest"

# A Noul's probability of yes. 0.7/0.3 are the starting pair from the TypeSafe
# guidance: above 0.7 reads as yes, below 0.3 as no, and the band between means
# the state does not settle it, which gets its own row in the truth table.
NOUL_YES = 0.7
NOUL_NO = 0.3
# A Choice's top probability below this means the sections split the answer, so
# code holds the item rather than picking the plurality winner.
CHOICE_MIN = 0.5

HEADING_RE = re.compile(r"^(#{2,3})\s+(.*?)\s*$")
CHECKBOX_RE = re.compile(r"^\s*-\s*\[[ xX]\]\s+(.*?)\s*$")
UNCHECKED_RE = re.compile(r"^\s*-\s*\[ \]\s+")


# ── Reading TASKS.md ─────────────────────────────────────────────────────────


def section_end(lines: list[str], start: int) -> int:
    """Index of the line that closes the section opened at `start`.

    Any level-2 or level-3 heading, or a `---` divider, closes a section.
    """
    for j in range(start + 1, len(lines)):
        stripped = lines[j].strip()
        if stripped == "---" or HEADING_RE.match(lines[j]):
            return j
    return len(lines)


def find_heading(lines: list[str], heading: str, level: int) -> int:
    """Index of an exact `#* heading` line; -1 when TASKS.md has no such line."""
    want = f"{'#' * level} {heading}"
    for i, line in enumerate(lines):
        if line.rstrip() == want:
            return i
    return -1


def item_text(line: str) -> str:
    """The task text of a checkbox line, with its checkbox stripped."""
    match = CHECKBOX_RE.match(line)
    return match.group(1) if match else line.strip()


def inbox_lines(lines: list[str]) -> list[int]:
    """Line indexes of the unchecked items inside the '## Inbox' section."""
    start = find_heading(lines, "Inbox", 2)
    if start < 0:
        return []
    end = section_end(lines, start)
    return [i for i in range(start + 1, end) if UNCHECKED_RE.match(lines[i])]


def slug(text: str) -> str:
    """A content-describing option name derived from a heading.

    Option names are sent to the model, so they carry the heading's words
    rather than a position: `security_pstools_secrets_exposure`.
    """
    asciiish = "".join(ch if ch.isascii() else " " for ch in text).lower()
    words = re.findall(r"[a-z0-9]+", asciiish)
    return "_".join(words)[:48].strip("_") or "section"


PROGRAM_HEADINGS = {"AWS recertification", "Job-search skills"}
PRIORITY = "**Priority:** "


def learning_topics(index: str) -> list[str]:
    """Read track labels, not paths, linked documents, or personal academic records."""
    topics = []
    section = ""
    for line in index.splitlines():
        if line.startswith("## "):
            section = line[3:].strip()
        elif section in {"Study & Certification Plans", "Courses"} and line.startswith("|"):
            cells = line.strip("| ").split("|")
            if len(cells) != 2:
                continue
            track = cells[1].strip()
            if track == "Track" or not any(c.isalpha() for c in track) or "superseded" in track.lower():
                continue
            label = re.split(r": |, | — |\. ", track, maxsplit=1)[0].strip()
            if label and "`" not in label:
                topics.append(label)
    return list(dict.fromkeys(topics))


def destinations(lines: list[str], topics: tuple[str, ...] | list[str] = ()) -> list[dict]:
    """Every level-3 section, as its heading only.

    Heading text is what a person triaging would read, and it is the part of
    TASKS.md that carries no credentials and no employer-private detail. The
    items already filed under a heading, and the prose around them, are
    deliberately not sent: this file holds a secrets exposure and employer
    tasking, and none of it is needed to judge where an item goes.
    """
    out: list[dict] = []
    seen: dict[str, int] = {}
    for line in lines:
        match = HEADING_RE.match(line)
        if not match or match.group(1) != "###":
            continue
        heading = match.group(2).strip()
        name = slug(heading)
        seen[name] = seen.get(name, 0) + 1
        if seen[name] > 1:  # duplicate headings must stay distinct options
            name = f"{name}_{seen[name]}"
        out.append({"name": name, "heading": heading})
    # The learning index describes tracks; their actionable tasks live in TASKS.md.
    if any(s["heading"] == "Job-search skills" for s in out):
        for topic in topics:
            base = "track_" + slug(topic)
            name = base
            while name in seen:
                name += "_2"
            seen[name] = 1
            out.append({"name": name, "heading": "Job-search skills", "topic": topic})
    return out


# ── The questions ────────────────────────────────────────────────────────────


def build_payload(text: str, sections: list[dict]) -> dict:
    """One request per item: Jev never sees items it is not judging."""
    criteria = {s["name"]: s.get("topic", s["heading"]) for s in sections}
    return {
        "model": MODEL,
        "state": {
            "task_file": (
                "TASKS.md, a personal task list. Its 'Inbox' section holds "
                "captured items that have not been filed under a section yet."
            ),
            "item_to_file": {"text": text},
            "destinations": sections,
            "learning_programs": [criteria[s["name"]] for s in sections if s["heading"] in PROGRAM_HEADINGS],
        },
        "questions": {
            "part_of_learning_program": {
                "type": "noul",
                "instructions": "Does `item_to_file.text` describe study or practice for a program listed in `learning_programs`?",
                "criteria": {"true": "The work advances a listed learning program.",
                             "false": "The task is ordinary work, even if it uses a skill taught in a program."},
            },
            "fits_existing_section": {
                "type": "noul",
                "instructions": (
                    "Does one of the sections in `destinations` cover the work "
                    "described in `item_to_file.text`?"
                ),
                "criteria": {
                    "true": (
                        "One of the sections in `destinations` is where this task "
                        "would be worked on."
                    ),
                    "false": (
                        "None of the sections in `destinations` is about this work; "
                        "it would need a section that does not exist yet."
                    ),
                },
            },
            "best_section": {
                "type": "choice",
                "instructions": (
                    "Which section in `destinations` is the closest home for "
                    "`item_to_file.text`?"
                ),
                "criteria": criteria,
            },
        },
    }


def closest(choice: dict, count: int = 2) -> str:
    """The strongest options and their probabilities, for the run log."""
    ranked = sorted(choice["probabilities"].items(), key=lambda kv: kv[1], reverse=True)
    return " vs ".join(f"{name} {prob:.2f}" for name, prob in ranked[:count])


def decide(answer: dict, learning_options: frozenset[str] = frozenset()) -> tuple[str, dict]:
    """The truth table, in code. Returns (verdict, details).

    verdict is "file" with details["section"] naming the option, or "hold"
    with details["reason"] saying which question did not settle it.
    """
    fits = answer["answers"]["fits_existing_section"]["noul"]
    choice = answer["answers"]["best_section"]
    details = {
        "fits": fits,
        "section": choice["choice"],
        "confidence": choice["confidence"],
        "probabilities": choice["probabilities"],
        "closest": closest(choice),
    }
    if fits <= NOUL_NO:
        details["reason"] = "no existing section covers it"
        return "hold", details
    if fits < NOUL_YES:
        details["reason"] = (
            f"unsettled whether a section fits (noul {fits:.2f}); "
            f"closest: {details['closest']}"
        )
        return "hold", details
    if choice["confidence"] < CHOICE_MIN:
        details["reason"] = f"sections split ({details['closest']})"
        return "hold", details
    learning = answer["answers"]["part_of_learning_program"]["noul"]
    if NOUL_NO < learning < NOUL_YES:
        details["reason"] = "unsettled whether the item belongs to a learning program"
        return "hold", details
    details["priority"] = learning >= NOUL_YES
    if details["priority"] != (choice["choice"] in learning_options):
        details["reason"] = "learning-program judgment and destination disagree"
        return "hold", details
    return "file", details


# ── Editing TASKS.md ─────────────────────────────────────────────────────────


def filed_line(line: str, priority: bool) -> str:
    """The line as written under its section: the same words, plus a marker triage added."""
    if priority and not item_text(line).startswith(PRIORITY):
        return UNCHECKED_RE.sub(lambda m: m.group() + PRIORITY, line, count=1)
    return line


def insert_under_heading(lines: list[str], heading: str, line: str, level: int) -> bool:
    """Append one task line at the end of a section; False when the heading is gone."""
    start = find_heading(lines, heading, level)
    if start < 0:
        return False
    end = section_end(lines, start)
    last = start
    for j in range(start + 1, end):
        if lines[j].strip():
            last = j
    if CHECKBOX_RE.match(lines[last]):
        lines.insert(last + 1, line)
    else:  # after prose: new task list, separated by one blank line
        lines[last + 1 : last + 1] = ["", line]
    return True


def apply_moves(text: str, moves: list[tuple[str, str]], priority_lines: frozenset[str] = frozenset()) -> str:
    """Remove each moved line from Inbox and append it to its section.

    Lines are edited in place, so every other character of TASKS.md — prose,
    comments, checked items, blank lines — is left exactly as it was. The
    '## Inbox' heading survives an empty Inbox.
    """
    lines = text.split("\n")
    moved = {line for line, _ in moves}
    pending = {i for i in inbox_lines(lines) if lines[i] in moved}
    # Drop each moved line, and one of the blanks it leaves behind when it was
    # the only content between two blank lines (an emptied Inbox would
    # otherwise gain a third newline).
    kept: list[str] = []
    index = 0
    while index < len(lines):
        if index in pending:
            if (
                kept
                and not kept[-1].strip()
                and index + 1 < len(lines)
                and not lines[index + 1].strip()
            ):
                index += 1
            index += 1
            continue
        kept.append(lines[index])
        index += 1
    lines = kept

    for line, heading in moves:
        insert_under_heading(lines, heading, filed_line(line, line in priority_lines), 3)
    return "\n".join(lines)


# ── Undo one move ────────────────────────────────────────────────────────────


def _identity(line: str) -> str:
    """Task wording without the checkbox or a leading priority marker."""
    return re.sub(r"^\*\*Priority:\*\*\s*", "", item_text(line)).strip()


def journal(path: Path | None = None) -> list[dict]:
    """Recorded moves, oldest first; a missing or unreadable journal is empty."""
    try:
        data = json.loads((path or JOURNAL_FILE).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return []
    return [e for e in data if isinstance(e, dict)] if isinstance(data, list) else []


def save_journal(entries: list[dict], path: Path | None = None) -> None:
    target = path or JOURNAL_FILE
    target.parent.mkdir(parents=True, exist_ok=True)
    _atomic_write(target, json.dumps(entries, ensure_ascii=False, indent=2) + "\n")


def move_record(line: str, heading: str, priority: bool, at: str = "", after: str = "") -> dict:
    """What undo needs: the exact Inbox line, the exact written line, and where."""
    written = filed_line(line, priority)
    return {
        "id": uuid4().hex[:8],
        "at": at or datetime.now().astimezone().isoformat(timespec="seconds"),
        "heading": heading,
        "inbox_line": line,
        "inbox_after": after,  # the Inbox item it followed, to restore its place
        "filed_line": written,
        "priority_added": written != line,
        "undone_at": None,
    }


def insert_into_inbox(lines: list[str], after: str, line: str) -> bool:
    """Re-insert one item where it was: after its old neighbour, else at the top of Inbox."""
    start = find_heading(lines, "Inbox", 2)
    if start < 0:
        return False
    end = section_end(lines, start)
    if after:
        hits = [i for i in range(start + 1, end) if lines[i] == after]
        if len(hits) == 1:
            lines.insert(hits[0] + 1, line)
            return True
    first = next((i for i in range(start + 1, end) if CHECKBOX_RE.match(lines[i])), None)
    if first is not None:
        lines.insert(first, line)
        return True
    return insert_under_heading(lines, "Inbox", line, 2)


def reverse_move(text: str, record: dict) -> tuple[str | None, str, list[str]]:
    """Reverse one recorded move; (new text or None, message, difference lines).

    Only the line triage wrote is removed and only the recorded Inbox line is
    re-inserted. A filed line that changed, vanished or matches more than once
    refuses with the difference; TASKS.md is never restored from an old copy.
    """
    lines = text.split("\n")
    heading = str(record.get("heading") or "")
    filed = str(record.get("filed_line") or "")
    inbox = str(record.get("inbox_line") or "")
    if not (heading and filed and inbox):
        return None, "this record is incomplete; nothing was changed.", []
    start = find_heading(lines, heading, 3)
    if start < 0:
        return None, f'section "{heading}" is no longer in TASKS.md; nothing was changed.', [f"recorded: {filed}"]
    if find_heading(lines, "Inbox", 2) < 0:
        return None, "TASKS.md has no Inbox section; nothing was changed.", [f"recorded: {filed}"]
    end = section_end(lines, start)
    hits = [i for i in range(start + 1, end) if lines[i] == filed]
    if len(hits) > 1:
        return (
            None,
            f'{len(hits)} identical copies sit under "{heading}"; which one triage moved is ambiguous.',
            [f"recorded: {filed}"],
        )
    if not hits:
        # One line that still carries the same words (possibly reworded around them)
        # is shown as the difference; more than one is not identified at all.
        same = [
            lines[i]
            for i in range(start + 1, end)
            if CHECKBOX_RE.match(lines[i]) and _identity(filed) in _identity(lines[i])
        ]
        detail = [f"recorded: {filed}"]
        if len(same) == 1:
            detail.append(f"current:  {same[0]}")
            return None, f'the filed line changed under "{heading}"; nothing was changed.', detail
        return None, f'the filed line is no longer under "{heading}"; nothing was changed.', detail

    index = hits[0]
    del lines[index]
    # A task list triage started after prose also loses the blank line before it.
    if (
        index > 0
        and index < len(lines)
        and not lines[index - 1].strip()
        and (not lines[index].strip() or HEADING_RE.match(lines[index]) or lines[index].strip() == "---")
    ):
        del lines[index - 1]
    if not insert_into_inbox(lines, str(record.get("inbox_after") or ""), inbox):
        return None, "the Inbox section could not take the item back; nothing was changed.", [f"recorded: {filed}"]
    return "\n".join(lines), f'restored "{_identity(inbox)}" to Inbox and removed it from "{heading}".', []


def undo(choice: str = "") -> int:
    """Reverse the newest recorded move (or the one named by id); prints the result."""
    entries = journal()
    pending = [e for e in entries if not e.get("undone_at")]
    if choice:
        record = next((e for e in entries if e.get("id") == choice), None)
        if record is None:
            print(f"No recorded triage move with id {choice}.", file=sys.stderr)
            return 1
        if record.get("undone_at"):
            print(f"Move {choice} was already undone at {record['undone_at']}.", file=sys.stderr)
            return 1
    else:
        if not pending:
            print("No filed triage move is recorded; nothing to undo.", file=sys.stderr)
            return 1
        record = pending[-1]
    with _FILE_WRITE_LOCK:
        text = TASKS_FILE.read_text(encoding="utf-8")
        updated, message, difference = reverse_move(text, record)
        if updated is None:
            print(f"Undo refused: {message}", file=sys.stderr)
            for line in difference:
                print(f"  {line}", file=sys.stderr)
            print("TASKS.md is unchanged.", file=sys.stderr)
            return 1
        _atomic_write(TASKS_FILE, updated)
        record["undone_at"] = datetime.now().astimezone().isoformat(timespec="seconds")
        save_journal(entries)
    print(f"Undid move {record['id']}: {message}")
    return 0


# ── Jev ──────────────────────────────────────────────────────────────────────


def post_systemone(payload: dict) -> dict:
    """POST one request to TypeSafe. Raises RuntimeError on any failure."""
    key = os.environ.get(API_KEY_ENV)
    if not key:
        raise RuntimeError(f"{API_KEY_ENV} is not set; no model call was made")
    request = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {key}",
            "Content-Type": "application/json",
            # Text-only requests stay out of the image/long-context zones.
        },
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=60) as resp:
            return json.loads(resp.read().decode("utf-8"))
    except urllib.error.HTTPError as exc:
        detail = exc.read().decode("utf-8", "replace")[:500]
        raise RuntimeError(f"TypeSafe returned HTTP {exc.code}: {detail}") from exc
    except urllib.error.URLError as exc:
        raise RuntimeError(f"TypeSafe request failed: {exc.reason}") from exc
    except ValueError as exc:
        raise RuntimeError(f"TypeSafe returned a non-JSON body: {exc}") from exc


# ── Entry point ──────────────────────────────────────────────────────────────


def main(argv: list[str] | None = None, client=post_systemone) -> int:
    parser = argparse.ArgumentParser(description="File the TASKS.md Inbox with Jev.")
    parser.add_argument("--dry-run", action="store_true", help="call Jev, write nothing")
    parser.add_argument("--payload", action="store_true", help="print requests, no call")
    parser.add_argument(
        "--undo",
        nargs="?",
        const="",
        default=None,
        metavar="MOVE_ID",
        help="reverse one recorded move (newest when no id is given); no model call",
    )
    args = parser.parse_args(argv)
    if args.undo is not None:
        return undo(args.undo)

    text = TASKS_FILE.read_text(encoding="utf-8")
    lines = text.split("\n")
    try:
        topics = learning_topics(TASKS_FILE.with_name("LEARNING.md").read_text(encoding="utf-8"))
    except FileNotFoundError:
        topics = []
    sections = destinations(lines, topics)
    by_name = {s["name"]: s for s in sections}
    learning_options = frozenset(s["name"] for s in sections if s["heading"] in PROGRAM_HEADINGS)
    priority_lines = set()
    items = [item_text(lines[i]) for i in inbox_lines(lines)]
    item_lines = [lines[i] for i in inbox_lines(lines)]

    print(f"Triage inbox — {MODEL} over {len(sections)} sections")
    if not items:
        print("Inbox is empty; nothing to file.")
        return 0
    print(
        f"Inbox: {len(items)} unchecked item(s). Sent to TypeSafe: each item's "
        "text, section headings and learning track labels only — no section contents.\n"
    )

    moves: list[tuple[str, str]] = []
    verdicts: list[tuple[str, str, dict]] = []
    errors: list[str] = []

    for line, item in zip(item_lines, items):
        payload = build_payload(item, sections)
        if args.payload:
            print(json.dumps(payload, indent=2, ensure_ascii=False))
            continue
        try:
            answer = client(payload)
        except RuntimeError as exc:
            errors.append(f"{item}: {exc}")
            continue
        try:
            verdict, details = decide(answer, learning_options)
            if verdict == "file":
                heading = by_name[details["section"]]["heading"]
        except (KeyError, TypeError) as exc:
            errors.append(f"{item}: unusable answer ({exc})")
            continue
        if verdict == "file":
            if details["priority"]:
                priority_lines.add(line)
            moves.append((line, heading))
            verdicts.append((item, heading, details))
        else:
            verdicts.append((item, "", details))

    if args.payload:
        return 0

    if errors:
        # An API failure is reported as a failure, never as "no section fits".
        for message in errors:
            print(f"  ! {message}", file=sys.stderr)
        print("\nNo file was changed.", file=sys.stderr)
        return 3

    for item, heading, details in verdicts:
        if heading:
            priority = " · priority" if details["priority"] else ""
            print(f"- {item}\n    -> {heading}{priority}  (noul {details['fits']:.2f}, choice {details['confidence']:.2f})")
        else:
            print(f"- {item}\n    -> stays in Inbox — {details['reason']}")

    if not moves:
        print("\nNothing moved.")
        return 0
    if args.dry_run:
        print(f"\nDry run: {len(moves)} item(s) would move; TASKS.md unchanged.")
        return 0

    at = datetime.now().astimezone().isoformat(timespec="seconds")
    inbox_order = [lines[i] for i in inbox_lines(lines)]
    records = [
        move_record(
            line,
            heading,
            line in priority_lines,
            at,
            inbox_order[inbox_order.index(line) - 1] if inbox_order.index(line) > 0 else "",
        )
        for line, heading in moves
    ]
    with _FILE_WRITE_LOCK:
        _atomic_write(TASKS_FILE, apply_moves(text, moves, frozenset(priority_lines)))
        save_journal(journal() + records)
    print(f"\nMoved {len(moves)} item(s) in TASKS.md. Undo with --undo {records[-1]['id']}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
