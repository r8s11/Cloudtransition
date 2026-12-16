# Findings triaged on 2026-12-01

Moved from the workspace-root `Findings.md` by the triage into [phases.md](phases.md). Kept here because `Findings.md` is not tracked in git.

## 2026-11-27 — Impeccable layout: Today

### Recommended Actions

- Keep the directive and its actions before counters and disclosures in source order. Use the support column only when the content width can accommodate it.
- Keep Calendar and System stacked beside To-do on wide screens. Keep Quick tools and Second brain adjacent to Recent artifacts, independent of Routine height.
- In a later polish pass, verify expanded disclosures and connected Calendar, System, and Quick tools states against isolated fixtures.

## 2026-11-27 — Impeccable optimize: Today

### Recommended Actions

- Keep blur on the sticky masthead, not the cards over the flat Today canvas. Chromium counted 12 backdrop-filter layers before the change and 1 after.
- Keep the Review job statuses seed as one inert JSON block. The rendered seed fell from 25,725 to 12,076 bytes, with all 156 rows preserved in order.
- Profile deferred rendering of inactive tabs separately. The full dashboard still serves roughly 3 MB of HTML; the largest DOM trees belong to Interviews, Agents, and Money.

## 2026-11-27 — Impeccable layout: Responsive Today

### ~~Recommended Actions~~

- ~~Keep the Today masthead in one navigation row at intermediate widths. Let it scroll away in short landscape viewports so Calendar keyboard focus stays visible.~~
- ~~Keep equal planning tracks at portrait-tablet widths. Stack Daily values below labels and move optional Calendar time above title and Add on narrow phones.~~
- ~~Keep touch-entry fields at 16px. Verify keyboard zoom and touch on physical phones; the seven-column Calendar still has 36px-wide day cells at 320px.~~

## ~~2026-11-27 — Impeccable layout: Today desktop gaps~~

### ~~Recommended Actions~~

- ~~Keep To-do, Calendar, and System/Schedule/Daily as three planning tracks on wide desktops. At 1440px the reference section starts 472px earlier.~~
- ~~Keep Routine beside the stacked workspace cards, not between two shorter columns. Preserve the equal tablet tracks, phone stacking, and landscape masthead behavior.~~
- ~~Verify keyboard zoom and touch on a connected physical phone. The listed iPhone was unavailable during this run.~~

## 2026-11-28 · motion reviews (emil-design-eng, gestures, choreograph) · dashboard-app Today / Interviews / Agents / Skills / boot screen

### Recommended Actions
1. Fix undefined `--n-ease` in `static/neon-today.css:255,698` → `transform 240ms var(--ease-out)`; `.prog-fill`/`.m-fl` currently jump.
2. Add `transform 140ms var(--ease-out)` to `.deck .action-btn` transition (`static/deck.css:173`); it overrides style.css so press scale snaps.
3. Remove `deck-in` tab-switch fade (`deck.css:51`) and `.interview-entry.is-current` `iv-enter` (`deck-interviews.css:275`): frequent/keyboard-triggered, double entrance.
4. Gate ungated hovers behind `@media (hover: hover) and (pointer: fine)`: `neon-today.css:136,481,710`, `deck.css:178,407,478`, `deck-interviews.css:600`.
5. Reduced motion: add `.deck .action-btn:active { transform: none }`; move boot `.is-leaving .boot-stage` scale inside `no-preference`.
6. `.progress-fill` (`style.css:1599`): `0.5s ease-out` → `300ms var(--ease-out)`; `interviews.css:526` chevron `ease` → `var(--ease)`.
7. Boot screen (`boot.js`/`boot.css`): MIN hold 1900 → 700–900ms; exit 640 → 260ms (removal fallback 900 → 350); exit scale 1.12 → 1.04; `boot-core` from `scale(0.2)` → `scale(0.9)`+opacity; `boot-word` letter-spacing keyframe → transform/opacity; ring draws 1400 → 900ms, delays 0/80/160; drop the "Ready" flash; fix stale 3D comment.
8. Tab swipe (`static/app.js:130-152`): dismiss on distance OR velocity (>0.4 px/ms, ≥24px); ignore touches within 20px of screen edges; skip when text is selected. Optional bigger build: 1:1 tracking with `touch-action: pan-y`, edge rubber-band, directional slide-in only after swipes.
9. Interviews status-change choreography: badge 200ms `FLOW_EASE` (lead), stat odometer 240ms starting +40ms, segment counts update without rolling. Next-action FLIP: edited row and displaced rows both 240ms.
10. Likely bug: `rollCount` (`deck-interviews.js:138-163`) `onfinish` can write a stale count after a mid-roll second change; guard with `track.isConnected` or cancel the previous animation.
11. Today task tick: `.prog-fill` 200ms `var(--ease-out)`, in sync with the checkbox.

## 2026-11-28 · apple-design review · dashboard-app Today / Agents / Interviews

### Recommended Actions
1. Stop stacking glass: `#page-interviews .interview-entry` (`static/deck-interviews.css:270`) blurs inside the already-blurred `.deck .card` (`static/deck.css:111`). Make the entry a solid `var(--deck-raised)` surface and keep the blur on the outer card and list only.
2. Grade material weight: add a heavier `--glass-blur-hi` (e.g. `blur(24px) saturate(150%)`) for large layers (`.run-output-dialog`, `.deck-list`) and keep `--glass-blur` for cards.
3. Add `@media (prefers-reduced-transparency: reduce)`: `.deck :is(.card, .deck-list), .run-output-dialog { backdrop-filter: none; background: var(--deck-raised); }`.
4. Add `@media (prefers-contrast: more)`: solid panels plus `border-color: var(--deck-edge-strong)` on cards, segment buttons and inputs.
5. Press feedback on the filter buttons: `.deck .deck-segments button:active { background: rgba(255,255,255,.06) }` (`deck.css:393`). The selected state currently shows only after release.
6. CV preview dialog (`static/run.css:413`): materialize on open with `@starting-style` `opacity: 0; transform: scale(.98)`, transitioning over 200ms `var(--ease-out)`; opacity only under reduced motion.
7. Narrow screens: confirm the Back button in the Interviews and Agents detail panes returns focus to the row it came from.
8. Measure whether the coarse-pointer rule (`deck.css:227`) brings the 28px segment buttons up to a 44px touch target on the phone.

## 2026-11-29 · phases.md review (sessions 9–18 done, 19–44 read) · dashboard-app

### Conflicts in the plan
1. Line 5 still says "Sessions 16–18 are parked, not approved", but the status table now marks them done (you asked for them). Update the intro, and the "Maybe (only on request)" heading.
2. Line 22 says pytest "must pass", but the suite has had the same 2 `test_ai_usage.py` failures since session 1, and every session shipped anyway. `scripts/check.sh` (session 17) exits 1 for the same reason. Do session 31 next so the rule is true again.
3. Line 22 says to run `sh scripts/screenshot.sh` "from the workspace root". The script is `dashboard-app/scripts/screenshot.sh`, so from the root the command is `sh dashboard-app/scripts/screenshot.sh <tab> <width>`.
4. Session 31 lists the six `"model": "sonnet"` entries in `core/config.py`, but the same alias is also a code fallback: `routes/runs.py:875,879,1454` (`cfg.get("model", "sonnet")`) and `static/run.js:148,282` (`s.model || "sonnet"`). Fixing only config leaves those defaults invalid. Session 15's `_auto_pick` works around it with a `claude-sonnet-5-5` fallback; remove that once 31 lands.
5. Session 29 is fallout from session 8, whose CSRF guard on every POST broke Mission Control's embedded page. Worth noting, so a future "every POST" rule is checked against proxied pages.
6. Two kinds of "experiment" are planned: session 23 (a money idea tested with a buyer) and Stage F (a tutorial → post experiment record, which "must not create separate queues"). Decide whether they share one record or keep distinct names.

### Concerns found while building 9–18
7. **Stop all runs (9) only stops batch runs.** Ordinary runs start with `subprocess.run` and have no handle (`routes/runs.py:1210`), so they appear in `not_cancellable` and keep running. The button shows whenever anything runs, so it can promise more than it does. Fix: track every run's process group the way `_BatchRun` does.
8. **Claude usage reads "unavailable" live.** That makes every Claude run fail closed. Auto (15) also refuses all non-agent cards right now ("Claude usage unknown and ChatGPT at 100%"). It is probably an expired Claude Code Keychain token; running `claude` once may fix it.
9. **Connections Test (10)** calls the same undocumented Claude/ChatGPT usage endpoints, bypassing `ai_usage`'s 60 s cache. `ai_usage.py` warns that repeated polls earn HTTP 429. Rate-limit the Test button or reuse the cache. TypeSafe has no free check at all.
10. **Runs ledger cost (11) is always "—"**: nothing writes `cost` to `runs.log`. The OpenRouter runner needs to record the reported cost for the column to mean anything. The ledger also reads the whole `runs.log` on every request (1.1 MB today) with no rotation; fine for now, but it will grow.
11. **Outreach streak (13) counts distinct employers per day**, but routine.md's target is "2 applications/day". Two roles at one company on one day count as 1. Weekends are excluded from breaking the streak by assumption. Both are choices to confirm.
12. **Remember this (16)** prefills the whole run output into a shared-memory save. AGENTS.md forbids credentials and employer-private content in shared memory; the form has no warning. Add one line ("Remove private or employer details before saving").
13. **Palette and Reader file lists (14)** include `.trail/` and `.scratch/` caches (`EXCLUDED_DIRS` in `routes/files.py:26`), so file search is mostly noise. `dashboard-app` itself is excluded, so its docs (this plan) never appear.

### Gaps for upcoming sessions
14. Session 32 (shared "applied" writer) also fixes session 13's streak: rows set Applied from the status menu have no timeline entry, so they are missing from the streak. Add a streak assertion to 32's Done when.
15. Session 33 (gig rows out of the IT flow) should also cover `core/outreach.py` (13). Gig applications currently raise the IT streak.
16. Session 34 (`tracker:changed` refresh) should include the Today Approvals card (18), which stays stale after Apply or Dismiss in Interviews, and Career's Outreach card (13).
17. Session 19 stores a private sent-résumé snapshot. Confirm it is covered by the privacy rules for `/api/file`, `/workspace-file` and the Workspace map index, so it is not readable outside its row.
18. Read lines pin line numbers that drift: session 9's "near line 1486" is now ~1590, plus session 3 "around line 571" and session 38 "near line 293". Name the symbol instead.

### Small improvements
19. Handoff notes use three formats (bold paragraph for 1–2, unlabelled bullets for 3–8, labelled bullets from 9). Pick one.
20. The ledger (11) shows neither `auto_reason` (15) nor effort. Add both columns so Auto choices are auditable.
21. Ledger output links open `/api/file`, which returns JSON. Link to the run-output dialog or a Reader view instead.
22. Session 12 added an unplanned `job` field to bills (see its handoff). Confirm it, or drop it and flag overlaps on `kind` alone.

## 2026-11-29 · session 31 follow-up · dashboard-app

1. Resolved by session 31: items 2 and 4 of the phases.md review above. The full suite now passes (813), so `scripts/check.sh` can exit 0 again.
2. Still open: `test_ai_usage.py` and others mock `ai_usage.usage`, so nothing tests a real expired Claude token. The live masthead still reads "Claude unavailable", and Claude cards will refuse with "usage unknown" until `claude` is run once to refresh the Keychain login.

## 2026-11-29 · session 29 · dashboard-app

1. Pause mission still fails after session 29. The page builds its URL with a backtick template (`agentic-os/apps/api/www/index.html` line 719), which the proxy's quote-based `/api/` rewrite misses, so the POST goes to the dashboard's own `/api/hub/...`. Session 30 fixes this. Its "inject one fetch prefix shim" option could extend the session-29 `CSRF_FETCH_SHIM` in `routes/pages.py` rather than add a second wrapper.
2. Neither Stop nor Pause was clicked against the live hub: Stop all runs would stop real runs. A browser check with a stub upstream is still owed.

## 2026-11-29 · session 30 · dashboard-app

1. Resolved: the Pause issue from the session 29 note. Template-literal `/api/` URLs are now rewritten, so Pause goes through the proxy.
2. Behaviour change to watch: the proxy now rewrites only `text/html` responses. Mission Control serves one inline-script page today. A future separate `.js` file containing `/api/` would not be rewritten; the session-29 fetch shim could take over prefixing if that happens.
3. Still owed: a browser click of Pause and Stop against a stub hub (the live hub was not touched).

## 2026-11-29 · session 32 · dashboard-app

1. Resolved for new edits: item 14 of the phases.md review. Applied from the status menu now writes the timeline entry, so Today's counts and the Career outreach streak (session 13) include it.
2. Question: 29 existing tracker rows (all now `rejected` or `withdrawn`) never got an `applied` timeline entry or `application_date`, so their application days are missing from the 100-day grid. Should they be backfilled? The application date is unknown for most of them, so a backfill would need a date source (Gmail evidence or `last_event`) or should stay as is.
3. The one-tap button sets status `waiting`; the menu sets `applied`. Both now log the application identically. Whether `applied` versus `waiting` still means something different is worth a decision.

## 2026-11-29 · session 33 · dashboard-app

1. Resolved: item 15 of the phases.md review. The outreach streak now uses IT rows only, folded into session 33 because it reads the same counts.
2. Open: routine.md sets a separate gig target ("5 viable leads and 3 replies a week"), but nothing on Today or Career tracks it. Gigs are now invisible outside Interviews. A small gig counter could be a future session if wanted.

## 2026-11-29 · sessions 34–44 · dashboard-app

1. Subagents could not run: the `task` agent is pinned to a Codex model at its usage limit and ignores per-call model overrides, so all eleven sessions were done inline.
2. Session 34 note: `refresh.js` swaps whole sections; per-tab JS that binds listeners directly to elements inside `.now-card` or `.neon-overview` at load would go stale. today's handlers are document-delegated, so none do today.
3. Session 37 matches applications to activities by employer only; two applications at one employer in a week show one offer after either is logged.
4. Session 40: kits published before this change have no `sources` block and read "Unverified"; republishing fixes them.
5. Session 42: `state["superseded"]` grows without bound; prune it if it ever matters.
6. `tests/test_codex_runs.py::test_failure_lifecycle_and_duplicate[timeout-…]` failed once in a full-suite run and passes alone (timing flake, pre-existing shape); watch it.
7. Open from earlier waves, still true: Claude usage reads unavailable live (masthead), so Claude cards and Auto refuse until `claude` refreshes its login; the ledger cost column stays "—" until a runner records cost.

## 2026-11-29 · session 19 · dashboard-app

1. Resolves Findings item 17: the snapshot lives in `.cv-exports/sent/`, and `/api/file` refuses binary formats, so it is private to `GET /api/interviews/sent` (keyed by company+role).
2. The snapshot records whichever export existed at record time, including an "Outdated" one; the row shows no freshness warning for the sent copy (it is a historical artifact by design).
3. Live UI wiring for the export select was not exercised end to end (no real row has an export right now); the API paths are covered by tests.

## 2026-11-29 · session 20 · dashboard-app

1. Session 20's code (segment button, `weeklyReview`, count, help text, `?v=weekly-review-1`) was already present and uncommitted in the working tree; verified against the done-when criteria instead of rewritten.
2. Screenshot inspection was unavailable (vision model usage limit), so the live check read the DOM in headless WebKit: count 6, 6 matching rows, closed undated excluded.
3. Membership is DOM-derived (`.iv-row-meta time`), not a server list; a row whose next step has a task but no date correctly stays in review.

## 2026-11-29 · session 21 · dashboard-app

1. `interviews/skill-evidence.json` is a new workspace file; it did not exist before the live check, and the test entry was removed afterwards so no demo data is left behind.
2. `/api/interviews/detail` is fetched with `cache: "no-store"` now: the first live run painted an empty evidence section because WebKit served the pre-restart response from cache.
3. Evidence is global per skill, not per application: the same example shows on every posting that asks for that skill, which is what "beside matching requirements" needs but means one edit affects all roles.
4. `route` writes only the evidence file; résumé exports and `master.md` were not touched (mtimes unchanged).

## 2026-11-29 — NYC Explorer, red 2 train

- The supplied tracker assigns Livonia Av and E 105th St to the 2. The MTA daytime directory does not. Use MTA station IDs and coordinates instead of prefix-matching stop names. The snapshot contains 49 stops: Bronx 20, Manhattan 13, Brooklyn 16. It is not a service-alert feed.
- Guide picks cover selected stops. An OSM listing is not evidence of available seats, outlets, Wi-Fi, hours or laptop permission; check with the venue. Visits and notes stay in this browser, not across devices.
- Public Overpass services may time out. Keep guide picks available, distinguish no results from a failed request, and offer a separate map search.

## 2026-11-29 — NYC Explorer itinerary planning

- The station snapshot contains IDs and coordinates, not riding order. Use the MTA weekday 2 line map for sequence; alphabetical order and IDs are not substitutes.
- The current map marks a station, not its nearby venues. Curated picks need verified coordinates before appearing as venue pins. Existing OSM distances are straight-line, not travel times.
- Current place cards do not establish closing times. Plan around source-backed hours for the chosen New York day; keep missing hours explicit. See dashboard phases 45–50.

## 2026-11-29 — phases.md session 45 (2 train riding order)
- Station data and MTA map both name the Grand Concourse stop "149 St-Hostos"; correct per MTA, but riders may search "Grand Concourse" and find nothing.
- `static/nyc-stations.json` was rewritten with one-space indentation when `route` was added (format change only).
- Order select not exercised in a real browser; sort/selection behavior covered only by data tests and reading `filterStations()`.

## 2026-11-29 — phases.md session 46 (2 train map/list)
- Map tiles come straight from tile.openstreetmap.org; fine for personal use under OSM's tile policy, but heavy use should switch to a tile provider.
- Prospect Park "Grand Army Plaza entrance" has no sourced coordinate (Overpass entrance query failed), so it is list-only with no pin.
- Real-phone checks still owed: touch pan on the map must not switch tabs (headless WebKit has no TouchEvent), and Google Maps links must open the app.
- Tile-failure message clears on every redraw and only reappears if new tiles fail.

## 2026-11-29 — NYC Explorer map tiles blocked (403 "Access blocked")
- Cause: app-wide `Referrer-Policy: same-origin` (app.py) stripped the Referer from cross-origin tile requests; OSM's tile policy blocks browser requests without one. Fixed per image with `referrerPolicy: 'strict-origin-when-cross-origin'` (origin only), js `?v=line2-4`.
- Privacy tradeoff: tile requests now tell tile.openstreetmap.org the dashboard origin (e.g. the tailnet hostname), never the path.
- Browsers may have cached the blocked tile images; a hard reload clears them.

## 2026-11-29 — phases.md session 47 (closing times)
- Pelham Parkway–Van Nest Library is temporarily closed (HVAC renovations), so the Pelham Pkwy "Sit & work" pick now reads Closed; consider swapping in Morris Park Library or another open branch.
- Library hours were checked 2026-11-29 and go stale after 90 days (2027-02-27); NYPL's holiday list on nypl.org/help/closings only runs to Jan 1, 2027, BPL's to spring 2027. No automated refresh exists.
- NYPL location pages are behind Incapsula, so refreshing their hours needs a real browser; BPL pages read fine with plain HTTP.
- Brooklyn Botanic Garden, Bryant Park, Prospect Park and the Bronx Zoo picks have no recorded schedule and show "Hours unknown"; their published hours (and last-entry times) are a follow-up.

## 2026-11-29 — phases.md session 48 (day itinerary)
- "Arrange by train direction" sorts by the station each stop was added from; a venue reachable from two stops keeps the one the user was browsing when they added it.
- A visit that runs past midnight is checked only against the arrival day's hours.
- The storage-unavailable path (private mode / blocked localStorage) was not exercised in a browser; the draft then lives only until reload, and the card says so.

## 2026-11-29 — phases.md session 49 (work suitability)
- Published work facts are thin: neither library site lists outlets, seating or quiet per branch. Central's "outlets: yes" rests on BPL's Wi-Fi policy sentence about plugging laptops in, not a seat count; SNFL's seating fact is the rooftop terrace only.
- The confirmed-need filter hides list rows but not their map pins.
- A live OSM result keeps its note under `osm:<type>/<id>`; the same venue as a curated pick gets a separate note.

## 2026-11-29 — phases.md session 51 (nearest 2 stop)
- Browsers only offer geolocation in a secure context: it works on the tailnet https URL and on localhost, not on a plain-http LAN address.
- The real permission prompt and accuracy on a phone are unchecked; the browser test stubbed `navigator.geolocation`.

## 2026-11-29 — phases.md session 52 (entrances)
- MTA's entrance dataset has no direction (uptown/downtown) per entrance and no street names, only coordinates, type and entry/exit; the UI names each entrance by compass side and shows the line-map intersections separately.
- Times Sq-42 St is listed ADA-accessible yet has no "Elevator" row among its 11 entrances in the 2024 entrances data, so no entrance there is labelled step-free. Elevator entrances may be recorded in a way the dataset doesn't separate; worth a check before relying on it.
- 149 St-Hostos has no rows in the entrances dataset; it falls back to the station pin.
- Data snapshot is 2026-11-29 with no refresh script.

## 2026-11-29 — phases.md session 53 (2 train service check)
- MTA feed terms (mta.info/developers/terms-and-conditions, updated Mar 13, 2024) forbid apps serving the data directly from MTA servers, forbid modifying it, and require a lag notice; hence the server route and the "may not be real time, accurate or complete" line. Personal use likely doesn't need an MTA license, but the licensing page was not reviewed.
- The alerts JSON is about 1 MB per fetch; the 60 s server cache keeps repeated taps from refetching.
- Alerts with no active_period are treated as active; alerts shown before their start (MTA's display_before_active) are not shown until they start.
- No active 2 alert existed during the live check, so a real alert rendering was only verified with test fixtures.

## 2026-11-29 — phases.md session 54 (save for later)
- Saved places copy the venue's text at save time; a later change to a curated pick (name, source) is not reflected until it is saved again.
- A live OSM result and the same venue as a guide pick have different keys, so both can be saved.

## 2026-11-29 — phases.md session 55 (free entry)
- Prospect Park has no page stating free entry that I found, so it reads Cost unknown and the no-purchase filter hides it; add a sourced record if NYC Parks or the Alliance states it.
- BBG's pay-what-you-wish window (through Jan 3, 2027) is treated as paid; no minimum is stated, so it is not presented as free. BBG's standard ticket prices were not recorded.
- Bronx Zoo free Wednesdays need an advance reservation; the reservation page is behind Cloudflare, so availability can't be checked.
- Live OSM results have no cost record and always read Cost unknown.

## 2026-11-29 — $impeccable adapt (NYC Explorer, iPhone one-handed on the 2 train)
Recommended Actions:
1. Real-phone pass (owed): on the iPhone over the tailnet URL, check the 44px touch floor on selects (Safari), the new 44px action links, map drag vs page scroll, landscape map height, and Find nearest 2 stop's permission prompt. Headless WebKit has no touch or coarse pointer, so none of these were exercised.
2. Shared shell at 320px: the masthead usage meter (`.masthead-usage`, right edge 327px) makes the whole page scroll sideways by 7px; the fold strip also extends past the viewport. Outside NYC Explorer's scope; fix in style.css.
3. Around the station on phone: results start about two screens down because category, Must have, No purchase needed, Planned for and their helper text all sit above them. Candidate: collapse the filters behind one disclosure on phone (needs new copy, so it was out of this run's layout-only scope).
4. Your day and Check 2 service sit at the bottom of a ~4,500px page on phone. Session 57's one-handed next-stop view is the place to bring the day's next stop within thumb reach; don't add a separate sticky bar before it.
5. Hand off to `$impeccable polish` after the phone pass.

## 2026-11-29 — phases.md session 56 (backup work spot)
- Only one curated work pick exists per station, so a real backup needs a saved place or a live search at that station first; the stop says so when no candidate exists.
- Saved places made before this session have no `kind`; a saved live result from then won't be offered as a backup until it is saved again.

## 2026-11-29 — phases.md session 57 (next stop)
- The Next stop card sits above Start at a station on every screen size whenever a day has stops; on desktop it is a full-width strip. If that is too prominent on desktop, scope it to phone widths.
- Progress is keyed by stop; Use backup changes a stop's key, so a stop marked Done and then swapped would reappear as next. Unlikely in practice; noted, not handled.
- Returning from the real Google Maps app on the iPhone is unchecked; the browser test used reloads.

## 2026-11-29 — phases.md session 58 (tile proxy)
- The first full-line view requested tiles just outside the server's box and showed "Map tiles did not load"; the client now skips tiles outside a box 0.1 km smaller than the server's. If `config.TILE_BBOX` or the margin changes, change the 1.9 km in `drawMap()` too.
- Tiles now come from the dashboard, so OSM sees this Mac's IP, not the phone's; the earlier Referer leak of the tailnet hostname is gone.
- `runs/tile-cache/` is gitignored and starts at ~1 MB after a few views; nothing prunes it except the 500 MB write cap.

## 2026-11-30 · phases session 63 (NYC Explorer, 3 train)

- Map station markers and place pins were stretched into 44px-tall bars on touch screens: the global coarse-pointer floor in style.css (`.page button { min-height: 44px !important }`) applied to them since the map shipped. Fixed in nyc-explorer.css (min-height 0 on markers, 44px ::after hit area). Other absolutely positioned icon buttons on other tabs may have the same problem.
- The 12 new 3-only stations have no entries in nyc-entrances.json, so their Entrances panel shows only the station pin fallback until that file is refreshed for the 3.
- Check 2 service still checks only the 2 (core/nyc_alerts.py ROUTE), even when the 3 is selected.

## 2026-12-01 · NYC Explorer, 5 train (phases session 64)

- Added the 5 one day after the 3, on request, overriding the plan's one-line-a-month rule. The rush-hour Nereid Av branch is not shown (new `# skip:` import header); NYC Explorer still cannot draw a branching line.
- New 5-only stations reuse names already on the 2 (Gun Hill Rd, Pelham Pkwy, Fulton St, Wall St) with different station ids; the map label adds the line, but the 2 and 5 copies can be confused in Saved/day lists, which show only the station name.
