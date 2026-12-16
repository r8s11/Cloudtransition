"""Motion Director production input contract: valid combinations pass, invalid fields name themselves."""

import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from core.motion_director import ProductionInputError, validate_production  # noqa: E402


def production(**changes):
    base = {
        "mode": "storyboard",
        "brief": "Launch the winter city campaign.",
        "template": "brand-intro",
        "duration": 30,
        "ratio": "9:16",
        "references": [],
        "assets": ["mark-red"],
    }
    base.update(changes)
    return base


def errors(**changes):
    with pytest.raises(ProductionInputError) as caught:
        validate_production(production(**changes))
    return caught.value.errors


def test_storyboard_only_valid():
    out = validate_production(production())
    assert out["mode"] == "storyboard"
    assert out["quality"] is None
    assert out["start_date"] is None and out["end_date"] is None
    assert out["brief"] == "Launch the winter city campaign."


def test_render_with_city_dates_and_quality_valid():
    out = validate_production(
        production(
            mode="render",
            template="city-intro",
            city="nyc",
            start_date="2026-12-05",
            end_date="2026-12-05",
            duration=20,
            ratio="16:9",
            quality="preview",
            references=["ref-1", "ref-2"],
            assets=["mark-white"],
        )
    )
    assert out["quality"] == "preview"
    assert out["start_date"] == out["end_date"] == "2026-12-05"
    assert out["references"] == ["ref-1", "ref-2"]


def test_brief_required_and_bounded():
    assert errors(brief="   ")["brief"] == "Brief is required"
    assert "at most" in errors(brief="x" * 4001)["brief"]


def test_mode_must_be_known():
    assert "Mode must be one of" in errors(mode="video")["mode"]


def test_template_and_city_are_ids():
    assert errors(template="")["template"]
    assert errors(city="New York")["city"]


def test_dates_must_pair_and_order():
    assert "Start and end dates" in errors(start_date="2026-12-05")["dates"]
    assert "Start and end dates" in errors(end_date="2026-12-05")["dates"]
    assert "on or after" in errors(start_date="2026-12-06", end_date="2026-12-05")["end_date"]
    assert "YYYY-MM-DD" in errors(start_date="12/05/2026", end_date="2026-12-05")["start_date"]


def test_duration_is_a_whole_number_in_range():
    for bad in (4, 61, 20.5, "20", True):
        assert "duration" in errors(duration=bad)["duration"].lower()


def test_ratio_must_be_supported():
    assert "Ratio must be one of" in errors(ratio="4:5")["ratio"]


def test_quality_follows_mode():
    assert "Quality is required" in errors(mode="render")["quality"]
    assert "only valid" in errors(quality="final")["quality"]


def test_id_lists_are_bounded():
    assert "list of ids" in errors(references="ref-1")["references"]
    assert "at most" in errors(assets=["a"] * 21)["assets"]
    assert "non-empty id" in errors(assets=[""])["assets"]


def test_unknown_field_is_rejected():
    assert errors(unexpected=1)["unexpected"] == "Unknown field"


def test_known_options_resolve_composition():
    out = validate_production(production())
    assert out["composition"] == "BrandIntro"
    city = validate_production(
        production(template="city-intro", city="boston", duration=20, assets=["mark-white"])
    )
    assert city["composition"] == "CityBoston"
    assert city["city_label"] == "Boston"


def test_forged_ids_fail():
    assert errors(template="brand-film-4k")["template"] == "Unknown template"
    assert errors(city="atlanta")["city"] == "Unknown city"
    assert "Unknown asset" in errors(assets=["evil-logo"])["assets"]


def test_city_rules_follow_template():
    assert "requires a city" in errors(template="city-intro")["city"]
    assert "does not accept a city" in errors(city="nyc")["city"]


def test_duration_follows_template():
    assert "between 15 and 22" in errors(template="city-intro", city="nyc", duration=10, assets=["mark-white"])["duration"]
    assert "between 5 and 8" in errors(template="logo-signature", duration=9)["duration"]


def test_city_dates_must_be_in_the_dated_entry():
    out = errors(template="city-intro", city="nyc", start_date="2026-12-03", end_date="2026-12-05", duration=20, assets=["mark-white"])
    assert "available from 2026-12-04" in out["start_date"]


def test_required_and_approved_assets():
    assert "requires the mark-red asset" in errors(template="logo-signature", duration=6, assets=[])["assets"]
    assert "not approved" in errors(assets=["app-interface"])["assets"]


# ── Upload boundaries (session 93) ─────────────────────────────

from core import config  # noqa: E402
from core.motion_store import add_attempt, create_production  # noqa: E402
from core.motion_uploads import UploadRejected, stage_upload  # noqa: E402

PNG = b"\x89PNG\r\n\x1a\n" + b"\x00" * 16


def _attempt():
    inputs = {
        "mode": "storyboard",
        "brief": "b",
        "template": "brand-intro",
        "duration": 30,
        "ratio": "9:16",
        "references": [],
        "assets": ["mark-red"],
    }
    production = create_production(inputs)
    attempt = add_attempt(production["id"], inputs, "run-1")
    return production["id"], attempt["id"]


def test_approved_fixture_stages_locally(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    result = stage_upload(pid, aid, "ref.png", PNG)
    stored = tmp_path / result["path"]
    assert stored.is_file()
    assert stored.read_bytes() == PNG
    assert result["media_type"] == "image/png"
    assert tmp_path.resolve() in stored.resolve().parents


def test_traversal_filename_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    with pytest.raises(UploadRejected):
        stage_upload(pid, aid, "../escape.png", PNG)


def test_extension_must_match_media_type(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    with pytest.raises(UploadRejected):
        stage_upload(pid, aid, "note.txt", PNG)


def test_oversized_upload_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    with pytest.raises(UploadRejected):
        stage_upload(pid, aid, "big.png", PNG + b"\x00" * (8 * 1024 * 1024))


def test_unsupported_media_type_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    with pytest.raises(UploadRejected):
        stage_upload(pid, aid, "ref.png", b"not an image")


def test_symlink_escape_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    pid, aid = _attempt()
    attempt_dir = tmp_path / "workspace" / "agents" / "motion-director" / "productions" / pid / "attempts"
    outside = tmp_path / "outside"
    outside.mkdir()
    (attempt_dir / "uploads").symlink_to(outside, target_is_directory=True)
    with pytest.raises(UploadRejected):
        stage_upload(pid, aid, "ref.png", PNG)


def test_unknown_attempt_is_rejected(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "WORKSPACE", tmp_path)
    with pytest.raises(UploadRejected):
        stage_upload("0" * 32, "1" * 32, "ref.png", PNG)