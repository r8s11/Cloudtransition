"""Immutable Motion Director production and attempt records: reload, links, revisions, safe ids."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from core import config  # noqa: E402
from core.motion_store import (  # noqa: E402
    add_attempt,
    attempt_path,
    create_production,
    load_attempt,
    load_production,
)

INPUTS = {
    "mode": "render",
    "brief": "Launch the winter city campaign.",
    "template": "city-intro",
    "city": "nyc",
    "start_date": "2026-12-05",
    "end_date": "2026-12-05",
    "duration": 20,
    "ratio": "9:16",
    "quality": "preview",
    "references": [],
    "assets": ["mark-white"],
}


@pytest.fixture(autouse=True)
def _workspace(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)


def test_reload_restores_inputs_and_run_link():
    production = create_production(INPUTS, run_id="run-1")
    restored = load_production(production["id"])
    assert restored["inputs"] == INPUTS
    assert restored["run_id"] == "run-1"
    assert restored["attempts"] == []


def test_second_attempt_cannot_overwrite_the_first():
    production = create_production(INPUTS)
    first = add_attempt(production["id"], INPUTS, "run-1")
    path = attempt_path(production["id"], first["id"])
    before = path.read_bytes()

    second = add_attempt(production["id"], INPUTS, "run-2")

    assert second["id"] != first["id"]
    assert path.read_bytes() == before
    restored = load_production(production["id"])
    assert [item["id"] for item in restored["attempts"]] == [first["id"], second["id"]]
    assert load_attempt(production["id"], first["id"])["run_id"] == "run-1"


def test_revision_links_parent_and_carries_inputs():
    production = create_production(INPUTS)
    parent = add_attempt(production["id"], INPUTS, "run-1")
    changed = {**INPUTS, "brief": "Changed brief that must be ignored."}

    revision = add_attempt(
        production["id"],
        changed,
        "run-2",
        parent_attempt_id=parent["id"],
        revision_note="Tighten the opening.",
    )

    assert revision["parent"] == parent["id"]
    assert revision["inputs"] == INPUTS
    assert revision["revision_note"] == "Tighten the opening."
    assert load_attempt(production["id"], parent["id"])["revision_note"] == ""


def test_revision_requires_a_note():
    production = create_production(INPUTS)
    parent = add_attempt(production["id"], INPUTS, "run-1")
    with pytest.raises(ValueError):
        add_attempt(production["id"], INPUTS, "run-2", parent_attempt_id=parent["id"])


def test_ids_must_be_server_generated():
    production = create_production(INPUTS)
    for bad in ("../escape", "NYС", "", "a" * 31):
        with pytest.raises(ValueError):
            load_production(bad)
    with pytest.raises(ValueError):
        add_attempt("../escape", INPUTS, "run-1")


def test_unknown_production_is_not_created():
    with pytest.raises(FileNotFoundError):
        load_production("0" * 32)