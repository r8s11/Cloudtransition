"""Work-fit facts: venue-published vs private dated notes, and the confirmed-need filter."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

NODE = shutil.which('node')
JS = Path(__file__).resolve().parents[1] / 'static' / 'nyc-work.js'
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run static/nyc-work.js')

SCRIPT = r"""
const w = require(process.argv[1]);
const sourced = { outlets: { value: 'yes', source: 'https://example.org/policy', checked: '2026-11-29' } };
const noOutlets = { outlets: { value: 'no', source: 'https://example.org/policy', checked: '2026-11-29' } };
const note = { date: '2026-11-20', aspects: { outlets: 'yes', quiet: 'limited' } };
const places = { sourced: [sourced, null], unknown: [{}, null], says_no: [noOutlets, null], noted: [{}, note] };
const filter = need => Object.entries(places).filter(([, [pub, obs]]) => w.meets(pub, obs, need)).map(([k]) => k);
console.log(JSON.stringify({
  outlets: filter('outlets'), cleared: filter(''), quiet: filter('quiet'),
  unknownRows: w.rows({}, null).map(w.describe),
  mixed: w.rows(sourced, note).map(w.describe),
}));
"""


def test_outlet_filter_and_reporting():
    r = json.loads(subprocess.run([NODE, '-e', SCRIPT, str(JS)], capture_output=True, text=True, check=True).stdout)
    assert r['outlets'] == ['sourced', 'noted']
    assert r['cleared'] == ['sourced', 'unknown', 'says_no', 'noted']
    assert r['quiet'] == []  # "limited" is not a confirmed yes
    assert r['unknownRows'][3] == 'Outlets: Not reported'
    assert r['mixed'][3] == 'Outlets: Yes (venue, checked 2026-11-29) · Yes (your note, 2026-11-20)'
    assert r['mixed'][4] == 'Quiet: Limited (your note, 2026-11-20)'
