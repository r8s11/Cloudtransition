"""Merge one subway line into NYC Explorer's station data, offline.

Usage: venv/bin/python scripts/nyc_line_import.py <line> --order docs/nyc-lines/<line>.txt [--directory rows.json]

Stop order comes only from the hand-made order file, copied from the MTA line-map page.
Station facts come from the MTA station directory (data.ny.gov 39hk-dx4f), downloaded
when --directory is not given. Nothing is written unless every stop resolves cleanly.
The new line is added as `preview`; it does not appear in the dashboard until made active.
"""

import argparse
import json
import re
import sys
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core.store import _atomic_write

STATIC = Path(__file__).resolve().parents[1] / "static"
DIRECTORY_URL = "https://data.ny.gov/resource/39hk-dx4f.json?" + urllib.parse.urlencode({"$limit": 5000})
BOROUGHS = {"M": "Manhattan", "Bk": "Brooklyn", "Bx": "Bronx", "Q": "Queens", "SI": "Staten Island"}
HEADERS = ("source", "checked", "name", "color")


def normalize(name: str) -> str:
    """Map-page and directory spellings differ: Square/Sq, Parkway/Pkwy, Avenue/Ave/Av, dash styles."""
    s = name.lower().replace("\u2013", "-").replace("\u2014", "-").replace(".", "")
    s = re.sub(r"\s*-\s*", "-", s)
    s = re.sub(r"\bsquare\b", "sq", s)
    s = re.sub(r"\bparkway\b", "pkwy", s)
    s = re.sub(r"\b(avenue|ave)\b", "av", s)
    return re.sub(r"\s+", " ", s).strip()


def parse_order(text: str):
    """Header lines `# key: value`, then one stop per line, optionally pinned as `Name = <station_id>`."""
    headers, stops = {}, []
    for raw in text.splitlines():
        line = raw.strip()
        if not line:
            continue
        if line.startswith("#"):
            m = re.match(r"#\s*(\w+):\s*(.+)$", line)
            if m:
                headers[m.group(1).lower()] = m.group(2).strip()
            continue
        name, _, pin = line.partition("=")
        stops.append((name.strip(), pin.strip() or None))
    return headers, stops


def dump_stations(stations) -> str:
    """indent=1 JSON with each `lines` object on one line, the committed file's layout."""
    text = json.dumps(stations, indent=1, ensure_ascii=False) + "\n"
    return re.sub(
        r'"lines": \{\n\s+(.*?)\n\s+\}',
        lambda m: '"lines": {' + ", ".join(p.strip() for p in m.group(1).split(",\n")) + "}",
        text,
        flags=re.S,
    )


def dump_lines(lines) -> str:
    return json.dumps(lines, indent=2, ensure_ascii=False) + "\n"


def merge(line_id, headers, stops, rows, stations, lines):
    """Return (stations, lines, errors). Inputs are never mutated; errors mean nothing is written."""
    errors = []
    missing = [h for h in HEADERS if not headers.get(h)]
    if missing:
        errors.append(f"Order file header missing: {', '.join(missing)} (write '# {missing[0]}: ...').")
    if headers.get("checked") and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", headers["checked"]):
        errors.append(f"Checked date must be YYYY-MM-DD, got {headers['checked']!r}.")
    if any(entry.get("id") == line_id for entry in lines):
        errors.append(f"Line {line_id} is already in nyc-lines.json; nothing to import.")
    if any(line_id in s.get("lines", {}) for s in stations):
        errors.append(f"Some stations already have a line {line_id} position; a station cannot get two.")

    served = [r for r in rows if line_id in str(r.get("daytime_routes", "")).split()]
    by_id = {str(r["station_id"]): r for r in served}
    # `# skip: 417 418 (reason)` leaves part of a line out (a rush-hour branch) on purpose, by id.
    skip_ids, note = [], None
    if headers.get("skip"):
        m = re.fullmatch(r"([\w\s,]+?)\s*\((.+)\)", headers["skip"])
        if not m:
            errors.append("'# skip:' needs a reason in parentheses, like '# skip: 417 418 (rush-hour branch)'.")
        else:
            skip_ids, note = re.findall(r"\w+", m.group(1)), m.group(2).strip()
            for sid in skip_ids:
                if sid not in by_id:
                    errors.append(f"Skipped station {sid} is not a daytime line {line_id} station in the directory.")
    expected = len(served) - len([s for s in skip_ids if s in by_id])
    if len(stops) != expected:
        errors.append(f"Order file lists {len(stops)} stops; the directory has {len(served)} daytime line {line_id} stations"
                      + (f", {len(served) - expected} skipped." if skip_ids else "."))

    resolved = []
    for name, pin in stops:
        if pin:
            row = by_id.get(pin)
            if row is None:
                errors.append(f"{name!r} is pinned to station {pin}, which the directory does not list for line {line_id}.")
                continue
        else:
            matches = [r for r in served if normalize(r["stop_name"]) == normalize(name)]
            if not matches:
                errors.append(f"{name!r} matches no line {line_id} station in the directory. Fix the spelling or pin it as '{name} = <station_id>'.")
                continue
            if len(matches) > 1:
                ids = ", ".join(str(r["station_id"]) for r in matches)
                errors.append(f"{name!r} matches stations {ids}. Pin one as '{name} = <station_id>'.")
                continue
            row = matches[0]
        resolved.append((name, row))

    seen = {}
    for name, row in resolved:
        sid = str(row["station_id"])
        if sid in seen:
            errors.append(f"Station {sid} ({row['stop_name']}) would get two positions: {seen[sid]!r} and {name!r}.")
        if sid in skip_ids:
            errors.append(f"Station {sid} ({row['stop_name']}) is both skipped and listed as {name!r}.")
        seen[sid] = name
    for _, row in resolved:
        if row.get("borough") not in BOROUGHS:
            errors.append(f"Station {row['station_id']} has unknown borough {row.get('borough')!r}.")
    if errors:
        return None, None, errors

    merged = [dict(s, lines=dict(s.get("lines", {}))) for s in stations]
    existing = {s["id"]: s for s in merged}
    names = []
    for position, (_, row) in enumerate(resolved, start=1):
        sid = str(row["station_id"])
        station = existing.get(sid)
        if station is None:
            station = {
                "id": sid,
                "name": row["stop_name"],
                "borough": BOROUGHS[row["borough"]],
                "lat": float(row["gtfs_latitude"]),
                "lng": float(row["gtfs_longitude"]),
                "complex": str(row["complex_id"]),
                "lines": {},
                "gtfs": row["gtfs_stop_id"],
            }
            merged.append(station)
            existing[sid] = station
        station["lines"][line_id] = position
        names.append(station["name"])

    entry = {
        "id": line_id,
        "name": headers["name"],
        "color": headers["color"],
        "terminals": {"toward_a": names[0], "toward_b": names[-1]},
        "source": headers["source"],
        "checked": headers["checked"],
        "status": "preview",
    }
    if skip_ids:
        entry["note"], entry["skipped"] = note, skip_ids
    return merged, [*lines, entry], []


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("line", help="MTA route id, for example 3")
    parser.add_argument("--order", required=True, type=Path, help="docs/nyc-lines/<line>.txt")
    parser.add_argument("--directory", type=Path, help="saved directory JSON; downloads it when omitted")
    parser.add_argument("--stations", type=Path, default=STATIC / "nyc-stations.json")
    parser.add_argument("--lines", type=Path, default=STATIC / "nyc-lines.json")
    args = parser.parse_args(argv)

    try:
        headers, stops = parse_order(args.order.read_text())
        if args.directory:
            rows = json.loads(args.directory.read_text())
        else:
            request = urllib.request.Request(DIRECTORY_URL, headers={"User-Agent": "Cloudtransition NYC Explorer line import"})
            with urllib.request.urlopen(request, timeout=30) as response:
                rows = json.load(response)
        stations = json.loads(args.stations.read_text())
        lines = json.loads(args.lines.read_text())
    except (OSError, ValueError) as error:
        print(f"Could not read inputs: {error}", file=sys.stderr)
        return 1

    merged, new_lines, errors = merge(args.line, headers, stops, rows, stations, lines)
    if errors:
        print(f"Line {args.line} not imported; no files changed:", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1
    _atomic_write(args.stations, dump_stations(merged))
    _atomic_write(args.lines, dump_lines(new_lines))
    added = len(merged) - len(stations)
    print(f"Line {args.line}: {len(stops)} stops ({len(stops) - added} existing, {added} new), added as preview.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
