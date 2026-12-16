# Command Center — Design System & Technical Rationale

**Product:** Command Center, the dashboard of the CloudTransition workspace
**Runtime:** FastAPI + Jinja2 templates, plain CSS and ES-module JavaScript, no build step
**Companions:** `PRODUCT.md` (who and why), `CLAUDE.md` (file map, run commands)
**Contracts:** `tests/test_design_contracts.py` enforces everything marked **contract**

Read this before any styling, layout or motion work. Sections 3–7 are the
system; sections 8–12 are reference tables.

---

## 1. System overview

Command Center is one operator's instrument panel. Every value it shows is
read live from workspace Markdown/YAML; the only write is the task toggle and
the inline editors, which change those files in place. The design follows
from that: a dark instrument surface that stays quiet until something needs
attention.

**One world.** Every tab shares one surface (navy ground, navy panels, one
orange signal, ember corner brackets). Interviews, Run and Agents used to
have their own worlds (a grey "deck" and a cyan "spatial" glass face); on
2026-11-18 they were folded into the base surface and keep only their
components. Every tab, Today included, is a flat page over the same navy
ground; tabs run along the horizontal axis. There is no 3D scene, core or
depth stage (removed 2026-11-26).

### Principles

1. **Colour is state.** Hue never decorates. Every coloured mark repeats
   something the text already says (section 5).
2. **One signal.** `--ember` orange marks the active tab, the primary action,
   progress, counts and live state. Nothing else competes with it.
3. **At a glance first.** Each page leads with one focal instrument; detail
   sits one step away (section 4).
4. **Deterministic first.** Local tools run before anything that calls a
   model, and every run states what it costs.
5. **Flat, honest data.** No image assets for data; charts, rings and arcs
   are drawn from the real values. When there is no timestamp, nothing
   pretends there is one.

---

## 2. Surface architecture

### 2.1 Shell layers

| Layer / selector | `z-index` | Role |
|---|---|---|
| `body` ground | — | `--void` navy, an orange glow top-right, a cool glow top-left, `background-attachment: fixed` |
| `.page-ground` (fixed, Reader and skill registry only) | `-1` | Plain navy radial ground under the standalone viewers |
| `body > *` | `1` | The main dashboard shell and sheet |
| `.masthead` | `100` | Frosted canopy with a centre signal, navigation, date and actions |
| `.skip-link` | `200` | Skip to content, visible on focus |
| `.sheet-layout` | — | Grid: `.fold-column` (the week) on the left, `.sheet-faces` (the active page) on the right |
| `.page` panels | — | One `role="tabpanel"` per tab; only `.active` shows |
| Dialogs (`.interview-dialog-head` 2, `.ops-toolbar` 10) | 2–10 | Sticky heads inside dialogs and toolbars |

The masthead and week rail share the glass material.

### 2.2 Asset map

| File | Owns |
|---|---|
| `static/tokens.css` | Every colour, type and shape token (section 3). Single source for the dashboard, the reader and the skill registry |
| `static/style.css` | Shell, navigation, fold column, HUD layout grammar, base components, global responsive blocks and the touch floor |
| `static/<tab>.css` (skills, books, education, run, today, metrics, interviews, agents, career) | One tab's rules and its tab-only responsive overrides; loaded after style.css, career.css last |
| `static/deck.css` | Component scope `.deck`: list–detail, segmented filters, runner cards, hint dock. Its `--deck-*` tokens are aliases of the base tokens |
| `static/deck-interviews.*`, `deck-run.*`, `deck-agents.*` | Per-tab components and behaviour (selection, j/k, stage flow, runners) |
| `static/ground.css`, `templates/_ground.html` | The standalone viewers' fixed navy ground |
| `static/neon-today.css`, `neon-today.js` | Today's card grid: Calendar, To-do and System behaviour |
| `static/app.js` | Horizontal navigation, tab fade and task actions |
| `static/tasks.js`, `run.js`, `today.js`, `interviews.js` | Per-tab controllers: realm pills/prompts, runner cards, capture/brain, Interviews edits and Interview mode |
| `static/metrics.js`, `calendar.js`, `work-search.js` | Metrics charts, calendar export, work-search report |

**Cache-busting.** Assets load as `/static/<file>?v=<key>` from
`templates/index.html` (and `reader.html`, `skills_registry.html` for
shared styles). Bump the key with every CSS or JS change; the live server runs
without reload under launchd.

### 2.3 Allowed engines

Plain HTML, CSS and vanilla JavaScript with no CDN dependency. No WebGL,
WebGPU or 3D library on any page. System's trace is a 2D canvas drawn from
real samples.

### 2.4 Reuse the ground

| Pattern | Reuse | Constraint |
|---|---|---|
| Ground | Standalone pages load `tokens.css` then `ground.css` and include `_ground.html` once as a direct child of `body`. | Decorative only. The main dashboard uses the `body` ground from `style.css` instead. |
| Glass surface | Use `--glass` for working panels and the week rail, `--glass-deep` for the canopy and recessed surfaces, and `--glass-hi` for raised emphasis. | Frost the outer surface with `--glass-blur`; avoid stacking blur on nested panels. |

```jinja
{% include "_ground.html" %}
```

---

## 3. Tokens (`static/tokens.css`)

### 3.1 Ground and panels

| Token | Value | Use |
|---|---|---|
| `--void` | `#050b16` | Page ground |
| `--panel` | `#0e1d33` | Raised face: fold column, dialogs, readouts |
| `--panel-deep` | `#0a1628` | Recessed face: inputs, notes, readouts |
| `--panel-hi` | `#14294a` | Cards; hover and focus face |
| `--glass`, `--glass-deep`, `--glass-hi` | `rgba` over `--void`, α 0.72 / 0.8 / 0.74 | Glass faces: the translucent equivalents of the three panel hexes, frosted by `--glass-blur: blur(14px) saturate(130%)` |
| `--border` | `#223b60` | 1px hairlines |
| `--border-light` | `#182d4c` | Dividers inside a panel |

Cards add a cool 160° sheen on the upper-left edge and an inset 1px top
highlight. Faces are glass: translucent over the navy ground and frosted by
`--glass-blur`; the hex tokens stay as the contrast baseline (the contract
checks the glass as its composite over `--void`) and as the reader's solid
theme. No light fields.

### 3.2 Ink

| Token | Value | Use | Contrast |
|---|---|---|---|
| `--ink-strong` | `#f5f9ff` | Headings, readout values | — |
| `--ink` | `#dbe6f5` | Body | — |
| `--ink-mid` | `#b4c5dc` | Secondary | — |
| `--ink-muted` | `#9db1cc` | Faint labels, metadata | ≥ 6.4:1 on every panel (**contract**) |
| `--bright` | `#e9f1fc` | Text directly on the ground | — |

### 3.3 Signal

| Token | Value | Use |
|---|---|---|
| `--ember` | `#ff7a1a` | Fills, bars, brackets, active pill, live marks |
| `--ember-deep` | `#c95a0a` | Pressed fill and borders; hover lifts to `--ember-light` (dark ink 4.4:1 on the deep fill fails AA) |
| `--ember-light` | `#ffa04d` | Lit edge |
| `--ember-text` | `#ff9a47` | Orange text on a panel (6.8:1+, AA) |
| `--on-ember` | `#1c0e02` | Text on an orange fill (8:1) |
| `--gold` | `#ffc247` | Focus ring, active fold step |
| `--accent`, `--accent-soft` | `--ember`, 16% tint | Semantic aliases |

### 3.4 Hues

Re-lit for dark panels, each ≥ 4.5:1 on the panels. `SAFE_HUES` in `core/config.py`
mirrors them; a test pins the pairing (**contract**).

| Token | Value | Meaning |
|---|---|---|
| `--green` | `#5fcf8a` | Done, healthy, progressing |
| `--yellow` | `#f2c14e` | Warns, needs action, paid |
| `--red` | `#ff7b72` | Critical, overdue, blocked |
| `--blue` | `#6aa9ff` | Information, planned, new |
| `--purple` | `#aa9cff` | Category ink |
| `--teal` | `#4fd1c5` | Category ink |
| `--sage` | `#86d6a2` | Category ink |
| `--level-1…4` | OKLCH blue ladder | Proficiency magnitude (section 5) |

Each hue has a `-light` 12–14% tint for badge grounds.

### 3.5 Type and shape

| Token / role | Value |
|---|---|
| `--sans` | Inter — all UI text |
| `--mono` | JetBrains Mono — ids, dates, counts, paths, measured values; always tabular numerals |
| Page title (`.page-header h2`) | 24px / 700 |
| Panel title (`.card-title`) | 16px / 700 |
| Body | 14px, 1.5–1.6 leading |
| Meta | 12–13px; nothing under 12px |
| Readout value | mono 20px / 600 |
| Panels | square; small controls ≤ 2px; pills and badges stay round |
| `--ease` | `cubic-bezier(0.4, 0, 0.2, 1)`; state changes use an exponential ease-out |

`--deck-*` tokens in `deck.css` are aliases of the rows above, kept so the
component files do not need rewriting. Never give them their own values.

---

## 4. Layout grammar

Every tab follows the perimeter-HUD composition of the `hompage/` reference,
in the base colours.

| Element | Rule |
|---|---|
| **Header** | Title and one line of context left; the page's figures right as a telemetry readout (`readout()` macro → `<dl class="hud-readout">`; deck tabs `.deck-hud` + `.deck-readout`). Replaces the old row of stat boxes. Values `--ink-strong`. Under 900px it wraps under the title as a grid |
| **Command bar** | Filters, segmented controls and the page's main action in one bar under the header |
| **Stage** | 12-column grid: one focal panel (8 or 12 columns), 4-column wings beside it, full-width docks below. Source order is focal first. One column under 960px, or under 780px of page width (container query) |
| **Panels** | Square, 1px hairline, two 10px `--ember` corner brackets (top-left, bottom-right). Notes (`.card-dark`) keep a 2px orange top rule instead |
| **Rows** | Facts as key/value telemetry rows with 1px hairlines and mono values. Identity colour is an 8px swatch, never a side border over 1px |
| **Dock** | Keyboard hints as quiet pills at the foot of the page; hidden on touch and under 960px |
| **Rhythm** | 4-based scale: 4, 8, 12, 16, 24, 32, 48. Tight inside a group, generous between groups |

### Per tab

| Tab | Focal | Wings / dock |
|---|---|---|
| Today | Now directive and actions, full-width panel with a supporting readout | To-do and Calendar lead; System, Schedule and Daily share a desktop column; Routine sits beside workspace tools |
| Overview | Crease map | Year Progress; projects strip; End of 2026 Goals rows |
| Tasks | Progress by Realm on All; task rows on a selected realm | Realm pills as command bar; progress follows the filtered list |
| Projects | Project panels 2-up | Skills × Projects matrix |
| Interviews | Selected application (8) | Sticky list (4); hint dock |
| Career | Weekly work-search report, then success metrics | Shared Interviews pipeline counts, networking, checklist, goals |
| Money | Planned month: ledger rule (outflow sections at true scale, Income mark, Alarm Coral run past income; hatched = draft, solid = verified) over expandable section rows. Rows are two lines (name · amount / note · state), each row an inline-size container that stacks state under 360px | Income + Sunday check wing; Where the plan goes · 2026 history pair; full-width Debts (status drops to its own line under a 760px table), Recurring bills (flowing 300px+ columns, at most two) and Data audit (auto-fit 340px columns) |
| Skills | Skill categories 2-up | Certifications, monthly checkpoints |
| Education | Degree Progress | Credits by Source; phases, actions, costs, Sophia table |
| Books | Category panels 2-up | Quarter strip on top; platform note |
| Run | Tool groups (8fr) | Activity (4fr); "How runs are bounded" opens in flow |
| Agents | Selected agent (8) | Sticky list (4); scan table; hint dock |
| Metrics, Workspace map, Mission Control | Their own content | Shared header and panel frame |

---

## 5. Colour is state

One matrix for the whole app. Every row pairs the colour with text.

| State | Colour | Text cue | Where |
|---|---|---|---|
| Active, primary, live, progress | `--ember` | Label, value | Active tab, primary button, progress fills, counts, review arc, current quarter/month (`now`) |
| Focus | `--gold` ring | — | Every focusable control; active fold step |
| Done, healthy, progressing | `--green` | `Done`, `Active`, status word | Year rings at 100%, cert status, interview stage progressing, telemetry live |
| Warns, needs action, paid | `--yellow` | `offline`, `overdue`, `paid`, status text | Flagged Daily rows and their links in Now, paid run tags, disk write |
| Critical, overdue, blocked | `--red` | `past target date`, `blocked` | Interview next-action overdue, failed runs, critical metrics |
| Information, planned, new | `--blue` | `Planned`, `New` | Project `Planned`, new books, week-elapsed arc |
| Paused, waiting, unknown | dashed `--border`, `--ink-muted` | `Deprioritized`, `Waiting` | Project paused, waiting badges, `No model · $0` |
| Category identity | `SAFE_HUES` ink | Realm/group name + icon | Task realms, book groups, credit sources |
| Magnitude | `--level-1…4` | Level word | Skill proficiency (no red/green: a level is not a verdict) |

**Run provenance.** Every run card states its cost in a small mono tag:
`No model · $0` is quiet and uncoloured; a model call or paid API takes the
marked ink. The words carry the meaning.

**Metrics series.** CPU/send orange solid; memory/receive blue solid;
capacity plum solid; disk read teal solid; disk write `--yellow` dashed.
Lines keep solid/dashed/dotted distinctions; unknown severity is hatched.

**Workspace map.** Embedded in its tab it takes the navy panels and orange
signal (`:root.embedded` in `visual-second-brain.html`); standalone it keeps
its washi sheet.

---

## 6. Components

### 6.1 Navigation

Fifteen tabs in four groups (Operate, Career, Learning, System), defined once
as `nav_groups` in `templates/index.html`, one divider between groups. The
active tab is the one filled pill at the same weight as its neighbours, so
the row never shifts. Reader is a link with a dashed outline because it
leaves the app. Opens on Today; an unknown hash falls back to Today. All
groups fit one row at 1280px; under 640px they scroll sideways with 44px
targets.

### 6.2 Fold column and weekly-step focus

The week as numbered steps (`.fold-step`) beside every tab. The focus card
(`#fold-focus-card`) shows the selected step's linked tasks: name, `n of m`,
a progress bar, remaining count and a small graph of the linked task groups.
Starts on the active step. Hover, focus or click selects; arrows move, Home
and End jump, `aria-pressed` marks the selection. The numbered list is the
complete no-JS fallback.

### 6.3 Task toggle

One click, Space or Enter checks or unchecks a task and writes the Markdown
through `/api/tasks/toggle`. The change paints at once on every copy of the
task (Today repeats Tasks rows); a failed write reverts every copy. Weekly
Review rows also say `Saving…`, `Saved` or `Not saved: <reason>`.

### 6.4 List–detail (Interviews, Agents)

A sticky filterable list beside the selected item's full controls. `/`
focuses the filter, j/k or arrows move the selection and the detail swaps
instantly, Enter moves into the detail, Esc returns. Edits save inline with
an aria-live confirmation. Interviews shows the agent pipeline (Read posting
→ Tailor CV → Tailored CV) on the selected application. Under 960px the list
stacks above the detail with a "Back to list" control.
Narrow navigation lands below the masthead and returns focus to the selected row.

### 6.5 Runner cards (Run, Agents, Today quick tools)

One row per tool: icon, name, description, cost tag, status word, Run
button. `deck-run.css` owns them on every tab. A running card is
`is-running`; output opens in a dialog.

### 6.6 Today

**Surface.** Today's panels keep the shell's `--glass` tint, thin outline and
two corner brackets. The panels scroll over flat `--void`, so they do not
filter the backdrop. The sticky masthead retains its blur over moving content.
Inter is for words; JetBrains Mono is for numbers, times and paths. Blue marks
structure; ember is the active signal.

**Layout.** Now leads in reading and focus order. Its directive and actions
sit beside the counters and disclosures on wide screens, and before them in
the narrow stack. On wide desktops, To-do and Calendar sit beside a third
column for System, Schedule and Daily. Shortcuts, Artifacts, Quick tools and
Second brain stack beside Routine so its height does not delay those tools.
Narrow layouts keep source order. At intermediate widths navigation stays
in one scrollable row, with equal To-do and Calendar tracks on tablets.
A short landscape viewport scrolls the masthead with
the page. Compact Daily rows put values below labels; Calendar puts Add next
to the title and the optional time on a separate row. No fixed stage, depth
layers, dock, window manager or saved layout.
The 3D core, Three.js rings, TypeGPU atmosphere and Arrange editor were
removed on 2026-11-26.

**Cards.** Calendar (month grid and day agenda from calendar.js's agenda;
"add to this day" writes a dated task or one-hour event to the Inbox through
`dashboardCapture`), To-do (Next up, Capture, Inbox; All/Open/Done, progress),
System (`/api/metrics`, timestamped samples over the last 30 minutes, host
switch). CPU and memory are seeded from history. Network starts at the first
live sample. Missing intervals are not filled. The chosen host persists in
`localStorage` (`neon_today_host`).

Daily warnings keep their row status and get a compact linked notice under
the Now directive.

### 6.7 Metrics

Inter for captions (14/600), legends and axes (12/500); JetBrains Mono for
identifiers and measured values (12–13px) with tabular numerals. Long
identifiers wrap. The percentage axis reserves room for `100%`. Colour stays
in data and selected controls.

### 6.8 Now (Today) and Mark applied

**Purpose.** Today always answers "what should I be doing right now?". The
first card on the page is one directive, worked out on every load by
`core/now.py` from the clock, `routine.md` and the interview tracker, plus
the next two as a "Then" list. Each directive names the `routine.md` rule
it serves.

**Directive order.** Urgent items always lead; then the routine block.

| When | Directive |
|---|---|
| Any time | **Prep** a screen/assessment/interview/onsite whose next step is today to 2 days out; **Act** on a live conversation whose next step is overdue |
| Weekday 06:00–13:00 | **Apply** to the best unapplied lead until today's goal is met, then **Follow up** due ones |
| Weekday 13:00–19:00 | Still **Apply** if today's goal is short (says so), then follow-ups, then the **Freelance** block |
| Saturday morning / afternoon | **Build**: the first open SalsaSegura / DevOps task in `TASKS.md` |
| Sunday | **Review**: the first unchecked Weekly Review item, with the week's count |
| Evening, night or nothing due | **Rest**, with today's count and tomorrow's first block |

- **Goals** are read from `routine.md` (`N applications/day`, `N applications a week`); 2 and 10 are the fallbacks.
- **Counts** come only from `applied` entries in each row's `timeline`; Monday starts the week. "Leads left" is `new_lead` rows with no `applied` entry.
- **Best lead:** priority, then a tailored CV ready, then a posting link, then the oldest target date, then tracker order.
- **Follow-up due:** a `waiting`/`applied` row whose first next-step date has arrived, or 7 days after its last `applied` entry when it has no date.
- **Block clock times** (06:00, 13:00, 19:00) are the dashboard's; `routine.md` names the slots, not the hours.
- **Staleness.** The plan is built for one block. When that block ends, the card says so and offers **Refresh plan**; it never reloads on its own, so an unsaved form is safe.
- **Tone** follows section 5: the verb chip is orange for the signal, yellow for overdue, quiet for routine blocks and rest.

**Mark applied** (`POST /api/interviews/applied`, Today and every `new_lead` row on Interviews). One tap after submitting: an `applied` timeline entry dated today, status `waiting`, and the first next step becomes "Follow up if no reply" a week out, all in one atomic write. A row that is no longer a `new_lead` is refused, so a double tap cannot log two applications. A success reloads the page so Now recomputes.

### 6.9 Horizontal layers and boot

**Layers.** Right/left wheel (shift+wheel included), single-finger swipes
and ←/→ step one tab and clamp at the ends. Trackpad deltas accumulate per
gesture. Horizontally scrollable controls and tables retain their gestures;
vertical input stays with content. The incoming tab fades in over 200ms;
reduced motion skips it.

**Boot screen.** Every page load shows the boot screen (`boot.css`,
`boot.js`) until the window has loaded, with a minimum hold and a ceiling.
Any click or key skips it.

---

## 7. Motion

| Element | Property | Timing | Trigger | Reduced motion |
|---|---|---|---|---|
| Boot screen | ignition line, ring draw, wordmark resolve, lift | ~1.9s minimum hold | Page load | 300ms hold, no motion |
| Tab change | opacity fade | 200ms | Tab navigation | Instant |
| Progress bars | `transform: scaleX(0 → value)` from `data-width` (**contract**) | — | Panel shown | Final value |
| Task toggle | state | snaps | Click, Space, Enter | Same |
| Weekly-step focus | opacity, state | short | Hover, focus, click | State only |
| Component state | colour, background, border | 160ms exponential ease-out | Hover, select | Instant |
| Interviews stage flow | FLIP transform of the row into its new group | 380ms | `interview:status`, `interview:next` | Instant |
| Stage counts | odometer roll, clipped one-line track | 420ms | Count change | Instant |
| Status badge | cross-fade | short | Status change | Instant |

- **Layout never animates (contract).** No transition on `width`, `margin`
  or any layout property.
- **Reduced motion (contract)** is handled per surface with targeted
  overrides, never one wildcard. Selected state and hierarchy stay.
- A click during the tab transition applies at once and cancels the queued
  apply, so rapid navigation never snaps back. Focus and selection never move
  because of an animation. A hidden page never animates.

---

## 8. Controls and shortcuts

| Input | Where | Action |
|---|---|---|
| Click / Enter / Space on a tab | Navigation | Switch tab (arrows, Home, End move between tabs) |
| Arrows, Home, End | Fold column | Move the weekly-step focus |
| Click, Space, Enter | Any task row | Toggle the task and write the file |
| `/` | Interviews, Agents, Run | Focus the filter |
| `j` / `k`, ↓ / ↑ | Interviews, Agents | Move the selection |
| Enter | Interviews, Agents | Move into the detail (status select / runner) |
| Esc | Interviews, Agents, Run | Back to the list row / clear the filter |
| Arrow keys; Enter or Space | Today calendar days | Move focus by day or week; select the focused date |
| Sideways wheel, shift+wheel, touch swipe, ←/→ | Everywhere | Previous / next tab layer (clamped, never wraps) |
| Mark applied | Today Now card, Interviews `new_lead` rows | Log the application, park it as waiting, schedule the follow-up |

---

## 9. Responsive

| Width | Change |
|---|---|
| Desktop | Sticky glass week rail left, page right; Today hides the rail and uses the full width |
| ≤ 960px | Stage to one column, focal first; list–detail stacks with "Back to list"; dock hidden |
| ≤ 900px | Fold column becomes a horizontal strip above the page; header readout wraps under the title |
| ≤ 640px | Today places usage and Update sheet on one masthead row. Navigation scrolls sideways with 44px targets |
| `(pointer: coarse)` | Every control at least 44px tall; a horizontal swipe steps tab layers unless the surface under the finger scrolls sideways |

---

## 10. Accessibility

- WAI-ARIA tabs pattern, skip link, visible `--gold` focus rings.
- Text holds WCAG AA on every panel (**contract** for `--ink-muted`).
- No meaning in colour alone (section 5). The active fold step repeats its
  number.
- Decorative layers (Today's canvas, callouts and pills) are `aria-hidden`;
  the real values live in normal markup.
- Heading order: `h2` page, `h3` panel, `h4` inside a panel.

---

## 11. Contracts and pinned markup

| Test | Pins |
|---|---|
| `test_design_contracts.py` | `--ink-muted` contrast; `SAFE_HUES` ↔ `tokens.css`; `transform: scaleX(0)` progress; no layout transitions; targeted reduced-motion; overview uses `var(--accent)` and no `border-left: 4px solid {{ p.color }}` |
| `test_now.py` | Now directive order (prep over apply, follow-ups after the daily goal, weekend blocks, rest), goals read from `routine.md`, counts from `applied` entries, and the Mark applied write (one entry, `waiting`, follow-up in 7 days, second tap refused) |
| `test_shortcuts.py` | Today card order (`dailyTitle`, Next up, `captureForm`, `inboxList`, `shortcutsTitle`, `routineTitle`, `artifactsTitle`, Quick tools, `brainAskForm`); exact `<a class="daily-row" href=…>`, `<span class="daily-row is-placeholder">`, `<div class="task-category-header">Name</div>` |
| `test_interview_waiting.py` | `interview-tools` with four fieldsets; `job-stats` label order; section order leads → `#interviewAgents` → waiting → closed |
| `test_wiring.py`, `test_skills.py` | Asset wiring, skill registry markup |

When a test pins markup, restyle with CSS or regroup at runtime in JS.

---

## 12. Extension guide

- **New tab.** Add it to `nav_groups`, create `templates/pages/<tab>.html`
  with `class="page"`, a `hud-header` with `readout()`, and a `hud-stage`
  with one focal panel. Use `class="page deck"` only to borrow the
  list–detail or runner components; it changes no colours.
- **New colour.** Add the token to `tokens.css`, the matching entry to
  `SAFE_HUES` if templates pass it, and a row to section 5. If it has no
  state to carry, it does not ship.
- **New run card.** Follow 6.5 and state the cost tag.
- **New readout figure.** Only values already true in the files; no
  invented counts.
- **Shipping.** Bump every changed asset's `?v=` key, run
  `venv/bin/python -m pytest tests/ -q`, then
  `launchctl kickstart -k gui/$(id -u)/com.cloudtransition.dashboard` and
  check that `/` returns 200 with the new keys.
