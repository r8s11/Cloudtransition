"""Offline line import: clean merge adds a preview line; bad order files change nothing."""
import importlib.util
import json
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/nyc_line_import.py"

STATIONS = """[
 {
  "id": "340",
  "name": "Grand Army Plaza",
  "borough": "Brooklyn",
  "lat": 40.675235,
  "lng": -73.971046,
  "complex": "340",
  "lines": {"2": 2},
  "gtfs": "238"
 },
 {
  "id": "317",
  "name": "Times Sq-42 St",
  "borough": "Manhattan",
  "lat": 40.75529,
  "lng": -73.987495,
  "complex": "611",
  "lines": {"2": 1},
  "gtfs": "127"
 }
]
"""
LINES = """[
  {
    "id": "2",
    "name": "2 Train",
    "color": "#b82222",
    "terminals": {
      "toward_a": "Times Sq-42 St",
      "toward_b": "Grand Army Plaza"
    },
    "source": "https://www.mta.info/maps/subway-line-maps/2-line",
    "checked": "2026-11-30",
    "status": "active"
  }
]
"""


def row(sid, name, routes, borough="M", complex_id=None, gtfs="X"):
    return {"station_id": sid, "complex_id": complex_id or sid, "stop_name": name, "daytime_routes": routes,
            "borough": borough, "gtfs_latitude": "40.8", "gtfs_longitude": "-73.94", "gtfs_stop_id": gtfs}


DIRECTORY = [
    row("317", "Times Sq-42 St", "1 2 3", complex_id="611"),
    row("340", "Grand Army Plaza", "2 3", borough="Bk"),
    row("999", "Harlem-148 St", "3", gtfs="301"),
    row("441", "110 St-Malcolm X Plaza", "2"),
]
HEADER = """# source: https://www.mta.info/maps/subway-line-maps/3-line
# checked: 2026-11-30
# name: 3 Train (7 Avenue Express)
# color: #ee352e
"""
CLEAN = HEADER + "Harlem-148 St = 999\nTimes Square-42 St\nGrand Army Plaza\n"


@pytest.fixture
def files(tmp_path):
    (tmp_path / "stations.json").write_text(STATIONS)
    (tmp_path / "lines.json").write_text(LINES)
    (tmp_path / "directory.json").write_text(json.dumps(DIRECTORY))
    return tmp_path


def run(files, order_text):
    order = files / "3.txt"
    order.write_text(order_text)
    return subprocess.run([sys.executable, str(SCRIPT), "3", "--order", str(order), "--directory", str(files / "directory.json"),
                           "--stations", str(files / "stations.json"), "--lines", str(files / "lines.json")],
                          capture_output=True, text=True)


def test_clean_merge_adds_preview_line_and_keeps_two_train_fields(files):
    result = run(files, CLEAN)
    assert result.returncode == 0, result.stderr
    out = (files / "stations.json").read_text()
    stations = {s["id"]: s for s in json.loads(out)}
    assert {sid: s["lines"] for sid, s in stations.items()} == {
        "340": {"2": 2, "3": 3}, "317": {"2": 1, "3": 2}, "999": {"3": 1}}
    assert stations["999"] == {"id": "999", "name": "Harlem-148 St", "borough": "Manhattan", "lat": 40.8, "lng": -73.94,
                               "complex": "999", "lines": {"3": 1}, "gtfs": "301"}
    for line in STATIONS.splitlines():
        if '"lines"' not in line:
            assert line in out
    lines = json.loads((files / "lines.json").read_text())
    assert lines[0] == json.loads(LINES)[0]
    assert lines[1]["status"] == "preview" and lines[1]["terminals"] == {"toward_a": "Harlem-148 St", "toward_b": "Grand Army Plaza"}


@pytest.mark.parametrize("order, reason", [
    (HEADER + "Harlem-148 St = 999\nTimes Square-42 St\nGrand Army Plazza\n", "matches no line 3 station"),
    (HEADER + "Times Square-42 St\nTimes Sq-42 St\nGrand Army Plaza\n", "would get two positions"),
    (HEADER + "Times Square-42 St\nGrand Army Plaza\n", "Order file lists 2 stops"),
])
def test_bad_order_file_refuses_and_writes_nothing(files, order, reason):
    before = {name: (files / name).read_bytes() for name in ("stations.json", "lines.json")}
    result = run(files, order)
    assert result.returncode != 0 and reason in result.stderr
    assert {name: (files / name).read_bytes() for name in before} == before


def test_committed_station_file_round_trips_unchanged():
    spec = importlib.util.spec_from_file_location("nyc_line_import", SCRIPT)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    text = (ROOT / "static/nyc-stations.json").read_text()
    assert module.dump_stations(json.loads(text)) == text
    lines = (ROOT / "static/nyc-lines.json").read_text()
    assert module.dump_lines(json.loads(lines)) == lines


# The directory lists 441 (110 St) for the 3 here; skipping it keeps the count honest.
SKIP = HEADER + "# skip: 441 (rush-hour branch, not shown)\nHarlem-148 St = 999\nTimes Square-42 St\nGrand Army Plaza\n"


def test_skipped_branch_keeps_count_and_records_the_note(files):
    (files / "directory.json").write_text(json.dumps([*DIRECTORY[:3], row("441", "110 St-Malcolm X Plaza", "2 3")]))
    result = run(files, SKIP)
    assert result.returncode == 0, result.stderr
    stations = {s["id"]: s for s in json.loads((files / "stations.json").read_text())}
    assert "441" not in stations
    line = json.loads((files / "lines.json").read_text())[-1]
    assert line["note"] == "rush-hour branch, not shown" and line["skipped"] == ["441"]


@pytest.mark.parametrize("skip, reason", [
    ("# skip: 441\n", "needs a reason"),
    ("# skip: 777 (gone)\n", "777 is not a daytime line 3 station"),
    ("# skip: 999 (dup)\n", "both skipped and listed"),
])
def test_bad_skip_refuses(files, skip, reason):
    (files / "directory.json").write_text(json.dumps([*DIRECTORY[:3], row("441", "110 St-Malcolm X Plaza", "2 3")]))
    before = (files / "stations.json").read_bytes()
    result = run(files, HEADER + skip + "Harlem-148 St = 999\nTimes Square-42 St\nGrand Army Plaza\n")
    assert result.returncode != 0 and reason in result.stderr
    assert (files / "stations.json").read_bytes() == before
