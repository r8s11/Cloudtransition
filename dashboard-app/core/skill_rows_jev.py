"""Ask Jev which master.md Skills row each listed skill belongs in.

Jev makes two judgments per skill: does any existing row fit it, and which row
is closest. Code turns those into a suggestion the Skill Gaps page pre-selects;
the operator reviews and adds. Nothing here writes a file, and a failed call is
an error, never a "no row fits".

All question wording and thresholds live in this module.
"""

from __future__ import annotations

import re

from scripts import triage_jev  # the shared TypeSafe client, URL, key and model

# Same starting thresholds as the Inbox triage (TypeSafe guidance): a Noul above
# 0.7 reads as yes, below 0.3 as no; between is unsettled. A Choice whose top
# option holds under half the probability means the rows split the answer.
NOUL_YES = triage_jev.NOUL_YES
NOUL_NO = triage_jev.NOUL_NO
CHOICE_MIN = triage_jev.CHOICE_MIN
MAX_SKILLS = 30
ROW_SAMPLE = 10  # skills quoted per row: enough to show what the row is about


class RowSuggestError(RuntimeError):
    """Jev could not be asked, or answered in a shape this code cannot read."""


def _slug(name: str, taken: set[str]) -> str:
    # Option names are sent to the model, so they describe the row (not "option_1").
    base = re.sub(r"[^a-z0-9]+", "_", name.casefold()).strip("_") or "row"
    slug, n = base, 2
    while slug in taken:
        slug, n = f"{base}_{n}", n + 1
    taken.add(slug)
    return slug


def build_payload(skills: list[dict], rows: list[dict]) -> tuple[dict, dict[str, str]]:
    """One request for every skill: the rows are the shared state, each skill gets its own two questions.

    `skills` items: {"name", "category"} (category = where the skills inventory files it, may be "").
    `rows` items: {"category", "items"} from master.md's Skills section.
    Returns (payload, option slug -> row heading).
    """
    taken: set[str] = set()
    options = {_slug(row["category"], taken): row for row in rows}
    state = {
        "resume_skills_section": (
            "The Skills section of an IT professional's résumé. Each row groups skills of one kind "
            "under a heading."
        ),
        "rows": {
            slug: {"heading": row["category"], "skills_listed": list(row["items"])[:ROW_SAMPLE]}
            for slug, row in options.items()
        },
    }
    criteria = {
        slug: f"The row headed “{row['category']}”" + (
            f", which lists {', '.join(list(row['items'])[:ROW_SAMPLE])}" if row["items"] else ""
        )
        for slug, row in options.items()
    }
    questions = {}
    for i, skill in enumerate(skills):
        name = skill["name"]
        hint = f" The skills inventory files it under “{skill['category']}”." if skill.get("category") else ""
        questions[f"fits_{i}"] = {
            "type": "noul",
            "instructions": f"Does one of the rows in `rows` group skills of the same kind as “{name}”?{hint}",
            "criteria": {
                "true": f"An existing row lists skills of the same kind as “{name}”, so it belongs there.",
                "false": f"No existing row is about that kind of skill; “{name}” would need a new row.",
            },
        }
        questions[f"row_{i}"] = {
            "type": "choice",
            "instructions": f"Which row in `rows` should list the skill “{name}”?{hint}",
            "criteria": criteria,
        }
    payload = {"model": triage_jev.MODEL, "state": state, "questions": questions}
    return payload, {slug: row["category"] for slug, row in options.items()}


def decide(fits: float, choice: dict, headings: dict[str, str]) -> dict:
    """The truth table, in code: sure, unsure, or no row fits. The top row is always returned."""
    ranked = sorted(choice["probabilities"].items(), key=lambda kv: kv[1], reverse=True)
    result = {
        "row": headings[choice["choice"]],
        "fits": round(fits, 2),
        "confidence": round(choice["confidence"], 2),
        "closest": [[headings[slug], round(p, 2)] for slug, p in ranked[:2] if slug in headings],
    }
    if fits <= NOUL_NO:
        return {**result, "status": "no_fit"}
    if fits < NOUL_YES or choice["confidence"] < CHOICE_MIN:
        return {**result, "status": "unsure"}
    return {**result, "status": "sure"}


def suggest(skills: list[dict], rows: list[dict], client=triage_jev.post_systemone) -> dict[str, dict]:
    """Skill name -> suggestion. Raises RowSuggestError on any call or shape failure."""
    if not skills:
        return {}
    if not rows:
        raise RowSuggestError("master.md has no Skills rows to choose from.")
    payload, headings = build_payload(skills, rows)
    try:
        answer = client(payload)
    except RuntimeError as exc:
        raise RowSuggestError(str(exc)) from exc
    try:
        answers = answer["answers"]
        return {
            skill["name"]: decide(float(answers[f"fits_{i}"]["noul"]), answers[f"row_{i}"], headings)
            for i, skill in enumerate(skills)
        }
    except (KeyError, TypeError, ValueError) as exc:
        raise RowSuggestError(f"Jev answered in an unexpected shape ({exc!r}); nothing was suggested.") from exc
