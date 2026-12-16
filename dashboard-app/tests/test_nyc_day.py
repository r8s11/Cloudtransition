"""NYC Explorer day plan: draft edits, closing-time conflicts and per-leg Maps links, run through node."""
import json
import os
import shutil
import subprocess
from pathlib import Path
from urllib.parse import parse_qs, urlparse

import pytest

STATIC = Path(__file__).resolve().parents[1] / 'static'
NODE = shutil.which('node')
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run the explorer modules')

SCRIPT = r"""
const day = require(process.argv[1]), hours = require(process.argv[2]);
const stations = { '340': { name: 'Grand Army Plaza', lat: 40.675, lng: -73.971, lines: { '2': 40 } }, '317': { name: 'Times Sq-42 St', lat: 40.755, lng: -73.987, lines: { '2': 27 } } };
const library = { source: 'https://example.org', checked: '2026-11-29', weekly: { mon: [['09:00', '18:00']] }, exceptions: [] };
const a = { key: 'pick:bpl-central', name: 'Central Library', station: '340', destination: '10 Grand Army Plaza, Brooklyn', hours: 'lib' };
const b = { key: 'pick:nypl-snfl', name: 'SNFL', station: '317', destination: '455 Fifth Avenue, Manhattan' };
const c = { key: 'pick:bbg', name: 'Botanic Garden', station: '340', destination: '990 Washington Avenue, Brooklyn' };
let d = day.empty('2026-11-30');
d = day.add(d, a).draft;
const dup = day.add(d, a);
d = day.add(d, b).draft;
const reversed = day.move(d, 1, -1);
const out = {
  dupAdded: dup.added, dupCount: dup.draft.stops.length,
  order: d.stops.map(s => s.key), reversed: reversed.stops.map(s => s.key),
  edgeMove: day.move(d, 0, -1).stops.map(s => s.key),
  towardFlatbush: day.arrange(reversed, id => stations[id].lines['2'], 'flatbush').stops.map(s => s.key),
  towardWakefield: day.arrange(d, id => stations[id].lines['2'], 'wakefield').stops.map(s => s.key),
  removed: day.remove(d, 0).stops.map(s => s.key),
  late: hours.visit(library, '2026-11-30', 17 * 60 + 30, 18 * 60 + 30, '2026-11-29'),
  fits: hours.visit(library, '2026-11-30', 15 * 60, 16 * 60, '2026-11-29'),
  closedOnArrival: hours.visit(library, '2026-11-30', 8 * 60, 9 * 60, '2026-11-29'),
  unknown: hours.visit(undefined, '2026-11-30', 15 * 60, 16 * 60, '2026-11-29'),
  timeline: day.timeline([{ arrive: '17:30', stay: 60 }, { arrive: '', stay: 45, travel: 20 }, { arrive: '', stay: 30 }]),
  untimed: day.timeline([{ arrive: '', stay: 60 }]),
  legs: day.legs([a, c, b], id => stations[id]),
};
console.log(JSON.stringify(out));
"""


@pytest.fixture(scope='module')
def r():
    result = subprocess.run([NODE, '-e', SCRIPT, str(STATIC / 'nyc-day.js'), str(STATIC / 'nyc-hours.js')],
                            capture_output=True, text=True, check=True, env={**os.environ, 'TZ': 'Asia/Tokyo'})
    return json.loads(result.stdout)


def test_draft_edits(r):
    assert (r['dupAdded'], r['dupCount']) == (False, 1)
    assert r['order'] == ['pick:bpl-central', 'pick:nypl-snfl']
    assert r['reversed'] == ['pick:nypl-snfl', 'pick:bpl-central']
    assert r['edgeMove'] == r['order']
    assert r['removed'] == ['pick:nypl-snfl']


def test_arrange_only_by_train_direction(r):
    assert r['towardFlatbush'] == ['pick:nypl-snfl', 'pick:bpl-central']
    assert r['towardWakefield'] == ['pick:bpl-central', 'pick:nypl-snfl']


def test_visit_against_closing_time(r):
    assert r['late']['state'] == 'warn'
    assert r['late']['label'] == 'Visit runs 30 minutes past closing (6 PM)'
    assert r['fits']['label'] == 'Fits · closes at 6 PM'
    assert r['closedOnArrival']['label'] == 'Closed at 8 AM · opens at 9 AM'
    assert r['unknown'] == {'state': 'check', 'label': 'Check hours'}


def test_timeline_uses_only_user_times(r):
    assert r['timeline'] == [
        {'arrive': 1050, 'depart': 1110, 'derived': False},
        {'arrive': 1130, 'depart': 1175, 'derived': True},
        {'arrive': 1175, 'depart': 1205, 'derived': True},
    ]
    assert r['untimed'] == [{'arrive': None, 'depart': None, 'derived': False}]


def test_one_maps_link_per_leg(r):
    first, same_station, other_station = r['legs']
    q = lambda url: {k: v[0] for k, v in parse_qs(urlparse(url).query).items()}
    assert q(first['url']) == {'api': '1', 'origin': '40.675,-73.971', 'destination': '10 Grand Army Plaza, Brooklyn', 'travelmode': 'walking'}
    assert 'origin' not in q(first['fromHere'])
    assert q(same_station['url'])['travelmode'] == 'walking'
    assert q(same_station['url'])['origin'] == '10 Grand Army Plaza, Brooklyn'
    assert q(other_station['url'])['travelmode'] == 'transit'
    assert other_station['label'] == 'Transit from Botanic Garden'


BACKUP_SCRIPT = r"""
const day = require(process.argv[1]), hours = require(process.argv[2]);
const late = { source: 'https://example.org', checked: '2026-11-29', weekly: { mon: [['09:00', '20:00']] }, exceptions: [] };
const early = { source: 'https://example.org', checked: '2026-11-29', weekly: { mon: [['09:00', '17:00']] }, exceptions: [] };
const schedules = { late, early };
const main = { key: 'pick:main', name: 'Main Library', station: '340', destination: 'A St', hours: 'late', kind: 'work', arrive: '16:30', stay: 90, travel: 0 };
const other = { key: 'pick:park', name: 'Park', station: '340', destination: 'B St', kind: 'do', arrive: '', stay: 30, travel: 10 };
let d = { date: '2026-11-30', stops: [main, other] };
const none = day.useBackup(d, 0);
const withBackup = day.setBackup(d, 0, { key: 'pick:branch', name: 'Branch Library', destination: 'C St', hours: 'early', kind: 'work', station: '999', arrive: '99:99' });
const swapped = day.useBackup(withBackup, 0);
const back = day.useBackup(swapped, 0);
const t = day.timeline(swapped.stops)[0];
const fit = s => hours.visit(schedules[s.hours], swapped.date, t.arrive, t.depart, '2026-11-29');
console.log(JSON.stringify({
  noneSame: none === d,
  selfRefused: day.setBackup(d, 0, main) === d,
  backup: withBackup.stops[0].backup,
  swapped: swapped.stops[0], rest: swapped.stops[1],
  fitBefore: fit(withBackup.stops[0]).label, fitAfter: fit(swapped.stops[0]).label,
  roundTrip: back.stops[0].key, cleared: 'backup' in day.clearBackup(withBackup, 0).stops[0],
  dupRefused: (b => day.useBackup(b, 0) === b)(day.setBackup(d, 0, other)),
  persisted: JSON.parse(JSON.stringify(swapped)).stops[0].name,
}));
"""


def test_backup_swap_rechecks_hours_and_keeps_the_day():
    r = json.loads(subprocess.run([NODE, '-e', BACKUP_SCRIPT, str(STATIC / 'nyc-day.js'), str(STATIC / 'nyc-hours.js')],
                                  capture_output=True, text=True, check=True, env={**os.environ, 'TZ': 'Asia/Tokyo'}).stdout)
    assert r['noneSame'] is True and r['selfRefused'] is True
    assert r['backup'] == {'key': 'pick:branch', 'name': 'Branch Library', 'destination': 'C St', 'hours': 'early', 'kind': 'work'}
    s = r['swapped']
    assert (s['key'], s['name'], s['station'], s['arrive'], s['stay']) == ('pick:branch', 'Branch Library', '340', '16:30', 90)
    assert s['backup']['key'] == 'pick:main'
    assert r['rest']['key'] == 'pick:park'
    assert r['fitBefore'] == 'Fits · closes at 8 PM'
    assert r['fitAfter'] == 'Visit runs 60 minutes past closing (5 PM)'
    assert r['roundTrip'] == 'pick:main' and r['cleared'] is False
    assert r['dupRefused'] is True
    assert r['persisted'] == 'Branch Library'


PROGRESS_SCRIPT = r"""
const day = require(process.argv[1]);
const stop = k => ({ key: k, name: k, station: '340', destination: k, arrive: '', stay: 30, travel: 0 });
let d = { date: '2026-11-30', stops: [stop('a'), stop('b')] };
const out = { start: day.current(d).index };
d = day.mark(d, 'done'); out.afterDone = day.current(d).stop.key;
const reloaded = JSON.parse(JSON.stringify(d)); out.reloaded = day.current(reloaded).stop.key;
out.reordered = day.current(day.move(d, 1, -1)).stop.key;  // position follows keys, not indexes
d = day.mark(d, 'skipped'); out.finished = day.current(d); out.tally = day.tally(d);
out.extraMark = day.mark(d, 'done') === d;
d = day.undo(d); out.undone = day.current(d).stop.key;
out.undoEmpty = (e => day.undo(e) === e)(day.empty('2026-11-30'));
console.log(JSON.stringify(out));
"""


def test_follow_the_day_position():
    r = json.loads(subprocess.run([NODE, '-e', PROGRESS_SCRIPT, str(STATIC / 'nyc-day.js')], capture_output=True, text=True, check=True).stdout)
    assert r['start'] == 0 and r['afterDone'] == 'b' and r['reloaded'] == 'b' and r['reordered'] == 'b'
    assert r['finished'] is None and r['tally'] == {'done': 1, 'skipped': 1, 'total': 2}
    assert r['extraMark'] is True
    assert r['undone'] == 'b' and r['undoEmpty'] is True


MIXED_SCRIPT = r"""
const day = require(process.argv[1]);
const positions = { '317': { '2': 27, '3': 13 }, '340': { '2': 40, '3': 21 }, '999': { '3': 1 }, '441': { '2': 24 } };
const stop = (k, station, line) => ({ key: k, name: k, station, line });
// Mixed day: a and c ride the 3, b rides the 2, d predates lines (no `line`).
const d = { date: '2026-11-30', stops: [stop('a', '340', '3'), stop('b', '441', '2'), stop('c', '999', '3'), stop('d', '317')] };
const onThree = s => (s.line || '2') === '3';
console.log(JSON.stringify({
  three: day.arrange(d, id => positions[id]['3'], 'flatbush', onThree).stops.map(s => s.key),
  threeBack: day.arrange(d, id => positions[id]['3'], 'wakefield', onThree).stops.map(s => s.key),
  two: day.arrange(d, id => positions[id]['2'], 'wakefield', s => (s.line || '2') === '2').stops.map(s => s.key),
}));
"""


def test_mixed_line_day_arranges_only_the_selected_line():
    r = json.loads(subprocess.run([NODE, '-e', MIXED_SCRIPT, str(STATIC / 'nyc-day.js')], capture_output=True, text=True, check=True).stdout)
    assert r['three'] == ['c', 'b', 'a', 'd']        # 3-line stops swap slots; b and d stay put
    assert r['threeBack'] == ['a', 'b', 'c', 'd']
    assert r['two'] == ['a', 'd', 'c', 'b']          # legacy stop d counts as the 2
