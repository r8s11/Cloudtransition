// One dated, browser-local day plan for NYC Explorer. Pure functions: window.nycDay in the
// page, module.exports in node tests. Nothing here reorders stops unless asked to.
(function (root) {
  const toMinutes = hhmm => (/^\d{2}:\d{2}$/.test(hhmm || '') ? Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) : null);
  const toClock = m => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

  const empty = date => ({ date, stops: [] });
  function add(draft, stop) {
    if (draft.stops.some(s => s.key === stop.key)) return { draft, added: false };
    return { draft: { ...draft, stops: [...draft.stops, { arrive: '', stay: 60, travel: 0, ...stop }] }, added: true };
  }
  function move(draft, index, by) {
    const to = index + by;
    if (to < 0 || to >= draft.stops.length) return draft;
    const stops = [...draft.stops];
    [stops[index], stops[to]] = [stops[to], stops[index]];
    return { ...draft, stops };
  }
  const remove = (draft, index) => ({ ...draft, stops: draft.stops.filter((_, i) => i !== index) });
  const update = (draft, index, fields) => ({ ...draft, stops: draft.stops.map((s, i) => (i === index ? { ...s, ...fields } : s)) });
  // Explicit only: order stops by MTA route position toward one terminal; ties keep their order.
  // 'flatbush' means rising positions (toward the line's toward_b terminal), 'wakefield' falling.
  // Only stops `keep` accepts move, and only among their own slots; every other stop stays put.
  function arrange(draft, routeOf, toward, keep = () => true) {
    const sign = toward === 'wakefield' ? -1 : 1;
    const slots = draft.stops.map((s, i) => ({ s, i })).filter(x => keep(x.s));
    const sorted = slots.map(x => ({ ...x, r: routeOf(x.s.station) ?? Infinity }))
      .sort((a, b) => (a.r === b.r ? a.i - b.i : sign * (a.r - b.r)));
    const stops = [...draft.stops];
    slots.forEach((slot, k) => { stops[slot.i] = sorted[k].s; });
    return { ...draft, stops };
  }
  // Arrival is what the user typed, or the previous departure plus the user's own travel allowance.
  // Nothing estimates walking or train time.
  function timeline(stops) {
    let prev = null;
    return stops.map(s => {
      let arrive = toMinutes(s.arrive);
      const derived = arrive == null && prev != null;
      if (derived) arrive = prev + (Number(s.travel) || 0);
      const depart = arrive == null ? null : arrive + (Number(s.stay) || 0);
      prev = depart;
      return { arrive, depart, derived };
    });
  }
  const mapsDir = params => 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', ...params });
  // One link per leg: the first stop walks from its own station; later legs leave from the previous venue.
  function legs(stops, stationOf) {
    return stops.map((s, i) => {
      if (i === 0) {
        const st = stationOf(s.station);
        return {
          label: `Walk from ${st ? st.name : 'the station'}`,
          url: st ? mapsDir({ origin: `${st.lat},${st.lng}`, destination: s.destination, travelmode: 'walking' }) : null,
          fromHere: mapsDir({ destination: s.destination, travelmode: 'transit' }),
        };
      }
      const prev = stops[i - 1], walk = prev.station === s.station;
      return {
        label: walk ? `Walk from ${prev.name}` : `Transit from ${prev.name}`,
        url: mapsDir({ origin: prev.destination, destination: s.destination, travelmode: walk ? 'walking' : 'transit' }),
      };
    });
  }

  // One alternate venue per stop, near the same station. Times, station and order never change;
  // useBackup swaps only the venue fields, keeping the old venue as the new backup.
  const VENUE = ['key', 'name', 'destination', 'mapsQuery', 'hours', 'osmHours', 'source', 'kind'];
  const venueOf = v => Object.fromEntries(VENUE.filter(k => v[k] !== undefined).map(k => [k, v[k]]));
  function setBackup(draft, index, venue) {
    const stop = draft.stops[index];
    if (!stop || !venue || venue.key === stop.key) return draft;
    return update(draft, index, { backup: venueOf(venue) });
  }
  const clearBackup = (draft, index) => ({ ...draft, stops: draft.stops.map((s, i) => { if (i !== index) return s; const { backup, ...rest } = s; return rest; }) });
  function useBackup(draft, index) {
    const stop = draft.stops[index];
    if (!stop?.backup) return draft;
    if (draft.stops.some((s, i) => i !== index && s.key === stop.backup.key)) return draft; // already its own stop
    const keep = Object.fromEntries(Object.entries(stop).filter(([k]) => !VENUE.includes(k) && k !== 'backup'));
    return { ...draft, stops: draft.stops.map((s, i) => (i === index ? { ...keep, ...stop.backup, backup: venueOf(stop) } : s)) };
  }

  // Following the day: progress.log records Done/Skip by stop key, so reordering or editing stops
  // never loses the position. The current stop is the first one not in the log.
  const logOf = draft => draft.progress?.log || [];
  function current(draft) {
    const marked = new Set(logOf(draft).map(e => e.key));
    const index = draft.stops.findIndex(s => !marked.has(s.key));
    return index < 0 ? null : { index, stop: draft.stops[index] };
  }
  function mark(draft, status) {
    const at = current(draft);
    if (!at) return draft;
    return { ...draft, progress: { log: [...logOf(draft), { key: at.stop.key, status }] } };
  }
  function undo(draft) {
    const log = logOf(draft);
    return log.length ? { ...draft, progress: { log: log.slice(0, -1) } } : draft;
  }
  function tally(draft) {
    const keys = new Set(draft.stops.map(s => s.key)), log = logOf(draft).filter(e => keys.has(e.key));
    return { done: log.filter(e => e.status === 'done').length, skipped: log.filter(e => e.status === 'skipped').length, total: draft.stops.length };
  }

  const api = { empty, add, move, remove, update, arrange, timeline, legs, toMinutes, toClock, setBackup, clearBackup, useBackup, current, mark, undo, tally };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycDay = api;
})(typeof window === 'undefined' ? globalThis : window);
