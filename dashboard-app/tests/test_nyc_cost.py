"""Entry cost at a planned time: four outcomes, conditional free entry, and the no-purchase filter."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

NODE = shutil.which('node')
JS = Path(__file__).resolve().parents[1] / 'static' / 'nyc-cost.js'
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run static/nyc-cost.js')

SCRIPT = r"""
const c = require(process.argv[1]);
const at = (date, hhmm) => ({ date, minutes: Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) });
const readingRoom = { value: 'free', note: 'Public reading room', source: 'https://example.org/library', checked: '2026-11-29' };
const museum = { value: 'paid', note: 'Adult $30', source: 'https://example.org/museum', checked: '2026-11-29',
  rules: [{ value: 'free', days: ['fri'], from: '17:00', until: '21:00', note: 'Free Friday evenings, NYC residents only' }] };
const cafe = { value: 'purchase', note: 'Seating for customers', source: 'https://example.org/cafe', checked: '2026-11-29' };
const seasonal = { value: 'paid', source: 'https://example.org/garden', checked: '2026-11-29',
  rules: [{ value: 'free', start: '2026-12-01', end: '2026-12-31', note: 'Free in December' }] };
const places = { readingRoom, museum, cafe, unknown: undefined };
const filter = when => Object.entries(places).filter(([, r]) => c.noPurchase(r, when)).map(([k]) => k);
console.log(JSON.stringify({
  satFilter: filter(at('2026-12-05', '18:00')),
  friFilter: filter(at('2026-12-04', '18:00')),
  museumSat: c.at(museum, at('2026-12-05', '18:00')),
  museumFri: c.at(museum, at('2026-12-04', '18:00')),
  museumFriNoon: c.at(museum, at('2026-12-04', '12:00')).value,
  cafe: c.at(cafe, at('2026-12-04', '12:00')).label,
  unknown: c.at(undefined, at('2026-12-04', '12:00')),
  seasonalIn: c.at(seasonal, at('2026-12-10', '12:00')).value,
  seasonalOut: c.at(seasonal, at('2027-01-02', '12:00')).value,
}));
"""


def test_cost_outcomes_and_filter():
    r = json.loads(subprocess.run([NODE, '-e', SCRIPT, str(JS)], capture_output=True, text=True, check=True).stdout)
    assert r['satFilter'] == ['readingRoom']  # unknown and Friday-only museum excluded
    assert r['friFilter'] == ['readingRoom', 'museum']
    assert r['museumSat']['label'] == 'Paid admission'
    assert r['museumSat']['otherTimes'] == 'Free at other times: Free Friday evenings, NYC residents only'
    assert (r['museumFri']['label'], r['museumFri']['note']) == ('Free entry', 'Free Friday evenings, NYC residents only')
    assert r['museumFri']['source'] == 'https://example.org/museum'
    assert r['museumFriNoon'] == 'paid'
    assert r['cafe'] == 'Purchase required'
    assert r['unknown'] == {'value': 'unknown', 'label': 'Cost unknown'}
    assert (r['seasonalIn'], r['seasonalOut']) == ('free', 'paid')
