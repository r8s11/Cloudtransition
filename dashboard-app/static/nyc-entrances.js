// Published entrances for a 2 train station. Station accessibility, an accessible entrance and
// current elevator status are three different facts; only an elevator entrance is called step-free.
(function (root) {
  const DIRS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
  const maps = query => 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query });
  function compass(from, to) {
    const dy = to.lat - from.lat, dx = (to.lng - from.lng) * Math.cos(from.lat * Math.PI / 180);
    const deg = (Math.atan2(dx, dy) * 180 / Math.PI + 360) % 360;
    return DIRS[Math.round(deg / 45) % 8];
  }
  function access(record) {
    if (!record) return 'Accessibility not published';
    if (record.ada === '1') return 'Station listed as accessible (ADA)';
    if (record.ada === '2') return `Station partly accessible${record.ada_notes ? `: ${record.ada_notes}` : ''}`;
    return 'Station not listed as accessible';
  }
  function describe(station, record) {
    const entrances = (record?.entrances || []).map((e, i) => {
      const use = e.entry && e.exit ? 'entry and exit' : e.entry ? 'entry only' : 'exit only';
      return {
        label: `Entrance ${i + 1}: ${e.type} · ${use} · ${compass(station, e)} of the platform center`,
        stepFree: e.type === 'Elevator',
        url: maps(`${e.lat},${e.lng}`),
      };
    });
    return {
      access: access(record),
      intersections: record?.intersections || null,
      entrances,
      fallback: entrances.length ? null : { label: `Station pin for ${station.name} (no published entrance data)`, url: maps(`${station.lat},${station.lng}`) },
    };
  }
  const api = { compass, access, describe };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycEntrances = api;
})(typeof window === 'undefined' ? globalThis : window);
