"""Visit migration preserves browser-local history, including failed writes."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest


NODE = shutil.which('node')
pytestmark = pytest.mark.skipif(NODE is None, reason='node is required')


def test_complex_visit_migration_and_failed_writes():
    script = r"""
const visits = require(process.argv[1]);
const a = {id:'340', complex:'340'}, b = {id:'other', complex:'340'};
const old = JSON.stringify({date:'2026-11-30T10:00', note:'kept'});
function store(fail) {
  const data = new Map([['nyc-explorer.visit.340', old]]);
  return { data, getItem:k => data.get(k) ?? null,
    setItem:(k,v) => { if (fail) throw Error('quota'); data.set(k,v); },
    removeItem:k => data.delete(k) };
}
const ok = store(false), failed = store(true);
const migrated = visits.read(ok, a);
const shared = visits.read(ok, b);
const fallback = visits.read(failed, a);
console.log(JSON.stringify({migrated, shared, count:visits.count(ok,[a,b]), oldGone:!ok.data.has(visits.key('340')),
  newValue:ok.data.get(visits.key('c340')), fallback, oldRetained:failed.data.has(visits.key('340'))}));
"""
    path = Path(__file__).resolve().parents[1] / 'static/nyc-visits.js'
    result = json.loads(subprocess.run([NODE, '-e', script, str(path)], capture_output=True, text=True, check=True).stdout)
    assert json.loads(result['migrated'])['note'] == 'kept'
    assert result['shared'] == result['newValue'] == result['migrated']
    assert result['count'] == 1 and result['oldGone']
    assert result['fallback'] == result['migrated'] and result['oldRetained']
