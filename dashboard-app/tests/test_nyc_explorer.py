"""Guard the daytime 2 route against station-name collisions and reference-list errors."""
import json
from pathlib import Path


def test_daytime_two_stops():
    stations = json.loads((Path(__file__).resolve().parents[1] / 'static/nyc-stations.json').read_text())
    ids = {s['id'] for s in stations}
    stops = {(s['borough'], s['name']) for s in stations}
    assert len(ids) == len(stations)
    assert {s['borough'] for s in stations} == {'Bronx', 'Brooklyn', 'Manhattan'}
    assert {('Bronx', 'Wakefield-241 St'), ('Brooklyn', 'Flatbush Av-Brooklyn College'),
            ('Brooklyn', 'Grand Army Plaza'), ('Manhattan', '110 St-Malcolm X Plaza')} <= stops
    assert {'Livonia Av', 'E 105 St', '42 St-Bryant Pk'}.isdisjoint(s['name'] for s in stations)
    assert all(40.45 < s['lat'] < 41 and -74.3 < s['lng'] < -73.65 for s in stations)


def test_riding_order_both_directions():
    stations = [s for s in json.loads((Path(__file__).resolve().parents[1] / 'static/nyc-stations.json').read_text()) if '2' in s['lines']]
    by_name = {s['name']: s for s in stations}
    flatbush = [s['id'] for s in sorted(stations, key=lambda s: s['lines']['2'])]
    wakefield = [s['id'] for s in sorted(stations, key=lambda s: -s['lines']['2'])]
    assert len(set(flatbush)) == 49 and wakefield == flatbush[::-1]
    assert sorted(s['lines']['2'] for s in stations) == list(range(1, 50))
    assert flatbush[0] == by_name['Wakefield-241 St']['id'] and flatbush[-1] == by_name['Flatbush Av-Brooklyn College']['id']
    assert flatbush.index(by_name['Wall St']['id']) + 1 == flatbush.index(by_name['Clark St']['id'])
    brooklyn = [s['name'] for s in sorted(stations, key=lambda s: s['lines']['2']) if s['borough'] == 'Brooklyn']
    i = brooklyn.index('Bergen St')
    assert brooklyn[i:i + 3] == ['Bergen St', 'Grand Army Plaza', 'Eastern Pkwy-Brooklyn Museum']


def test_station_complexes_and_active_lines():
    static = Path(__file__).resolve().parents[1] / 'static'
    stations = json.loads((static / 'nyc-stations.json').read_text())
    lines = json.loads((static / 'nyc-lines.json').read_text())
    assert all(isinstance(s['complex'], str) and s['complex'] for s in stations)
    assert {s['id']: s['complex'] for s in stations}['317'] == '611'
    assert {s['id']: s['complex'] for s in stations}['340'] == '340'
    assert [line['id'] for line in lines if line['status'] == 'active'] == ['2', '3', '5']
    assert len({s['id'] for s in stations}) == len(stations)


def test_three_runs_end_to_end_beside_the_two():
    stations = json.loads((Path(__file__).resolve().parents[1] / 'static/nyc-stations.json').read_text())
    three = sorted((s for s in stations if '3' in s['lines']), key=lambda s: s['lines']['3'])
    assert [s['lines']['3'] for s in three] == list(range(1, 35))
    assert (three[0]['name'], three[-1]['name']) == ('Harlem-148 St', 'New Lots Av')
    shared = [s for s in three if '2' in s['lines']]
    assert len(shared) == 22 and len(three) - len(shared) == 12
    by_name = {s['name']: s for s in three}
    # Shared stations keep their 2 position and station id, so visits keyed by complex carry over.
    assert by_name['Grand Army Plaza']['lines'] == {'2': 40, '3': 22} and by_name['Grand Army Plaza']['id'] == '340'
    assert by_name['Times Sq-42 St']['lines']['2'] == 27


def test_five_runs_dyre_av_to_flatbush_without_the_rush_hour_branch():
    static = Path(__file__).resolve().parents[1] / 'static'
    stations = json.loads((static / 'nyc-stations.json').read_text())
    five = sorted((s for s in stations if '5' in s['lines']), key=lambda s: s['lines']['5'])
    assert [s['lines']['5'] for s in five] == list(range(1, 37))
    assert (five[0]['name'], five[-1]['name']) == ('Eastchester-Dyre Av', 'Flatbush Av-Brooklyn College')
    line = next(l for l in json.loads((static / 'nyc-lines.json').read_text()) if l['id'] == '5')
    # Nereid Av branch (rush hours only) stays on the 2 alone.
    assert {s['id'] for s in five}.isdisjoint(line['skipped']) and len(line['skipped']) == 9
    assert next(s for s in stations if s['id'] == '359')['lines'] == {'2': 49, '5': 36}
