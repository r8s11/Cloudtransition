"""Opening-hours status for NYC Explorer venues, run through node against static/nyc-hours.js.

Node runs in Asia/Tokyo on purpose: the result must follow New York time, not the device's.
"""
import json
import os
import re
import shutil
import subprocess
from pathlib import Path

import pytest

STATIC = Path(__file__).resolve().parents[1] / 'static'
NODE = shutil.which('node')
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required to run static/nyc-hours.js')

SCRIPT = r"""
const h = require(process.argv[1]);
const cases = JSON.parse(process.argv[2]);
const out = {};
for (const [name, c] of Object.entries(cases)) {
  out[name] = c.instant ? h.nyNow(new Date(c.instant)) : h.status(c.schedule, c.at, c.today);
}
console.log(JSON.stringify(out));
"""

TODAY = '2026-11-29'
WEEK = {'mon': [['09:00', '18:00']]}


def at(date, hhmm):
    hours, minutes = map(int, hhmm.split(':'))
    return {'date': date, 'minutes': hours * 60 + minutes}


def run(cases):
    result = subprocess.run(
        [NODE, '-e', SCRIPT, str(STATIC / 'nyc-hours.js'), json.dumps(cases)],
        capture_output=True, text=True, check=True, env={**os.environ, 'TZ': 'Asia/Tokyo'},
    )
    return json.loads(result.stdout)


def sched(weekly=None, exceptions=(), checked=TODAY, **extra):
    return {'source': 'https://example.org/hours', 'checked': checked, 'weekly': weekly or {}, 'exceptions': list(exceptions), **extra}


def test_status_fixtures():
    holiday = sched({'fri': [['09:00', '18:00']]}, [{'date': '2026-12-25', 'hours': [], 'note': 'Christmas Day'}])
    late_open = sched({'fri': [['08:00', '20:00']]}, [{'date': '2026-12-04', 'hours': [['12:30', '20:00']], 'note': 'Opens late'}])
    lunch = sched({'tue': [['09:00', '12:00'], ['13:00', '17:00']]})
    night = sched({'fri': [['18:00', '02:00']]})
    always = sched({d: [['00:00', '24:00']] for d in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')})
    entry = sched({'mon': [['10:00', '17:00', '16:30']]})
    shut = sched(closure={'note': 'Temporarily closed for renovations'})
    cases = {
        'weekday': {'schedule': sched(WEEK), 'at': at('2026-11-30', '12:00'), 'today': TODAY},
        'before_open': {'schedule': sched(WEEK), 'at': at('2026-11-30', '08:00'), 'today': TODAY},
        'at_close': {'schedule': sched(WEEK), 'at': at('2026-11-30', '18:00'), 'today': TODAY},
        'holiday': {'schedule': holiday, 'at': at('2026-12-25', '12:00'), 'today': TODAY},
        'exception_hours': {'schedule': late_open, 'at': at('2026-12-04', '10:00'), 'today': TODAY},
        'break': {'schedule': lunch, 'at': at('2026-12-01', '12:30'), 'today': TODAY},
        'after_break': {'schedule': lunch, 'at': at('2026-12-01', '14:00'), 'today': TODAY},
        'late_evening': {'schedule': night, 'at': at('2026-12-04', '23:00'), 'today': TODAY},
        'past_midnight': {'schedule': night, 'at': at('2026-12-05', '01:00'), 'today': TODAY},
        'after_late_close': {'schedule': night, 'at': at('2026-12-05', '03:00'), 'today': TODAY},
        'all_day': {'schedule': always, 'at': at('2026-12-02', '03:00'), 'today': TODAY},
        'missing': {'schedule': None, 'at': at('2026-11-30', '12:00'), 'today': TODAY},
        'stale': {'schedule': sched(WEEK, checked='2026-08-01'), 'at': at('2026-11-30', '12:00'), 'today': TODAY},
        'ninety_days': {'schedule': sched(WEEK, checked='2026-08-31'), 'at': at('2026-11-30', '12:00'), 'today': TODAY},
        'before_last_entry': {'schedule': entry, 'at': at('2026-11-30', '15:00'), 'today': TODAY},
        'after_last_entry': {'schedule': entry, 'at': at('2026-11-30', '16:45'), 'today': TODAY},
        'temporary_closure': {'schedule': shut, 'at': at('2026-11-30', '12:00'), 'today': TODAY},
    }
    r = run(cases)
    assert r['weekday']['label'] == 'Closes at 6 PM'
    assert r['before_open']['label'] == 'Closed · opens at 9 AM'
    assert r['at_close']['label'] == 'Closed'
    assert (r['holiday']['label'], r['holiday']['note']) == ('Closed', 'Christmas Day')
    assert r['exception_hours']['label'] == 'Closed · opens at 12:30 PM'
    assert r['break']['label'] == 'Closed · opens at 1 PM'
    assert r['after_break']['label'] == 'Closes at 5 PM'
    assert r['late_evening']['label'] == 'Closes at 2 AM (after midnight)'
    assert r['past_midnight']['label'] == 'Closes at 2 AM'
    assert r['after_late_close']['label'] == 'Closed'
    assert r['all_day'] == {'state': '24h', 'label': 'Open 24 hours'}
    assert r['missing']['label'] == 'Hours unknown'
    assert r['stale'] == {'state': 'unknown', 'label': 'Hours unknown · last checked 2026-08-01', 'source': 'https://example.org/hours'}
    assert r['ninety_days']['label'] == 'Closes at 6 PM'
    assert r['before_last_entry']['label'] == 'Last entry 4:30 PM · closes at 5 PM'
    assert r['after_last_entry']['label'] == 'Past last entry · closes at 5 PM'
    assert (r['temporary_closure']['state'], r['temporary_closure']['note']) == ('closed', 'Temporarily closed for renovations')


def test_new_york_day_on_a_device_in_another_zone():
    r = run({
        'winter': {'instant': '2026-12-01T03:30:00Z'},  # 10:30 PM EST the day before; already Dec 1 afternoon in Tokyo
        'summer': {'instant': '2026-07-01T03:30:00Z'},  # 11:30 PM EDT
    })
    assert r['winter'] == {'date': '2026-11-30', 'minutes': 22 * 60 + 30}
    assert r['summer'] == {'date': '2026-06-30', 'minutes': 23 * 60 + 30}


def test_published_schedules_are_well_formed():
    data = json.loads((STATIC / 'nyc-hours.json').read_text())['schedules']
    time = re.compile(r'^([01]\d|2[0-4]):[0-5]\d$')
    assert {'bpl-central', 'nypl-snfl', 'nypl-schwarzman', 'nypl-van-nest'} <= set(data)
    for sid, s in data.items():
        assert s['source'].startswith('https://') and re.match(r'^\d{4}-\d{2}-\d{2}$', s['checked']), sid
        days = list(s['weekly'].values()) + [e['hours'] for e in s['exceptions']]
        assert all(time.match(t) for intervals in days for interval in intervals for t in interval), sid
        assert all(e['source'].startswith('https://') and e['note'] for e in s['exceptions']), sid
    r = run({
        'central_monday': {'schedule': data['bpl-central'], 'at': at('2026-11-30', '12:00'), 'today': TODAY},
        'central_christmas_eve': {'schedule': data['bpl-central'], 'at': at('2026-12-24', '12:00'), 'today': TODAY},
        'snfl_early_close': {'schedule': data['nypl-snfl'], 'at': at('2026-12-24', '12:00'), 'today': TODAY},
        'van_nest': {'schedule': data['nypl-van-nest'], 'at': at('2026-11-30', '12:00'), 'today': TODAY},
    })
    assert r['central_monday']['label'] == 'Closes at 8 PM'
    assert r['central_christmas_eve']['label'] == 'Closed'
    assert r['snfl_early_close']['label'] == 'Closes at 1 PM'
    assert r['van_nest']['state'] == 'closed'
