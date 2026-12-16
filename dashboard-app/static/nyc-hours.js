// Opening-hours status for NYC Explorer venues, always in New York time.
// Pure functions: loaded as a classic script (window.nycHours) and by node in tests.
(function (root) {
  const ZONE = 'America/New_York';
  const STALE_DAYS = 90;
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  // New York wall-clock date and minutes for an instant, whatever the device time zone.
  function nyNow(instant = new Date()) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
      timeZone: ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    }).formatToParts(instant).map(p => [p.type, p.value]));
    return { date: `${parts.year}-${parts.month}-${parts.day}`, minutes: Number(parts.hour) * 60 + Number(parts.minute) };
  }
  const dayNumber = date => { const [y, m, d] = date.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
  const shiftDate = (date, by) => new Date((dayNumber(date) + by) * 864e5).toISOString().slice(0, 10);
  const weekday = date => DAYS[new Date(dayNumber(date) * 864e5).getUTCDay()];
  const toMinutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  function clock(minutes) {
    const m = ((minutes % 1440) + 1440) % 1440;
    if (m === 0) return 'midnight';
    if (m === 720) return 'noon';
    const h = Math.floor(m / 60), min = m % 60;
    return `${h % 12 || 12}${min ? ':' + String(min).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}`;
  }

  // A dated official exception replaces the weekly hours for that day.
  function dayRule(schedule, date) {
    const exception = (schedule.exceptions || []).find(e => e.date === date);
    return exception ? { hours: exception.hours, exception } : { hours: (schedule.weekly || {})[weekday(date)] || [] };
  }
  // Intervals as minutes from the start of `date`; a close at or before the open runs past midnight.
  function spans(hours, offset) {
    return hours.map(([open, close, last]) => {
      const s = toMinutes(open); let e = toMinutes(close);
      if (e <= s) e += 1440;
      return { s: s + offset, e: e + offset, last: last == null ? null : toMinutes(last) + (toMinutes(last) < s ? 1440 : 0) + offset };
    });
  }

  // `at` is New York wall time ({date, minutes}); `today` is the New York date used for staleness.
  function status(schedule, at, today) {
    if (!schedule) return { state: 'unknown', label: 'Hours unknown' };
    if (dayNumber(today) - dayNumber(schedule.checked) > STALE_DAYS) {
      return { state: 'unknown', label: `Hours unknown · last checked ${schedule.checked}`, source: schedule.source };
    }
    const closure = schedule.closure;
    if (closure && (!closure.from || closure.from <= at.date) && (!closure.until || at.date <= closure.until)) {
      return { state: 'closed', label: 'Closed', note: closure.note, source: closure.source || schedule.source };
    }
    const todayRule = dayRule(schedule, at.date);
    const current = [...spans(dayRule(schedule, shiftDate(at.date, -1)).hours, -1440).filter(x => x.e > 0), ...spans(todayRule.hours, 0)];
    const open = current.find(x => x.s <= at.minutes && at.minutes < x.e);
    const note = todayRule.exception?.note, source = todayRule.exception?.source;
    if (open) {
      if (open.s <= 0 && open.e >= 1440 && open.last == null) return { state: '24h', label: 'Open 24 hours', note, source };
      const closes = `${clock(open.e)}${open.e > 1440 ? ' (after midnight)' : ''}`;
      if (open.last != null && open.last < open.e) {
        return { state: 'open', label: at.minutes < open.last ? `Last entry ${clock(open.last)} · closes at ${closes}` : `Past last entry · closes at ${closes}`, note, source, closes: open.e, last: open.last };
      }
      return { state: 'open', label: `Closes at ${closes}`, note, source, closes: open.e };
    }
    const next = current.filter(x => x.s > at.minutes && x.s < 1440).sort((a, b) => a.s - b.s)[0];
    return { state: 'closed', label: next ? `Closed · opens at ${clock(next.s)}` : 'Closed', note, source };
  }

  // Does a planned visit (New York minutes on `date`) fit the venue's hours? Unknown hours never "fit".
  function visit(schedule, date, arrive, depart, today) {
    const s = status(schedule, { date, minutes: arrive }, today);
    if (s.state === 'unknown') return { state: 'check', label: 'Check hours', note: s.note };
    if (s.state === '24h') return { state: 'fits', label: 'Open 24 hours', note: s.note };
    if (s.state === 'closed') return { state: 'warn', label: `${s.label.replace(/^Closed/, `Closed at ${clock(arrive)}`)}`, note: s.note };
    if (s.last != null && arrive > s.last) return { state: 'warn', label: `Arrives after last entry (${clock(s.last)})`, note: s.note };
    if (depart > s.closes) return { state: 'warn', label: `Visit runs ${depart - s.closes} minutes past closing (${clock(s.closes)})`, note: s.note };
    return { state: 'fits', label: `Fits · closes at ${clock(s.closes)}`, note: s.note };
  }

  const api = { nyNow, status, visit, clock, STALE_DAYS };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycHours = api;
})(typeof window === 'undefined' ? globalThis : window);
