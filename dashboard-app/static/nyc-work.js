// Work-session facts for NYC Explorer "Sit & work" places. Venue-published facts and the
// user's own dated observations stay separate; "Not reported" never means "No".
(function (root) {
  const ASPECTS = [
    ['seating', 'Seating'], ['laptops', 'Laptops allowed'], ['wifi', 'Wi-Fi'], ['outlets', 'Outlets'], ['quiet', 'Quiet'],
  ];
  const VALUES = { yes: 'Yes', limited: 'Limited', no: 'No' };

  // published: {aspect: {value, note?, source, checked}}; observed: {date, aspects: {aspect: value}} or null.
  function rows(published = {}, observed = null) {
    return ASPECTS.map(([id, label]) => {
      const pub = published[id] && VALUES[published[id].value] ? published[id] : null;
      const own = observed && VALUES[observed.aspects?.[id]] ? { value: observed.aspects[id], date: observed.date } : null;
      return { id, label, published: pub, observed: own };
    });
  }
  // A need is met only by an explicit "yes", from the venue or the user's own note. Unknown is excluded.
  function meets(published, observed, need) {
    if (!need) return true;
    return published?.[need]?.value === 'yes' || observed?.aspects?.[need] === 'yes';
  }
  function describe(row) {
    const parts = [];
    if (row.published) parts.push(`${VALUES[row.published.value]} (venue${row.published.note ? `: ${row.published.note}` : ''}, checked ${row.published.checked})`);
    if (row.observed) parts.push(`${VALUES[row.observed.value]} (your note, ${row.observed.date})`);
    return `${row.label}: ${parts.length ? parts.join(' · ') : 'Not reported'}`;
  }

  const api = { ASPECTS, VALUES, rows, meets, describe };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.nycWork = api;
})(typeof window === 'undefined' ? globalThis : window);
