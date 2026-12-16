"""Nearest 2 stop: on-device ranking and honest distance labels."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

NODE = shutil.which('node')
STATIC = Path(__file__).resolve().parents[1] / 'static'
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run static/nyc-near.js')

SCRIPT = r"""
const near = require(process.argv[1]);
const stations = require(process.argv[2]);
const at = (lat, lng) => near.nearest(stations, lat, lng).map(r => [r.station.name, Math.round(r.meters), near.label(r.meters)]);
console.log(JSON.stringify({ gap: at(40.6738, -73.9701), queens: at(40.7282, -73.7949), label: [near.label(30), near.label(420), near.label(1500)] }));
"""


def test_ranking_and_labels():
    r = json.loads(subprocess.run([NODE, '-e', SCRIPT, str(STATIC / 'nyc-near.js'), str(STATIC / 'nyc-stations.json')],
                                  capture_output=True, text=True, check=True).stdout)
    assert [name for name, _, _ in r['gap']][0] == 'Grand Army Plaza'
    assert len(r['gap']) == 3 and r['gap'][0][1] < 300
    assert r['gap'][0][2].endswith('m straight-line')
    far = r['queens'][0]  # Flushing Meadows area: no 2 stop is walkable
    assert far[1] > 5000 and 'far from the 2 line' in far[2]
    assert r['label'] == ['about 50 m straight-line', 'about 400 m straight-line', '1.5 km straight-line, not a short walk']
