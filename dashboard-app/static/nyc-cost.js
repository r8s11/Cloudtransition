// What a visit costs, at a planned New York date and time. Four outcomes only:
// Free entry, Purchase required, Paid admission, Cost unknown. Free entry means getting in;
// it never implies a free event or permission to occupy a table.
(function (root) {
  const LABELS = { free: 'Free entry', purchase: 'Purchase required', paid: 'Paid admission', unknown: 'Cost unknown' };
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const weekday = date => { const [y, m, d] = date.split('-').map(Number); return DAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]; };
  const minutes = hhmm => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

  // record: {value, note, source, checked, rules?: [{value, note, days?, from?, until?, start?, end?}]}
  // A rule applies when the date is within [start, end] (YYYY-MM-DD), on one of `days`, and the time
  // is within [from, until) (HH:MM). The first matching rule wins; otherwise the base value applies.
  function at(record, when) {
    if (!record) return { value: 'unknown', label: LABELS.unknown };
    const rule = (record.rules || []).find(r =>
      (!r.start || r.start <= when.date) && (!r.end || when.date <= r.end) &&
      (!r.days || r.days.includes(weekday(when.date))) &&
      (!r.from || minutes(r.from) <= when.minutes) && (!r.until || when.minutes < minutes(r.until)));
    const chosen = rule || record;
    const value = LABELS[chosen.value] ? chosen.value : 'unknown';
    const later = !rule && (record.rules || []).filter(r => r.value === 'free').map(r => r.note);
    return {
      value, label: LABELS[value], note: chosen.note, source: chosen.source || record.source, checked: record.checked,
      otherTimes: later && later.length ? `Free at other times: ${later.join('; ')}` : '',
    };
  }
  const noPurchase = (record, when) => at(record, when).value === 'free';

  const api = { LABELS, at, noPurchase };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycCost = api;
})(typeof window === 'undefined' ? globalThis : window);
