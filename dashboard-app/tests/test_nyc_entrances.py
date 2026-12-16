"""Station entrances: distinct destinations, step-free only where documented, labelled fallback."""
import json
import shutil
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

NODE = shutil.which('node')
STATIC = Path(__file__).resolve().parents[1] / 'static'
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run static/nyc-entrances.js')

SCRIPT = r"""
const e = require(process.argv[1]);
const station = { name: 'Fixture St', lat: 40.7, lng: -73.9 };
const two = { ada: '2', ada_notes: 'Outbound only', intersections: 'A St and B Ave', entrances: [
  { type: 'Stair', entry: true, exit: true, lat: 40.701, lng: -73.9 },
  { type: 'Elevator', entry: true, exit: false, lat: 40.699, lng: -73.899 } ] };
console.log(JSON.stringify({ two: e.describe(station, two), none: e.describe(station, { ada: '0', entrances: [] }), missing: e.describe(station, undefined) }));
"""


def run():
    return json.loads(subprocess.run([NODE, '-e', SCRIPT, str(STATIC / 'nyc-entrances.js')], capture_output=True, text=True, check=True).stdout)


def test_two_entrances_and_step_free_label():
    r = run()['two']
    stair, lift = r['entrances']
    assert stair['url'] != lift['url']
    assert parse_qs(urlparse(lift['url']).query)['query'] == ['40.699,-73.899']
    assert (stair['stepFree'], lift['stepFree']) == (False, True)
    assert stair['label'] == 'Entrance 1: Stair · entry and exit · north of the platform center'
    assert 'entry only' in lift['label'] and 'south-east' in lift['label']
    assert r['access'] == 'Station partly accessible: Outbound only'  # station access is not entrance access
    assert r['fallback'] is None


def test_missing_entrances_fall_back_to_labelled_station_pin():
    r = run()
    for case in ('none', 'missing'):
        assert r[case]['entrances'] == []
        assert r[case]['fallback']['label'] == 'Station pin for Fixture St (no published entrance data)'
        assert parse_qs(urlparse(r[case]['fallback']['url']).query)['query'] == ['40.7,-73.9']
    assert r['missing']['access'] == 'Accessibility not published'


def test_published_file_covers_every_2_stop():
    data = json.loads((STATIC / 'nyc-entrances.json').read_text())['stations']
    stations = [s for s in json.loads((STATIC / 'nyc-stations.json').read_text()) if '2' in s['lines']]
    assert set(data) == {s['id'] for s in stations}
    for sid, rec in data.items():
        assert rec['ada'] in {'0', '1', '2'} and rec['intersections'], sid
        assert all(e['entry'] or e['exit'] for e in rec['entrances']), sid
