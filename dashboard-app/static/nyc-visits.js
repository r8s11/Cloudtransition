// Visit history is shared by stations in the same MTA complex.
(function (root) {
  const key = id => `nyc-explorer.visit.${id}`;
  function read(storage, station) {
    const current = storage.getItem(key(`c${station.complex}`));
    const legacy = storage.getItem(key(station.id));
    if (legacy !== null && current === null) {
      try {
        storage.setItem(key(`c${station.complex}`), legacy);
        storage.removeItem(key(station.id));
      } catch { /* The old copy remains readable if migration cannot finish. */ }
      return legacy;
    }
    if (legacy !== null && legacy !== current) return legacy;
    if (legacy !== null) {
      try { storage.removeItem(key(station.id)); } catch { /* Both copies are identical. */ }
    }
    return current;
  }
  function count(storage, stations) {
    const visited = new Set();
    for (const station of stations) if (read(storage, station) !== null) visited.add(station.complex);
    return visited.size;
  }
  const api = { key, read, count };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycVisits = api;
})(typeof window === 'undefined' ? globalThis : window);
