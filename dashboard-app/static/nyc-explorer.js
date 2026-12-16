(() => {
  const page = document.getElementById('page-nyc-explorer');
  const el = id => page.querySelector(`#nyc-${id}`);
  // Active lines from nyc-lines.json. The Line picker shows only when two or more are active.
  let lines = [], currentLine = '2';
  const lineOf = () => lines.find(l => l.id === currentLine);
  const onLine = s => s.lines[currentLine] != null;
  const lineStations = () => stations.filter(onLine);
  // A pick is attached to specific MTA stations, not a fuzzy match on its name.
  // Coordinates come from the OpenStreetMap object named in `osm` (checked 2026-11-29);
  // a pick without one stays address-only and never gets a pin.
  const picks = [
    { id: 'bpl-central', hours: 'bpl-central', stations: ['340', '341'], kind: 'work', name: 'Brooklyn Public Library · Central Library', address: '10 Grand Army Plaza, Brooklyn', why: 'Start in the public library for reading or laptop work. Check which floors are open.', source: 'https://www.bklynlibrary.org/locations/central', osm: 'way/250229992', lat: 40.6721323, lng: -73.9680884 },
    { id: 'prospect-park-gap', stations: ['340'], kind: 'do', name: 'Walk into Prospect Park', address: 'Grand Army Plaza entrance, Prospect Park, Brooklyn', why: 'Enter at Grand Army Plaza and follow the paths toward Long Meadow.', source: 'https://www.prospectpark.org/' },
    { id: 'bbg', stations: ['340', '341'], kind: 'see', name: 'Brooklyn Botanic Garden', address: '990 Washington Avenue, Brooklyn', why: 'Explore the garden collections. Check admission and seasonal access before visiting.', source: 'https://www.bbg.org/visit', osm: 'way/157016745', lat: 40.6677056, lng: -73.9646509 },
    { id: 'nypl-snfl', hours: 'nypl-snfl', stations: ['317'], kind: 'work', name: 'Stavros Niarchos Foundation Library', address: '455 Fifth Avenue, Manhattan', why: 'An indoor stop for reading and independent work. Check library hours before heading east.', source: 'https://www.nypl.org/locations/snfl', osm: 'way/265424467', lat: 40.7517043, lng: -73.981532 },
    { id: 'bryant-park', stations: ['317'], kind: 'do', name: 'Bryant Park activities', address: 'Bryant Park, Sixth Avenue and West 42nd Street, Manhattan', why: 'Browse the park program for a game, class or seasonal activity.', source: 'https://bryantpark.org/activities', osm: 'way/22727025', lat: 40.7537508, lng: -73.9835384 },
    { id: 'nypl-schwarzman', hours: 'nypl-schwarzman', stations: ['317'], kind: 'see', name: 'Schwarzman Building', address: '476 Fifth Avenue, Manhattan', why: 'See the library lions on Fifth Avenue. Check visitor access for the interior.', source: 'https://www.nypl.org/locations/schwarzman', osm: 'way/265302076', lat: 40.7532182, lng: -73.9822454 },
    { id: 'nypl-van-nest', hours: 'nypl-van-nest', stations: ['424'], kind: 'work', name: 'Pelham Parkway–Van Nest Library', address: '2147 Barnes Avenue, Bronx', why: 'Bring a book or laptop to this neighborhood library. Check branch hours before traveling.', source: 'https://www.nypl.org/locations/pelham-parkway-van-nest', osm: 'way/281726839', lat: 40.8548756, lng: -73.8641453 },
    { id: 'nypl-van-nest-programs', hours: 'nypl-van-nest', stations: ['424'], kind: 'do', name: 'Van Nest library programs', address: '2147 Barnes Avenue, Bronx', why: 'Check the branch calendar for a class or a community-room event.', source: 'https://www.nypl.org/locations/pelham-parkway-van-nest', osm: 'way/281726839', lat: 40.8548756, lng: -73.8641453 },
    { id: 'bronx-zoo-asia-gate', stations: ['427'], kind: 'see', name: 'Bronx Zoo · Asia Gate', address: 'Asia Gate, Boston Road and Bronx Park South, Bronx', why: 'Visit the zoo from its southern pedestrian entrance. Check tickets and gate hours.', source: 'https://bronxzoo.com/plan-your-visit/getting-here/transit', osm: 'node/1852162778', lat: 40.8444378, lng: -73.8772042 },
  ];
  // Venue-published work facts for Sit & work picks, keyed by pick id. Absent aspect = "Not reported".
  const BPL_WIFI = { source: 'https://www.bklynlibrary.org/wifi', checked: '2026-11-29' };
  const NYPL_HOME = { source: 'https://www.nypl.org/locations/snfl', checked: '2026-11-29' };
  const workFacts = {
    'bpl-central': {
      wifi: { value: 'yes', note: 'BPL wireless network', ...BPL_WIFI },
      laptops: { value: 'yes', note: 'BPL Wi-Fi policy covers patron laptops', ...BPL_WIFI },
      outlets: { value: 'yes', note: 'policy says laptops must be plugged into outlets safely', ...BPL_WIFI },
    },
    'nypl-snfl': {
      wifi: { value: 'yes', note: 'NYPL branches list Wi-Fi', ...NYPL_HOME },
      seating: { value: 'yes', note: 'rooftop terrace open-air seating', ...NYPL_HOME },
    },
    'nypl-van-nest': { wifi: { value: 'yes', note: 'NYPL branches list Wi-Fi', source: 'https://www.nypl.org/locations/pelham-parkway-van-nest', checked: '2026-11-29' } },
  };
  // Entry cost per pick id, read from each venue's own pages on 2026-11-29. No record = Cost unknown.
  const NYPL_ABOUT = { source: 'https://www.nypl.org/about', checked: '2026-11-29' };
  const costFacts = {
    'bpl-central': { value: 'free', note: 'BPL\'s mission is free and open access; some programs or rooms may need booking', source: 'https://www.bklynlibrary.org/about', checked: '2026-11-29' },
    'nypl-snfl': { value: 'free', note: 'NYPL: free and open access for everyone', ...NYPL_ABOUT },
    'nypl-van-nest': { value: 'free', note: 'NYPL: free and open access for everyone (branch temporarily closed)', ...NYPL_ABOUT },
    'nypl-van-nest-programs': { value: 'free', note: 'NYPL lists its programs as free; check each event', ...NYPL_ABOUT },
    'nypl-schwarzman': { value: 'free', note: 'Rose Main Reading Room open for research and quiet study; free tours, visiting hour 10–11 AM Mon–Sat', source: 'https://www.nypl.org/locations/schwarzman', checked: '2026-11-29' },
    'bryant-park': { value: 'free', note: 'Public park with free daily amenities; some activities, rink rentals and Winter Village vendors charge', source: 'https://bryantpark.org/', checked: '2026-11-29' },
    'bbg': { value: 'paid', note: 'Tickets sold on the Garden\'s site', source: 'https://www.bbg.org/visit', checked: '2026-11-29',
      rules: [{ value: 'paid', start: '2026-11-20', end: '2027-01-03', note: 'Daytime admission is pay-what-you-wish while Lightscape is installed (no minimum stated); Lightscape itself is ticketed' }] },
    'bronx-zoo-asia-gate': { value: 'paid', note: 'Adult $28.95, senior $26.95, child 3–12 $20.95, under 3 free; date-specific ticket required', source: 'https://bronxzoo.com/plan-your-visit/hours-and-rates', checked: '2026-11-29',
      rules: [{ value: 'free', days: ['wed'], note: 'Free Wednesday admission; reserve a free ticket in advance', source: 'https://bronxzoo.com/plan-your-visit/hours-and-rates' }] },
  };
  const categories = {
    work: { search: 'libraries and cafes', tags: ['[amenity~"^(library|cafe|coworking_space)$"]'] },
    do: { search: 'parks and cultural activities', tags: ['[leisure~"^(park|sports_centre|garden)$"]', '[amenity~"^(arts_centre|theatre)$"]'] },
    see: { search: 'museums and landmarks', tags: ['[tourism~"^(museum|attraction|artwork|gallery|viewpoint)$"]', '[historic~"^(memorial|monument)$"]'] },
  };
  // Official schedules from nyc-hours.json, keyed by a pick's `hours` id; empty means every venue reads "Hours unknown".
  let stations = [], station, pending, loading = false, schedules = {};
  // Places on screen for the selected station: guide picks first, then live results.
  let places = [], selected = null, view = 'list', mapMode = 'near', camera = null, tileErrors = 0;
  function link(label, href) {
    return Object.assign(document.createElement('a'), { textContent: label, href, target: '_blank', rel: 'noreferrer' });
  }
  const gmaps = query => 'https://www.google.com/maps/search/?' + new URLSearchParams({ api: '1', query });
  function directions(destination) {
    return 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', origin: `${station.lat},${station.lng}`, destination, travelmode: 'walking' });
  }
  function placeLinks(p) {
    return [link('Walking directions', directions(p.destination)), ' · ', link('Open in Google Maps', gmaps(p.mapsQuery)), ' · ', link(p.sourceLabel, p.source)];
  }
  // The planned moment is New York wall time, so a phone in another time zone sees the same day and closing time.
  function plannedTime() {
    const m = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})$/.exec(el('when').value);
    return m ? { date: m[1], minutes: Number(m[2]) * 60 + Number(m[3]) } : nycHours.nyNow();
  }
  function fillHours(node, p) {
    if (p.osmHours) { node.replaceChildren(`OpenStreetMap lists hours as “${p.osmHours}” (not checked; confirm with the venue).`); return; }
    const schedule = schedules[p.hours];
    const s = nycHours.status(schedule, plannedTime(), nycHours.nyNow().date);
    const parts = [s.label + (s.note ? ` · ${s.note}` : '')];
    if (s.state === 'unknown') parts.push(' · ', link('Check hours with the venue', s.source || p.source));
    else parts.push(` · official hours checked ${schedule.checked} · `, link('Hours source', s.source || schedule.source));
    node.dataset.state = s.state; node.replaceChildren(...parts);
  }
  function hoursLine(p) {
    const node = Object.assign(document.createElement('p'), { className: 'nyc-hours' });
    node.dataset.hours = p.key; fillHours(node, p); return node;
  }
  function paintHours() {
    for (const node of page.querySelectorAll('[data-hours]')) { const p = places.find(q => q.key === node.dataset.hours); if (p) fillHours(node, p); }
    for (const node of page.querySelectorAll('[data-cost]')) { const p = places.find(q => q.key === node.dataset.cost); if (p) fillCost(node, p); }
    applyNeed();
  }
  // Cost at the planned New York time; restrictions and the source sit beside the label.
  function fillCost(node, p) {
    const c = nycCost.at(p.cost, plannedTime());
    const parts = [`${c.label}${c.note ? ` · ${c.note}` : ''}`];
    if (c.otherTimes) parts.push(` · ${c.otherTimes}`);
    if (c.source) parts.push(` · checked ${c.checked} · `, link('Cost source', c.source));
    else parts.push(' · check with the venue');
    node.dataset.state = c.value; node.replaceChildren(...parts);
  }
  function costLine(p) {
    const node = Object.assign(document.createElement('p'), { className: 'nyc-cost' });
    node.dataset.cost = p.key; fillCost(node, p); return node;
  }
  function placeRow(p, n) {
    const li = document.createElement('li'); li.dataset.place = p.key;
    let heading;
    if (p.lat != null) {
      heading = Object.assign(document.createElement('button'), { type: 'button', className: 'nyc-place-name', textContent: `${n}. ${p.name}` });
      heading.setAttribute('aria-label', `${p.name}: show on map`);
      heading.addEventListener('click', () => selectPlace(p.key));
    } else {
      heading = document.createElement('strong'); heading.textContent = p.name;
    }
    const note = document.createElement('p'); note.textContent = p.detail;
    li.append(heading, note, hoursLine(p), costLine(p));
    if (p.address) { const a = document.createElement('p'); a.textContent = p.address; li.append(a); }
    if (p.lat == null) { const m = document.createElement('p'); m.className = 'nyc-meta'; m.textContent = 'Address only: no map pin.'; li.append(m); }
    const add = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost nyc-add-day', textContent: 'Add to day' });
    add.setAttribute('aria-label', `Add ${p.name} to your day`);
    add.addEventListener('click', () => addToDay(p));
    if (p.kind === 'work') li.append(workBlock(p));
    li.append(...placeLinks(p), add, saveButton(p));
    return li;
  }
  function addPlaces(list, target) {
    for (const p of list) { places.push(p); p.n = places.filter(q => q.lat != null).length; }
    target.append(...list.map(p => placeRow(p, p.n)));
    applyNeed();
  }

  // Work fit: venue facts plus the user's own dated notes, stored per venue so every stop that
  // reaches the venue shows the same note. A note is a past observation, not current availability.
  const workKey = key => `nyc-explorer.work.${key}`;
  function readObserved(key) {
    try { return JSON.parse(localStorage.getItem(workKey(key))); } catch { return null; }
  }
  function paintWork(p) {
    for (const ul of page.querySelectorAll('[data-work]')) {
      if (ul.dataset.work !== p.key) continue;
      ul.replaceChildren(...nycWork.rows(p.work, readObserved(p.key)).map(r => Object.assign(document.createElement('li'), { textContent: nycWork.describe(r) })));
    }
  }
  function workBlock(p) {
    const box = Object.assign(document.createElement('div'), { className: 'nyc-work' });
    const facts = Object.assign(document.createElement('ul'), { className: 'nyc-work-facts' }); facts.dataset.work = p.key;
    const own = document.createElement('details');
    const sum = document.createElement('summary'); sum.textContent = 'Your observation';
    const form = document.createElement('form'), observed = readObserved(p.key);
    const status = Object.assign(document.createElement('p'), { className: 'nyc-meta' }); status.setAttribute('role', 'status');
    const date = Object.assign(document.createElement('input'), { type: 'date', required: true, value: observed?.date || nycHours.nyNow().date });
    const dl = document.createElement('label'); dl.append('Observed on', date); form.append(dl);
    const selects = {};
    for (const [id, label] of nycWork.ASPECTS) {
      const sel = document.createElement('select');
      sel.append(new Option('Not noted', ''), ...Object.entries(nycWork.VALUES).map(([v, t]) => new Option(t, v)));
      sel.value = observed?.aspects?.[id] || ''; selects[id] = sel;
      const l = document.createElement('label'); l.append(label, sel); form.append(l);
    }
    const save = Object.assign(document.createElement('button'), { type: 'submit', className: 'action-btn', textContent: 'Save observation' });
    const clear = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: 'Remove observation' });
    const actions = Object.assign(document.createElement('div'), { className: 'nyc-actions' }); actions.append(save, clear);
    form.append(actions);
    const write = value => {
      try {
        if (value) localStorage.setItem(workKey(p.key), JSON.stringify(value)); else localStorage.removeItem(workKey(p.key));
        status.textContent = value ? 'Saved in this browser.' : 'Removed.';
      } catch { status.textContent = 'This browser cannot save notes.'; }
      paintWork(p); applyNeed();
    };
    form.addEventListener('submit', e => {
      e.preventDefault();
      const aspects = Object.fromEntries(Object.entries(selects).filter(([, s]) => s.value).map(([id, s]) => [id, s.value]));
      write(Object.keys(aspects).length ? { date: date.value, aspects } : null);
    });
    clear.addEventListener('click', () => { Object.values(selects).forEach(s => { s.value = ''; }); write(null); });
    const hint = Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: 'Private to this browser. A past observation is not current seat availability.' });
    own.append(sum, hint, form, status);
    box.append(facts, own);
    queueMicrotask(() => paintWork(p));
    return box;
  }
  function applyNeed() {
    const need = el('need').value, free = el('free-only').checked, when = plannedTime();
    let shown = 0, total = 0;
    for (const li of page.querySelectorAll('#nyc-guide [data-place], #nyc-live [data-place]')) {
      const p = places.find(q => q.key === li.dataset.place);
      if (!p) continue;
      total++;
      const workOk = p.kind !== 'work' || nycWork.meets(p.work, readObserved(p.key), need);
      const costOk = !free || nycCost.noPurchase(p.cost, when);
      li.hidden = !(workOk && costOk); if (!li.hidden) shown++;
    }
    el('need-row').hidden = el('category').value !== 'work';
    el('need-clear').hidden = !need && !free;
    const label = nycWork.ASPECTS.find(([id]) => id === need)?.[1].toLowerCase();
    const parts = [need ? `confirmed ${label}` : '', free ? 'free entry at the planned time' : ''].filter(Boolean).join(' and ');
    el('need-status').textContent = parts ? `Showing ${shown} of ${total} places with ${parts}. Not reported and Cost unknown count as unconfirmed.` : '';
    if (selected && page.querySelector(`[data-place="${CSS.escape(selected)}"]`)?.hidden) selected = null;
    if (view === 'map') drawMap();
  }

  // Day plan: one dated draft in this browser, separate from visit history. Station browsing never reorders it.
  const DAY_KEY = 'nyc-explorer.day';
  let day = null, dayStored = true;
  const stationOf = id => stations.find(s => s.id === id);
  function readDay() {
    try { day = JSON.parse(localStorage.getItem(DAY_KEY)); } catch { dayStored = false; day = null; }
    if (!day || !Array.isArray(day.stops) || !/^\d{4}-\d{2}-\d{2}$/.test(day.date || '')) day = nycDay.empty(nycHours.nyNow().date);
  }
  function saveDay(next, message = '') {
    day = next;
    try { localStorage.setItem(DAY_KEY, JSON.stringify(day)); dayStored = true; } catch { dayStored = false; }
    renderDay(message);
  }
  // `p.station` is set on saved places; otherwise the place belongs to the station being browsed.
  // A stop remembers the line it was planned on, so Arrange sorts each line's stops separately.
  function addToDay(p) {
    const stationId = p.station || station?.id;
    if (!stationId) return;
    const st = stationOf(stationId), line = !st || onLine(st) ? currentLine : Object.keys(st.lines)[0];
    const { draft, added } = nycDay.add(day, { key: p.key, name: p.name, station: stationId, line, destination: p.destination, mapsQuery: p.mapsQuery, hours: p.hours, osmHours: p.osmHours, source: p.source, kind: p.kind });
    if (added) saveDay(draft, `Added ${p.name} to your day.`); else renderDay(`${p.name} is already in your day.`);
  }

  // Saved for later: one entry per venue key, separate from the dated day and from visits.
  // Everything needed to plan it is copied in, so it works without searching again.
  const SAVED_KEY = 'nyc-explorer.saved';
  let saved = [];
  function readSaved() {
    try { const v = JSON.parse(localStorage.getItem(SAVED_KEY)); saved = Array.isArray(v) ? v : []; } catch { saved = []; }
  }
  function writeSaved(next, message) {
    saved = next;
    let ok = true;
    try { localStorage.setItem(SAVED_KEY, JSON.stringify(saved)); } catch { ok = false; }
    renderSaved(ok ? message : 'This browser cannot save places; the list lasts until you reload.');
    paintSaveButtons();
  }
  const isSaved = key => saved.some(s => s.key === key);
  function toggleSave(p) {
    if (isSaved(p.key)) { writeSaved(saved.filter(s => s.key !== p.key), `Removed ${p.name} from saved places.`); return; }
    if (!station) return;
    const keep = { key: p.key, name: p.name, station: station.id, destination: p.destination, mapsQuery: p.mapsQuery, source: p.source, sourceLabel: p.sourceLabel, hours: p.hours, osmHours: p.osmHours, kind: p.kind, saved: nycHours.nyNow().date };
    writeSaved([...saved, keep], `Saved ${p.name} for later.`);
  }
  function saveButton(p) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost nyc-save' });
    b.dataset.save = p.key; b.addEventListener('click', () => toggleSave(p));
    paintSaveButton(b, p); return b;
  }
  function paintSaveButton(b, p) {
    const on = isSaved(b.dataset.save);
    b.textContent = on ? 'Saved ✓' : 'Save for later'; b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', `${on ? 'Remove' : 'Save'} ${p?.name || ''} ${on ? 'from saved places' : 'for later'}`.replace(/\s+/g, ' '));
  }
  function paintSaveButtons() {
    for (const b of page.querySelectorAll('[data-save]')) paintSaveButton(b, places.find(q => q.key === b.dataset.save) || saved.find(s => s.key === b.dataset.save));
  }
  function renderSaved(message = '') {
    el('saved-status').textContent = message || (saved.length ? '' : 'Nothing saved yet. Use Save for later on a place.');
    el('saved-list').replaceChildren(...saved.map(s => {
      const li = document.createElement('li');
      li.append(Object.assign(document.createElement('strong'), { textContent: s.name }),
        Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: `${stationOf(s.station)?.name || 'Unknown'} station · saved ${s.saved}` }));
      const add = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: 'Add to day' });
      add.setAttribute('aria-label', `Add ${s.name} to your day`); add.addEventListener('click', () => addToDay(s));
      const rm = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: 'Remove' });
      rm.setAttribute('aria-label', `Remove ${s.name} from saved places`); rm.addEventListener('click', () => toggleSave(s));
      const actions = Object.assign(document.createElement('div'), { className: 'nyc-actions' }); actions.append(add, rm);
      li.append(link('Open in Google Maps', gmaps(s.mapsQuery)), ' · ', link(s.sourceLabel || 'Source', s.source), actions);
      return li;
    }));
  }
  function field(label, attrs, onChange) {
    const input = Object.assign(document.createElement('input'), attrs);
    input.addEventListener('change', () => onChange(input.value));
    const l = document.createElement('label'); l.append(label, input); return l;
  }
  function dayRow(s, i, t, leg) {
    const li = document.createElement('li');
    const h = document.createElement('strong'); h.textContent = `${i + 1}. ${s.name}`;
    const where = Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: `${stationOf(s.station)?.name || 'Unknown'} station` });
    const fields = document.createElement('div'); fields.className = 'nyc-day-fields';
    fields.append(field('Arrive', { type: 'time', value: s.arrive || '' }, v => saveDay(nycDay.update(day, i, { arrive: v }))));
    fields.append(field('Visit (min)', { type: 'number', min: 0, max: 720, step: 5, value: s.stay }, v => saveDay(nycDay.update(day, i, { stay: Math.max(0, Number(v) || 0) }))));
    if (i > 0) fields.append(field('Your travel allowance (min)', { type: 'number', min: 0, max: 240, step: 5, value: s.travel }, v => saveDay(nycDay.update(day, i, { travel: Math.max(0, Number(v) || 0) }))));
    const timing = document.createElement('p'), fit = document.createElement('p'); fit.className = 'nyc-hours';
    if (t.arrive == null) {
      timing.textContent = i ? 'Set an arrival time or a travel allowance after a timed stop.' : 'Set an arrival time.';
    } else {
      timing.textContent = `Arrive ${nycHours.clock(t.arrive)}${t.derived ? ' (previous departure + your allowance)' : ''} · leave ${nycHours.clock(t.depart)}`;
      paintFit(fit, s, t);
    }
    const links = document.createElement('p');
    if (leg.url) links.append(link(leg.label, leg.url)); else links.append(leg.label);
    if (leg.fromHere) links.append(' · ', link('From here', leg.fromHere));
    const actions = document.createElement('div'); actions.className = 'nyc-actions';
    for (const [text, label, disabled, run] of [
      ['Up', `Move ${s.name} earlier`, i === 0, () => saveDay(nycDay.move(day, i, -1))],
      ['Down', `Move ${s.name} later`, i === day.stops.length - 1, () => saveDay(nycDay.move(day, i, 1))],
      ['Remove', `Remove ${s.name} from your day`, false, () => saveDay(nycDay.remove(day, i), `Removed ${s.name}.`)],
    ]) {
      const b = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: text, disabled });
      b.setAttribute('aria-label', label); b.addEventListener('click', run); actions.append(b);
    }
    li.append(h, where, fields, timing, fit, links, actions);
    if (venueKind(s) === 'work') li.append(backupBlock(s, i, t));
    return li;
  }
  function paintFit(node, venue, t) {
    const v = venue.osmHours ? { state: 'check', label: `Check hours · OpenStreetMap lists “${venue.osmHours}”` } : nycHours.visit(schedules[venue.hours], day.date, t.arrive, t.depart, nycHours.nyNow().date);
    node.dataset.state = v.state; node.textContent = v.label + (v.note ? ` · ${v.note}` : '');
  }
  // Stops added before backups existed carry no kind; a curated pick still knows its own.
  const venueKind = v => v.kind || picks.find(p => `pick:${p.id}` === v.key)?.kind;
  // Backup candidates: work places near the stop's own station that are known without a new search.
  function backupCandidates(s) {
    const fromPicks = picks.filter(p => p.kind === 'work' && p.stations.includes(s.station))
      .map(p => ({ key: `pick:${p.id}`, name: p.name, destination: p.address, mapsQuery: `${p.name}, ${p.address}`, hours: p.hours, source: p.source, kind: 'work' }));
    const fromSaved = saved.filter(v => v.station === s.station && venueKind(v) === 'work').map(v => ({ ...v, kind: 'work' }));
    const fromLive = station?.id === s.station ? places.filter(p => p.live && p.kind === 'work') : [];
    const taken = new Set(day.stops.map(x => x.key));
    const seen = new Set();
    return [...fromPicks, ...fromSaved, ...fromLive].filter(v => !taken.has(v.key) && !seen.has(v.key) && seen.add(v.key));
  }
  function backupBlock(s, i, t) {
    const box = Object.assign(document.createElement('div'), { className: 'nyc-backup' });
    const st = stationOf(s.station);
    if (!s.backup) {
      const options = backupCandidates(s);
      if (!options.length) {
        box.append(Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: `No other work place near ${st?.name || 'this station'} yet. Save one or run a nearby search there to offer a backup.` }));
        return box;
      }
      const sel = document.createElement('select');
      sel.append(new Option('No backup', ''), ...options.map(v => new Option(v.name, v.key)));
      sel.addEventListener('change', () => {
        const v = options.find(o => o.key === sel.value);
        if (v) saveDay(nycDay.setBackup(day, i, v), `Backup for ${s.name}: ${v.name}.`);
      });
      const l = document.createElement('label'); l.append(`Backup if ${s.name} is full`, sel); box.append(l);
      return box;
    }
    const b = s.backup, fit = Object.assign(document.createElement('p'), { className: 'nyc-hours' });
    box.append(Object.assign(document.createElement('p'), { textContent: `Backup: ${b.name}` }));
    if (t.arrive != null) paintFit(fit, b, t); else fit.textContent = 'Set an arrival time to check the backup’s hours.';
    box.append(fit);
    if (st) { const p = document.createElement('p'); p.append(link(`Walk from ${st.name}`, 'https://www.google.com/maps/dir/?' + new URLSearchParams({ api: '1', origin: `${st.lat},${st.lng}`, destination: b.destination, travelmode: 'walking' }))); box.append(p); }
    const actions = Object.assign(document.createElement('div'), { className: 'nyc-actions' });
    const use = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: 'Use backup' });
    use.setAttribute('aria-label', `Use ${b.name} instead of ${s.name}`);
    use.addEventListener('click', () => {
      const next = nycDay.useBackup(day, i);
      if (next === day) { renderDay(`${b.name} is already a stop in your day.`); return; }
      saveDay(next, `Switched to ${b.name}; ${s.name} is now the backup. Hours rechecked; seat availability is unknown.`);
    });
    const rm = Object.assign(document.createElement('button'), { type: 'button', className: 'action-btn action-btn-ghost', textContent: 'Remove backup' });
    rm.setAttribute('aria-label', `Remove backup ${b.name}`);
    rm.addEventListener('click', () => saveDay(nycDay.clearBackup(day, i), `Removed backup ${b.name}.`));
    actions.append(use, rm); box.append(actions);
    box.append(Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: 'A backup is a plan, not a seat: neither place’s seating is known.' }));
    return box;
  }
  function renderDay(message = '') {
    el('day-date').value = day.date;
    const times = nycDay.timeline(day.stops), legs = nycDay.legs(day.stops, stationOf);
    el('day-status').textContent = [message,
      dayStored ? '' : 'This browser cannot save the day; it lasts until you reload.',
      day.stops.length ? '' : 'No stops yet. Use Add to day on a place.'].filter(Boolean).join(' ');
    el('day-arrange').disabled = day.stops.length < 2; el('day-clear').disabled = !day.stops.length;
    el('day-list').replaceChildren(...day.stops.map((s, i) => dayRow(s, i, times[i], legs[i])));
    if (stations.length) renderSaved();
    renderNext(times, legs);
  }
  // One-handed view of the day: the first stop not yet marked Done or Skipped.
  function renderNext(times, legs) {
    const box = el('next'), body = el('next-body');
    box.hidden = !day.stops.length;
    if (!day.stops.length) return;
    const at = nycDay.current(day), tally = nycDay.tally(day);
    el('next-done').disabled = el('next-skip').disabled = !at;
    el('next-undo').disabled = !day.progress?.log?.length;
    if (!at) {
      body.replaceChildren(Object.assign(document.createElement('p'), { className: 'nyc-next-name', textContent: 'Day finished' }),
        Object.assign(document.createElement('p'), { textContent: `${tally.done} done, ${tally.skipped} skipped of ${tally.total}.` }));
      return;
    }
    const { index, stop } = at, t = times[index], leg = legs[index], st = stationOf(stop.station);
    const rows = [
      Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: `Stop ${index + 1} of ${day.stops.length} · ${day.date}` }),
      Object.assign(document.createElement('p'), { className: 'nyc-next-name', textContent: stop.name }),
      Object.assign(document.createElement('p'), { textContent: `${st?.name || 'Unknown'} station` }),
      Object.assign(document.createElement('p'), { textContent: t.arrive == null ? 'No planned arrival yet' : `Arrive ${nycHours.clock(t.arrive)} · leave ${nycHours.clock(t.depart)}` }),
    ];
    const fit = Object.assign(document.createElement('p'), { className: 'nyc-hours' });
    if (t.arrive != null) paintFit(fit, stop, t);
    else { const s = stop.osmHours ? null : nycHours.status(schedules[stop.hours], plannedTime(), nycHours.nyNow().date); fit.textContent = s ? s.label : `Check hours · OpenStreetMap lists “${stop.osmHours}”`; }
    rows.push(fit);
    if (leg.url) rows.push(Object.assign(link(`Directions: ${leg.label}`, leg.url), { className: 'action-btn nyc-next-go' }));
    if (leg.fromHere) { const p = document.createElement('p'); p.append(link('Directions from where you are', leg.fromHere)); rows.push(p); }
    body.replaceChildren(...rows);
  }
  // A tap that disables the focused button (the last Done/Skip, or the first Undo) hands focus to
  // the control that still makes sense, so keyboard users are never dropped to the page top.
  function stepDay(next, message) {
    const was = document.activeElement;
    saveDay(next, message);
    if (was?.disabled) (el('next-done').disabled ? el('next-undo') : el('next-done')).focus();
  }
  function cancelSearch() {
    pending?.abort(); pending = null;
    places = places.filter(p => !p.live); el('live').replaceChildren(); el('live-status').textContent = '';
    el('search').disabled = !station;
  }
  function renderPlaces() {
    cancelSearch(); places = []; selected = null; el('guide').replaceChildren(); el('fallback').hidden = !station;
    if (!station) { el('context').textContent = 'Choose a station to see places.'; drawMap(); return; }
    const category = el('category').value;
    const rows = picks.filter(p => p.stations.includes(station.id) && p.kind === category);
    el('context').textContent = rows.length ? `Near ${station.name} · ${station.borough}` : `No guide pick for ${station.name} in this category. Try the nearby search.`;
    addPlaces(rows.map(p => ({ key: `pick:${p.id}`, name: p.name, detail: p.why, address: p.address, destination: p.address, mapsQuery: `${p.name}, ${p.address}`, source: p.source, sourceLabel: 'Venue information', lat: p.lat, lng: p.lng, hours: p.hours, kind: p.kind, work: workFacts[p.id], cost: costFacts[p.id] })), el('guide'));
    el('fallback').href = gmaps(`${categories[category].search} near ${station.name} ${currentLine} subway station, ${station.borough}, New York`);
    mapMode = 'near'; fitMap();
  }
  async function liveSearch() {
    if (!station) return;
    cancelSearch(); const request = new AbortController(); pending = request;
    el('search').disabled = true; el('live-status').textContent = 'Searching OpenStreetMap…';
    const timer = setTimeout(() => request.abort(), 15000);
    try {
      const tags = categories[el('category').value].tags;
      const body = tags.map(tag => `nwr(around:1000,${station.lat},${station.lng})${tag}[name];`).join('');
      const params = new URLSearchParams({ data: `[out:json][timeout:10];(${body});out center 35;` });
      const res = await fetch(`https://maps.mail.ru/osm/tools/overpass/api/interpreter?${params}`, { signal: request.signal, credentials: 'omit', referrerPolicy: 'no-referrer', headers: {Accept: 'application/json'} });
      if (!res.ok) throw Error();
      const data = await res.json();
      if (pending !== request) return;
      if (!Array.isArray(data.elements) || data.remark) throw Error();
      const rows = [];
      for (const item of data.elements) {
        const { lat, lon } = item.center || item;
        if (!Number.isFinite(lat) || !Number.isFinite(lon) || !item.tags?.name || !['node','way','relation'].includes(item.type) || !Number.isSafeInteger(item.id)) continue;
        const dist = Math.hypot((lat - station.lat) * 111200, (lon - station.lng) * 111200 * Math.cos(station.lat * Math.PI / 180));
        if (dist <= 1000) rows.push({ item, lat, lon, dist });
      }
      rows.sort((a,b) => a.dist - b.dist);
      addPlaces(rows.slice(0, 12).map(({item, lat, lon, dist}) => {
        const kind = item.tags.amenity || item.tags.leisure || item.tags.tourism || item.tags.historic || 'Place';
        const street = [item.tags['addr:housenumber'], item.tags['addr:street']].filter(Boolean).join(' ');
        return { key: `osm:${item.type}/${item.id}`, live: true, name: item.tags.name, detail: `${kind.replaceAll('_',' ')} · about ${Math.round(dist / 10) * 10} m straight-line`,
          address: '', destination: `${lat},${lon}`, mapsQuery: street ? `${item.tags.name}, ${street}, New York` : `${lat},${lon}`,
          source: `https://www.openstreetmap.org/${item.type}/${item.id}`, sourceLabel: 'OSM listing', lat, lng: lon, osmHours: item.tags.opening_hours, kind: el('category').value };
      }), el('live'));
      el('live-status').textContent = rows.length ? `${Math.min(12, rows.length)} nearby · © OpenStreetMap contributors` : 'No named places found within 1 km. Try another category or search in Maps.';
      mapMode = 'near'; fitMap();
    } catch {
      if (pending === request) el('live-status').textContent = 'Live search unavailable. Try again or search in Maps.';
    } finally {
      clearTimeout(timer); if (pending === request) { pending = null; el('search').disabled = false; }
    }
  }

  // Map: OSM raster tiles in Web Mercator, drawn by hand so nothing loads until Map opens.
  const TILE = 256;
  const project = (lat, lng, z) => {
    const s = TILE * 2 ** z, r = Math.sin(lat * Math.PI / 180);
    return { x: (lng + 180) / 360 * s, y: (0.5 - Math.log((1 + r) / (1 - r)) / (4 * Math.PI)) * s };
  };
  function fitMap() {
    const box = el('canvas');
    if (view !== 'map' || !station || !box.clientWidth) { drawMap(); return; }
    const pts = mapMode === 'line' ? stations : [station, ...places.filter(p => p.lat != null)];
    const W = box.clientWidth - 48, H = box.clientHeight - 48;
    let z = 17;
    for (; z > 9; z--) {
      const xy = pts.map(p => project(p.lat, p.lng, z));
      const xs = xy.map(p => p.x), ys = xy.map(p => p.y);
      if (Math.max(...xs) - Math.min(...xs) <= W && Math.max(...ys) - Math.min(...ys) <= H) break;
    }
    const xy = pts.map(p => project(p.lat, p.lng, z)), xs = xy.map(p => p.x), ys = xy.map(p => p.y);
    camera = { z, cx: (Math.max(...xs) + Math.min(...xs)) / 2, cy: (Math.max(...ys) + Math.min(...ys)) / 2 };
    drawMap();
  }
  function marker(className, label, x, y, onClick, pressed) {
    const b = Object.assign(document.createElement('button'), { type: 'button', className });
    b.style.left = `${x}px`; b.style.top = `${y}px`;
    b.setAttribute('aria-label', label); b.title = label;
    if (pressed !== undefined) b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', onClick);
    return b;
  }
  function drawMap() {
    const box = el('canvas'), layer = el('layer');
    layer.replaceChildren(); layer.style.transform = '';
    el('pin-detail').hidden = true;
    if (view !== 'map' || !station || !camera) return;
    const W = box.clientWidth, H = box.clientHeight, { z, cx, cy } = camera, n = 2 ** z;
    const x0 = cx - W / 2, y0 = cy - H / 2;
    tileErrors = 0; el('map-status').textContent = '';
    // The server only serves tiles near the 2 line (config.TILE_BBOX: stations + 2 km). Skip tiles
    // outside a slightly smaller box so an expected 404 never reads as "tiles did not load".
    const lat = stations.map(s => s.lat), lng = stations.map(s => s.lng), m = 1.9 / 111.2;
    const ne = project(Math.max(...lat) + m, Math.max(...lng) + m / Math.cos(0.7116), z);
    const sw = project(Math.min(...lat) - m, Math.min(...lng) - m / Math.cos(0.7116), z);
    const served = (tx, ty) => (tx + 1) * TILE > sw.x && tx * TILE < ne.x && (ty + 1) * TILE > ne.y && ty * TILE < sw.y;
    for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + W) / TILE); tx++) {
      for (let ty = Math.max(0, Math.floor(y0 / TILE)); ty <= Math.min(n - 1, Math.floor((y0 + H) / TILE)); ty++) {
        if (!served(tx, ty)) continue;
        // Tiles come from this server (routes/tiles.py), which fetches and caches them from OSM.
        const img = Object.assign(new Image(TILE, TILE), { alt: '', className: 'nyc-tile', draggable: false });
        img.style.left = `${tx * TILE - x0}px`; img.style.top = `${ty * TILE - y0}px`;
        img.onerror = () => { if (++tileErrors === 1) el('map-status').textContent = 'Map tiles did not load. The list and directions still work.'; };
        img.src = `/tiles/osm/${z}/${((tx % n) + n) % n}/${ty}.png`;
        layer.append(img);
      }
    }
    // The chosen line draws its route in its own color; other active lines' stations stay plain squares.
    const active = new Set(lines.map(l => l.id));
    const ordered = lineStations().sort((a, b) => a.lines[currentLine] - b.lines[currentLine]);
    const others = stations.filter(s => !onLine(s) && Object.keys(s.lines).some(id => active.has(id)));
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'nyc-route'); svg.setAttribute('aria-hidden', 'true');
    const line = document.createElementNS(svg.namespaceURI, 'polyline');
    line.setAttribute('points', ordered.map(s => { const p = project(s.lat, s.lng, z); return `${p.x - x0},${p.y - y0}`; }).join(' '));
    svg.append(line); layer.append(svg);
    for (const s of others) {
      const p = project(s.lat, s.lng, z), served = Object.keys(s.lines).filter(id => active.has(id));
      layer.append(marker('nyc-station-marker is-other', `Station: ${s.name} (${served.join(', ')} train)`, p.x - x0, p.y - y0, () => { setLine(served[0]); pickStation(s.id); }));
    }
    for (const s of ordered) {
      const p = project(s.lat, s.lng, z);
      const here = s.id === station.id;
      const m = marker(`nyc-station-marker${here ? ' is-here' : ''}`, `Station: ${s.name}${here ? ' (selected)' : ''}`, p.x - x0, p.y - y0, () => pickStation(s.id));
      if (here) { const t = document.createElement('span'); t.textContent = s.name; m.append(t); }
      layer.append(m);
    }
    for (const place of places) {
      if (place.lat == null || page.querySelector(`[data-place="${CSS.escape(place.key)}"]`)?.hidden) continue;
      const p = project(place.lat, place.lng, z);
      const m = marker('nyc-pin', `Place ${place.n}: ${place.name}`, p.x - x0, p.y - y0, () => selectPlace(place.key), place.key === selected);
      m.textContent = place.n; layer.append(m);
    }
    showPinDetail();
  }
  function showPinDetail() {
    const p = places.find(q => q.key === selected), box = el('pin-detail');
    for (const li of page.querySelectorAll('[data-place]')) li.classList.toggle('is-selected', li.dataset.place === selected);
    if (!p) return;
    const h = document.createElement('strong'); h.textContent = `${p.n}. ${p.name}`;
    const d = document.createElement('p'); d.textContent = p.address || p.detail;
    box.replaceChildren(h, d, hoursLine(p), ...placeLinks(p), ' ', saveButton(p)); box.hidden = false;
  }
  function selectPlace(key) {
    selected = key;
    if (view !== 'map') setView('map'); else drawMap();
    page.querySelector(`[data-place="${CSS.escape(key)}"]`)?.scrollIntoView({ block: 'nearest' });
  }
  function pickStation(id) {
    if (![...el('station').options].some(o => o.value === id)) { el('query').value = ''; el('borough').value = ''; filterStations(); }
    el('station').value = id; selectStation();
  }
  // One location request per click; the position lives only inside this call.
  function locate() {
    const status = el('locate-status'), list = el('nearest');
    list.replaceChildren();
    if (!navigator.geolocation) { status.textContent = 'This browser cannot share a location. Pick a station from the list.'; return; }
    el('locate').disabled = true; status.textContent = 'Asking for your location…';
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      el('locate').disabled = false;
      const ranked = nycNear.nearest(lineStations(), coords.latitude, coords.longitude);
      status.textContent = `Nearest ${currentLine} stops by straight-line distance. Pick one:`;
      list.replaceChildren(...ranked.map(({ station: s, meters }) => {
        const li = document.createElement('li');
        const b = Object.assign(document.createElement('button'), { type: 'button', className: 'nyc-place-name', textContent: `${s.name} · ${s.borough}` });
        b.addEventListener('click', () => { pickStation(s.id); list.replaceChildren(); status.textContent = `Selected ${s.name}.`; });
        li.append(b, Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: nycNear.label(meters) }));
        return li;
      }));
    }, err => {
      el('locate').disabled = false;
      status.textContent = ({ 1: 'Location permission denied.', 3: 'Location timed out.' }[err.code] || 'Location unavailable.') + ' Pick a station from the list.';
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }
  function setView(next) {
    view = next;
    el('view-list').setAttribute('aria-pressed', String(view === 'list'));
    el('view-map').setAttribute('aria-pressed', String(view === 'map'));
    el('mapview').hidden = view !== 'map';
    fitMap();
  }
  function zoom(by) {
    if (!camera) return;
    const z = Math.min(18, Math.max(10, camera.z + by)), k = 2 ** (z - camera.z);
    camera = { z, cx: camera.cx * k, cy: camera.cy * k }; drawMap();
  }
  function pan(dx, dy) { if (camera) { camera.cx += dx; camera.cy += dy; drawMap(); } }
  {
    // The canvas owns its gestures: app.js skips tab switching inside [data-gesture-owner].
    const box = el('canvas'); let drag = null;
    box.addEventListener('pointerdown', e => {
      if (e.target.closest('button') || !camera) return;
      drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; box.setPointerCapture(e.pointerId);
    });
    box.addEventListener('pointermove', e => {
      if (drag?.id === e.pointerId) el('layer').style.transform = `translate(${e.clientX - drag.x}px, ${e.clientY - drag.y}px)`;
    });
    const end = e => {
      if (drag?.id !== e.pointerId) return;
      const dx = drag.x - e.clientX, dy = drag.y - e.clientY; drag = null;
      if (Math.abs(dx) + Math.abs(dy) > 2) pan(dx, dy); else el('layer').style.transform = '';
    };
    box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
    box.addEventListener('wheel', e => { e.preventDefault(); if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) zoom(e.deltaY < 0 ? 1 : -1); else pan(e.deltaX, 0); }, { passive: false });
    box.addEventListener('keydown', e => {
      const step = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] }[e.key];
      if (step && e.target === box) { e.preventDefault(); pan(...step); }
      else if ((e.key === '+' || e.key === '=') && e.target === box) zoom(1);
      else if (e.key === '-' && e.target === box) zoom(-1);
    });
  }

  function showVisit() {
    const now = new Date(); now.setMinutes(now.getMinutes() - now.getTimezoneOffset());
    let visit = null;
    try {
      visit = JSON.parse(nycVisits.read(localStorage, station));
      const line = lineStations(), complexes = new Set(line.map(s => s.complex)).size;
      el('progress').textContent = `${nycVisits.count(localStorage, line)} of ${complexes} station complexes visited`;
    } catch { el('progress').textContent = 'Visit history unavailable in this browser.'; }
    el('date').value = visit?.date || now.toISOString().slice(0,16); el('note').value = visit?.note || '';
    el('log-label').textContent = visit ? 'Edit recorded visit' : 'Record a visit'; el('remove').hidden = !visit;
  }
  function selectStation() {
    station = stations.find(s => s.id === el('station').value);
    el('save-status').textContent = ''; el('station-detail').hidden = !station;
    el('log').open = false;
    if (station) { showVisit(); showEntrances(); el('station-gmaps').href = gmaps(`${station.lat},${station.lng}`); }
    renderPlaces();
  }
  // Published entrances from nyc-entrances.json; missing data falls back to the labelled station pin.
  let entranceData = null;
  function showEntrances() {
    const info = nycEntrances.describe(station, entranceData?.stations?.[station.id]);
    el('access').textContent = entranceData ? info.access : 'Entrance data unavailable right now.';
    el('intersections').textContent = info.intersections ? `Main entrances (MTA line map): ${info.intersections}` : '';
    const rows = info.entrances.map(e => {
      const li = document.createElement('li');
      li.append(e.label);
      if (e.stepFree) li.append(' · ', Object.assign(document.createElement('strong'), { textContent: 'Step-free (elevator)' }));
      li.append(' · ', link('Open this entrance in Google Maps', e.url));
      return li;
    });
    if (info.fallback) { const li = document.createElement('li'); li.append(link(info.fallback.label, info.fallback.url)); rows.push(li); }
    el('entrance-list').replaceChildren(...rows);
  }
  function filterStations() {
    const query = el('query').value.toLowerCase().trim(), borough = el('borough').value, order = el('sort').value;
    const filtered = lineStations().filter(s => (!borough || borough === s.borough) && s.name.toLowerCase().includes(query));
    // Route positions come from the MTA weekday map; filtering never renumbers them.
    filtered.sort(order === 'az' ? (a,b) => a.name.localeCompare(b.name) : order === 'flatbush' ? (a,b) => a.lines[currentLine] - b.lines[currentLine] : (a,b) => b.lines[currentLine] - a.lines[currentLine]);
    el('station').replaceChildren(...filtered.map(s => new Option(`${order === 'az' ? '' : s.lines[currentLine] + '. '}${s.name} · ${s.borough}`, s.id)));
    // The selected station survives a line change when the new line serves the same complex.
    const preferred = lineStations().find(s => s.complex === station?.complex)?.id || '340';
    if (filtered.some(s => s.id === preferred)) el('station').value = preferred;
    el('load').textContent = filtered.length ? `${filtered.length} daytime ${currentLine} train stops` : 'No matching stations. Clear the name or change borough.';
    if (el('station').value !== station?.id) selectStation();
  }
  // Bullet, wording, terminals and boroughs follow the chosen line; values keep the 2's names.
  function paintLine() {
    const l = lineOf(), dash = t => t.replace(/-/g, '–');
    page.style.setProperty('--line-color', l.color);
    const bullet = page.querySelector('.nyc-bullet');
    bullet.textContent = l.id; bullet.setAttribute('aria-label', `${l.id} train`);
    for (const n of page.querySelectorAll('[data-line-id]')) n.textContent = l.id;
    el('other-lines').hidden = lines.length < 2;
    // A line imported with a skipped part (the 5's rush-hour branch) says so instead of implying full coverage.
    el('line-note').hidden = !l.note; el('line-note').textContent = l.note ? `Not shown: ${l.note}.` : '';
    for (const sel of [el('sort'), el('day-dir')]) {
      sel.querySelector('[value="flatbush"]').textContent = `Toward ${dash(l.terminals.toward_b)}`;
      sel.querySelector('[value="wakefield"]').textContent = `Toward ${dash(l.terminals.toward_a)}`;
    }
    const borough = el('borough').value, boroughs = [...new Set(lineStations().map(s => s.borough))].sort();
    el('borough').replaceChildren(new Option('All boroughs', ''), ...boroughs.map(b => new Option(b, b)));
    el('borough').value = boroughs.includes(borough) ? borough : '';
  }
  function setLine(id) {
    currentLine = id; el('line').value = id;
    // A kept station is not reselected, so refresh its visit progress for the new line here.
    const kept = station; paintLine(); filterStations(); if (station && station === kept) showVisit();
    if (view === 'map') { if (mapMode === 'line') fitMap(); else drawMap(); }
  }
  function saveVisit(remove) {
    if (!station) return;
    try {
      if (remove) { localStorage.removeItem(nycVisits.key(`c${station.complex}`)); localStorage.removeItem(nycVisits.key(station.id)); }
      else { localStorage.setItem(nycVisits.key(`c${station.complex}`), JSON.stringify({date: el('date').value, note: el('note').value.trim()})); localStorage.removeItem(nycVisits.key(station.id)); }
      showVisit(); el('save-status').textContent = `${remove ? 'Removed' : 'Saved'} visit: ${station.name}.`;
    } catch { el('save-status').textContent = 'Visit could not be saved in this browser.'; }
  }
  const whenValue = ({ date, minutes }) => `${date}T${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
  async function load() {
    if (loading || stations.length || !page.classList.contains('active')) return;
    loading = true; el('retry').hidden = true;
    el('when').value = whenValue(nycHours.nyNow());
    const hoursLoaded = fetch('/static/nyc-hours.json?v=hours-1').then(r => r.ok ? r.json() : Promise.reject())
      .then(d => { schedules = d.schedules || {}; }, () => { el('hours-status').textContent = 'Official hours unavailable; every place shows Hours unknown.'; });
    const entrancesLoaded = fetch('/static/nyc-entrances.json?v=ent-1').then(r => r.ok ? r.json() : Promise.reject()).then(d => { entranceData = d; }, () => {});
    try {
      const res = await fetch('/static/nyc-stations.json?v=line5-1'); if (!res.ok) throw Error();
      stations = await res.json();
      const lineRes = await fetch('/static/nyc-lines.json?v=line5-1'); if (!lineRes.ok) throw Error();
      lines = (await lineRes.json()).filter(l => l.status === 'active'); if (!lines.length) throw Error();
      currentLine = lines[0].id;
      el('line').replaceChildren(...lines.map(l => new Option(`${l.id} · ${l.name}`, l.id)));
      el('line-row').hidden = lines.length < 2;
      await hoursLoaded; await entrancesLoaded;
      paintLine(); el('picker').disabled = false; filterStations();
    } catch { el('load').textContent = 'Station guide unavailable.'; el('retry').hidden = false; }
    finally { loading = false; renderDay(); }
  }
  el('when').addEventListener('change', paintHours);
  el('when-now').addEventListener('click', () => { el('when').value = whenValue(nycHours.nyNow()); paintHours(); });
  el('query').addEventListener('input', filterStations); el('borough').addEventListener('change', filterStations); el('sort').addEventListener('change', filterStations);
  el('station').addEventListener('change', selectStation); el('category').addEventListener('change', () => { renderPlaces(); applyNeed(); });
  el('line').addEventListener('change', () => setLine(el('line').value));
  el('need').addEventListener('change', applyNeed);
  el('locate').addEventListener('click', locate);
  el('need-clear').addEventListener('click', () => { el('need').value = ''; el('free-only').checked = false; applyNeed(); });
  el('free-only').addEventListener('change', applyNeed);
  el('retry').addEventListener('click', load); el('search').addEventListener('click', liveSearch);
  el('view-list').addEventListener('click', () => setView('list'));
  el('view-map').addEventListener('click', () => setView('map'));
  el('show-line').addEventListener('click', () => { mapMode = 'line'; fitMap(); });
  el('zoom-in').addEventListener('click', () => zoom(1)); el('zoom-out').addEventListener('click', () => zoom(-1));
  addEventListener('resize', () => { if (view === 'map') drawMap(); });
  el('visit').addEventListener('submit', e => { e.preventDefault(); saveVisit(false); });
  el('remove').addEventListener('click', () => saveVisit(true));
  el('day-date').addEventListener('change', () => { if (el('day-date').value) saveDay({ ...day, date: el('day-date').value }); });
  // Old stops carry no line; they were planned on the 2, the only line before line-aware data.
  el('day-arrange').addEventListener('click', () => {
    const keep = s => (s.line || '2') === currentLine, left = day.stops.filter(s => !keep(s)).length;
    saveDay(nycDay.arrange(day, id => stationOf(id)?.lines[currentLine], el('day-dir').value, keep),
      `Arranged ${currentLine} train stops by train direction.${left ? ` Left ${left} stop${left > 1 ? 's' : ''} on other lines in place.` : ''}`);
  });
  el('day-clear').addEventListener('click', () => { if (confirm('Remove every stop from this day?')) saveDay(nycDay.empty(day.date), 'Day cleared.'); });
  // One request per tap, through this server (MTA terms forbid serving the feed straight from MTA).
  // Anything short of a fresh feed says "Status unavailable", never "Good service".
  async function checkService() {
    const status = el('service-status'), list = el('service-list'), btn = el('service-check');
    const nyTime = sec => new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: '2-digit' }).format(sec * 1000);
    btn.disabled = true; list.replaceChildren(); status.textContent = 'Checking the MTA feed…';
    try {
      const res = await fetch('/api/nyc/alerts', { headers: { Accept: 'application/json' } });
      const data = res.ok ? await res.json() : null;
      if (!data || data.state !== 'ok') { status.textContent = 'Status unavailable. Use the official MTA alerts link.'; return; }
      status.textContent = data.alerts.length
        ? `${data.alerts.length} active 2 train alert${data.alerts.length > 1 ? 's' : ''} · MTA feed time ${nyTime(data.feed_time)}`
        : `No active 2 train alerts in the MTA feed at ${nyTime(data.feed_time)}. This is not a promise of good service.`;
      list.replaceChildren(...data.alerts.map(a => {
        const li = document.createElement('li');
        li.append(Object.assign(document.createElement('strong'), { textContent: a.header }));
        const meta = [a.type, a.directions.join(' and '), a.stops.length ? `Stops: ${a.stops.join(', ')}` : '', a.period].filter(Boolean).join(' · ');
        if (meta) li.append(Object.assign(document.createElement('p'), { className: 'nyc-meta', textContent: meta }));
        if (a.description) {
          const d = document.createElement('details'), s = document.createElement('summary'); s.textContent = 'Details';
          d.append(s, Object.assign(document.createElement('p'), { className: 'nyc-alert-text', textContent: a.description })); li.append(d);
        }
        return li;
      }));
    } catch { status.textContent = 'Status unavailable. Use the official MTA alerts link.'; }
    finally { btn.disabled = false; }
  }
  el('service-check').addEventListener('click', checkService);
  el('next-done').addEventListener('click', () => { const at = nycDay.current(day); if (at) stepDay(nycDay.mark(day, 'done'), `Done: ${at.stop.name}.`); });
  el('next-skip').addEventListener('click', () => { const at = nycDay.current(day); if (at) stepDay(nycDay.mark(day, 'skipped'), `Skipped: ${at.stop.name}.`); });
  el('next-undo').addEventListener('click', () => stepDay(nycDay.undo(day), 'Undone.'));
  readDay(); renderDay(); readSaved();
  new MutationObserver(() => { if (page.classList.contains('active')) load(); else if (pending) cancelSearch(); }).observe(page, {attributes:true, attributeFilter:['class']});
  load();
})();
