# Core and windows across the whole site

Status: **concept for future work, not built** (recorded 2026-11-21).
Owner: Roosevelt. Source of the idea: the Today stage in `dashboard-app`.

## The idea

Today is the template for every tab. Each tab shows the core in the middle of
the screen with that tab's glass windows on an orbit around it. Each window
holds one live part of the work. The windows form a workflow, and as the
workflow moves forward the user can watch data travel from one window to the next.

The core is the source. Windows project out of it when a tab opens, and data
moving between windows passes along visible paths around the core.

## What already exists (Today, 2026-11-21)

- One fixed Three.js core: bright heart, three bevelled orbit rings, void background,
  SVG fallback when WebGL is unavailable (`static/reticle.css`, `templates/_reticle.html`,
  `scene()` in `static/neon-today.js`).
- A window manager on Today only (`arrange()` in `static/neon-today.js`):
  orbit layout (default) or four quadrants, depth layers, emergence from the core,
  tethers from core to window, vertical float.
- Arrange mode: drag, four-corner resize, two-finger pinch, Place, Replace app,
  stage and glass sliders, saved through `PUT /api/today/layout`
  (`routes/layout.py`, file `dashboard-app/today-layout.json`).
- Touch: 48px corner targets, 44px Arrange controls, Arrange blocks tab swipes.

**Known issue to check first:** resizing in Arrange was reported as not working
on the live dashboard. The live server on :8000 runs under launchd without
reload, so it may still serve the old template and asset keys. Restart it
(`launchctl kickstart -k gui/$(id -u)/com.cloudtransition.dashboard`), then
re-test mouse corners, touch corners and pinch with the
`cloudtransition-today-touch-arrange-verify` skill before building on Arrange.

## Goals

1. Every tab uses the same core and the same window manager: one engine, many layouts.
2. A tab's windows map to the steps of its workflow, in order around the orbit.
3. Real workflow events animate data from the source window to the target window.
4. The user can rearrange any tab and the layout is saved per tab.

## Non-goals

- No invented or decorative data flow. A packet moves only when a real event happened.
- No change to what each tab stores or which endpoints it calls; this is a presentation layer.
- No pointer tipping or side-to-side sway (rejected 2026-11-21).

## Anti-goals (failure even if it works)

- Text becomes harder to read, or controls harder to reach, than in today's flat layout.
- Motion that runs when nothing is happening, or that cannot be turned off.
- Touch users lose any action a mouse or keyboard user has.

## Pilot tab: Interviews (five windows)

Current sections in `templates/pages/interviews.html` become windows. The orbit
order follows the job-search workflow:

| Order | Window | Current source | Workflow role |
|---|---|---|---|
| 1 | Leads | Agents card → Scout leads not in the tracker | Where opportunities enter |
| 2 | Applications | `.iv-list` (needs action, in conversation, leads, waiting, closed) | The tracker, one row per application |
| 3 | Application | `.iv-detail` entry with the agent pipeline (Read posting → Tailor CV → Tailored CV → Mark applied) | The selected application and its next step |
| 4 | Agents | Job Reader, CV Adapter, Scout runners (`data-run-grid`) | Work done for the selected application |
| 5 | Pipeline | `.iv-stats-card` counts (tracked, in conversation, leads, waiting, high priority) | The outcome: totals that move when a stage changes |

Interview mode stays a full dialog; it opens from the Application window and
does not become an orbit window. Add application becomes an action inside the
Applications window rather than its own window.

### Interview flows to animate

Each row is one real event, its trigger, and the path a packet follows.

| Event | Trigger (existing) | Packet path |
|---|---|---|
| Lead added | `data-agent-lead` → Add to tracker | Leads → Applications; Pipeline "New leads" ticks up |
| Posting read | Job Reader run completes (`/api/skills/runs`) | Agents → Application (reading lands on the entry) |
| CV tailored | CV Adapter run completes | Agents → Application ("Tailored CV" link appears) |
| Applied | Mark applied (`POST /api/interviews/applied`) | Application → Pipeline ("Waiting" up, "New leads" down) |
| Stage changed | Status edit on an entry | Application → Pipeline (the matching count changes) |

## Other tabs (proposals to confirm before building)

These are first guesses from the tab names, not decisions. Confirm each tab's
windows and flows with Roosevelt before building them.

| Tab | Candidate windows | Candidate flow |
|---|---|---|
| Run / Agents | Runner cards, run history, outputs | Run started → running → output window |
| Tasks | Inbox, today, categories, done | Capture → category → done |
| Career / Money | Sources, ledger, totals | Entry → total |
| Skills / Education / Books | Current, queue, finished, notes | Queue → current → finished |
| Metrics | Hosts, charts, alerts | Sample → chart → alert |

## Design

### One shared stage engine

Move the window manager out of `neon-today.js` into a module that any tab can
mount on its own page element:

- Input: the page element, its panel list in workflow order, a stable id per panel,
  and a layout key (`today`, `interviews`, …).
- Owns: orbit/quadrant placement, depth layers, emergence from the core, tethers,
  float, Arrange (drag, corners, pinch, sliders) and saving the layout.
- The core and rings stay a single shared canvas. Only the active tab's stage is mounted.
- Below 1180×700 every tab keeps today's scrolling flow, as Today does now.

Layouts save per tab. Extend the layout route with a tab key, for example
`/api/layout/{tab}`, reusing the strict schema in `routes/layout.py`.

### Workflow packets

- A tab declares its flows as `{ event, from: windowId, to: windowId }`.
- Code that already handles the event dispatches a DOM event, for example
  `stage:flow` with `{ event, from, to }`. No new polling.
- The stage draws a small glowing packet along a curved path from the source
  window, around the core, to the target window, then pulses the target's edge.
- Packets use the existing colours: amber for work moving forward, blue for
  information arriving. The target window's changed value updates when the packet lands.
- Several events queue in order; the queue never drops or reorders them.

### Accessibility and touch

- Reduced motion: no packets or emergence; the target window gets a brief static
  highlight and the change appears at once.
- Every flow also announces itself in an `aria-live="polite"` line
  ("Mark applied: Acme moved to Waiting"), so a screen reader gets the same news.
- Windows stay in the DOM in workflow order, so keyboard and screen reader order
  match the orbit order.
- Touch rules from Today apply to every tab: 48px corners, pinch, 44px controls,
  no tab swipe while arranging.

## Phases

1. Fix and verify Arrange resizing on the live server (known issue above).
2. Extract the stage engine from `neon-today.js` with no visible change to Today.
3. Mount it on Interviews with the five windows above, flat (no packets).
4. Add workflow packets for the Interviews events.
5. Roll out tab by tab after confirming each tab's windows and flows.

## Open questions

- Which tab after Interviews?
- Should packets also show for changes made elsewhere (agents, phone, another
  device) that arrive while the tab is open, or only for actions taken on screen?
- Should a tab's windows ever be shared, for example Calendar on Today and Interviews?

## Constraints

Follow `dashboard-app/.impeccable/design-full.md` (glass, tokens, reduced motion,
asset cache keys) and the test-pinned markup listed in the
`cloudtransition-dashboard-verify` skill: restyle or regroup with CSS and JS,
never rewrite pinned markup.
