// Nearest 2 train stops to a position, ranked on-device. Nothing here stores or sends coordinates.
(function (root) {
  const R = 6371000;
  const rad = d => d * Math.PI / 180;
  function meters(aLat, aLng, bLat, bLng) {
    const h = Math.sin(rad(bLat - aLat) / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(rad(bLng - aLng) / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function nearest(stations, lat, lng, count = 3) {
    return stations.map(station => ({ station, meters: meters(lat, lng, station.lat, station.lng) }))
      .sort((a, b) => a.meters - b.meters).slice(0, count);
  }
  // Straight-line only; never call it a walking time. Far results say so plainly.
  function label(m) {
    if (m < 1000) return `about ${Math.max(50, Math.round(m / 50) * 50)} m straight-line`;
    const km = `${(m / 1000).toFixed(1)} km straight-line`;
    if (m < 2000) return `${km}, not a short walk`;
    return `${km}, far from the 2 line; consider another route first`;
  }
  const api = { meters, nearest, label };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycNear = api;
})(typeof window === 'undefined' ? globalThis : window);
