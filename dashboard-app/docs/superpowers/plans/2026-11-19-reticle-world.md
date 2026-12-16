# Reticle World (glass, horizontal layers, emergence) Implementation Plan

> **Retired 2026-11-26. Do not execute this plan.** The reticle core, its 3D scene and the centre-emergence motion were removed at the owner's request; Today is a flat card grid and tabs fade. Kept as history only. Current rules: [DESIGN.md](../../../DESIGN.md) and [design-full.md](../../../.impeccable/design-full.md).

**Goal:** Finish the reticle-world brief: glassmorphic faces over the permanent reticle, tab layers navigated sideways, and every layer change blooming out of the reticle centre.

**Architecture:** One fixed Three.js reticle canvas is the app ground (landed, Phase 1). Panels become translucent blurred glass over it; a horizontal gesture axis (wheel deltaX, shift+wheel, touch swipe, ←/→) moves between tab layers while vertical input keeps scrolling content; layer changes animate the incoming page from the reticle centre and fire one shader pulse ring, replacing the circular View Transition wipe.

**Tech Stack:** FastAPI + Jinja2 (no build step), plain CSS tokens, ES-module JS, Three.js 0.170 + GSAP 3.12 from esm.sh, pytest contracts, headless Chromium verification.

**Spec:** `dashboard-app/docs/plans/reticle-world.md` (brief + decisions D1–D5) and `dashboard-app/DESIGN.md` (visual contracts).

**Landed before this plan (verified 2026-11-19):** reticle renders behind every tab while visible (`shown()` gate in `static/neon-today.js`); 48px lattice removed; `.sheet-faces` transparent; `.neon-fixed` always displayed with dock/callouts/pills Today-only; scene starts on load, window reveal waits for Today; narrow suite 113 passed; browser checks green at 1440×900 and 390×844.

**Commit status (2026-11-19):** all four tasks implemented and verified, but no
commit was made: `commit.draft()` sweeps ~60 files of other sessions' uncommitted
work (lessons, job-autofill, ai_usage) and cannot isolate this session's hunks in
`neon-today.*` / `index.html` from the uncommitted baseline. A scoped commit pass
is pending the user's go-ahead; the commit steps below stay open until then.
Full-suite runs flap on two process-spawning, environment-dependent tests
(`test_job_reader_permissions`, `test_codex_runs`); both pass in isolation and
neither reads a file this plan touches.

## Global Constraints

- Bump every changed asset's `?v=` key in `templates/index.html` (and `skills_registry.html`/`reader.html` for tokens/deck) in the same task.
- `venv/bin/python` only; scratch server on 8011 via eval subprocess with logs on `/Volumes/SANDISK USB/tmp-verify/` (internal disk is full — bash services fail with ENOSPC).
- No transitions on layout properties (`width`, `margin`, …) — contract `test_no_layout_property_transitions`.
- `--ink-muted` ≥ 4.5:1 on every panel face, glass included as its composite over `--void` — contract.
- `--deck-*` tokens stay aliases of base tokens; never give one its own value.
- Test-pinned markup (`test_shortcuts.py`, `test_interview_waiting.py`, `test_interviews.py`): restyle with CSS or regroup in JS, never edit that markup.
- Reduced motion: targeted overrides only; state and hierarchy stay; no wildcard kill.
- Ship step: `launchctl kickstart -k gui/$(id -u)/com.cloudtransition.dashboard`, then `/` returns 200 with the new keys and no 4xx assets.

## Review Focus

1. Vertical wheel on long tabs (Tasks, Skills) scrolls content and never switches tabs.
2. Sideways swipe over a horizontally scrollable element (nav strip, metrics tables, Today dock) scrolls that element, not the layers.
3. Arrow keys inside Interviews/Agents lists keep their list semantics; global ←/→ act only when no interactive element, dialog, deck list or fold step has focus.
4. `prefers-reduced-motion`: layer change is instant, reticle renders one frame per change, no emergence animation.
5. esm.sh unreachable: page stays usable on the solid navy ground, console carries only the `neon-today: 3D layer unavailable` warn.

---

### Task 1: Glass surfaces over the reticle

**Files:**
- Modify: `dashboard-app/static/tokens.css` (add `--glass`, `--glass-deep`, `--glass-hi`, `--glass-blur` after `--panel-hi`)
- Modify: `dashboard-app/static/style.css` (masthead ~110, `.hud-readout` ~672, `.hud-command` ~741, `.fold-column` stack ~918, `.card` ~1113, `.card-dark` ~1136, `.todo-input` ~1190, `.stat-box` ~1360)
- Modify: `dashboard-app/static/deck.css` (aliases 13–16, panel rule ~106, `.deck-list` ~624)
- Modify: `dashboard-app/static/deck-interviews.css` (`.interview-entry` ~222)
- Modify: `dashboard-app/static/metrics.css` (`.host-panel` ~89)
- Modify: `dashboard-app/static/run.css` (`.run-output-dialog` ~417), `dashboard-app/static/interviews.css` (`.interview-dialog` ~256)
- Modify: `dashboard-app/static/neon-today.css` (`--n-face`/`--n-face-deep` 17–18, panel blur 227, `.neon-pill` insert after 115, `.dock` insert after 154)
- Test: `dashboard-app/tests/test_design_contracts.py` (`_glass_composite`, `_paper_surfaces`)
- Modify: `dashboard-app/templates/index.html` (`?v=` keys)

**Interfaces:**
- Consumes: Phase 1 transparent `.sheet-faces` and permanent canvas.
- Produces: `--glass: rgba(14, 29, 51, 0.72)`, `--glass-deep: rgba(10, 22, 40, 0.8)`, `--glass-hi: rgba(20, 41, 74, 0.74)`, `--glass-blur: blur(14px) saturate(130%)`; top-level faces get `backdrop-filter: var(--glass-blur)`, nested recessed faces get the glass colour without blur.

- [x] **Step 1: Extend the contrast contract first** — add `_glass_composite(name)` (parse `rgba(r, g, b, a)` from TOKENS, composite over `--token("void")`, return `#rrggbb`) and append the three composites to `_paper_surfaces()` in `tests/test_design_contracts.py`.
- [x] **Step 2: Run it to verify it fails** — `venv/bin/python -m pytest -q tests/test_design_contracts.py -k muted_ink`; expected FAIL (`--glass rgba not found`).
- [x] **Step 3: Add the tokens and convert the faces** — tokens above; each listed selector swaps its solid `--panel*` background for the matching glass token and gains `backdrop-filter: var(--glass-blur)` (top-level only: masthead keeps `rgba(7, 16, 31, 0.78)` + the blur var; `.todo-input`, nested sunken faces and dialog bodies take the colour, dialogs also the blur); deck aliases point at the glass tokens; `--n-face` → `rgba(14, 29, 51, 0.72)`, `--n-face-deep` → `rgba(10, 22, 40, 0.8)`, Today panel blur → `var(--glass-blur)`.
- [x] **Step 4: Run the narrow suite** — `venv/bin/python -m pytest -q tests/test_design_contracts.py tests/test_wiring.py tests/test_shortcuts.py`; expected PASS (contrast holds on the composites).
- [x] **Step 5: Browser check** — scratch server (eval subprocess, USB log), headless Chromium with USB profile; at 1440×900 and 390×844 on Tasks + Interviews + Today assert `getComputedStyle(card).backdropFilter` contains `blur(14px)`, reticle visible through faces, screenshots to `/Volumes/SANDISK USB/tmp-verify/p2-*.png`, console clean.
- [ ] **Step 6: Bump `?v=` keys and commit** — keys `glass-20261119` on tokens/style/deck/deck-interviews/metrics/run/interviews/neon-today. (Keys bumped; commit deferred, see header.)

### Task 2: Horizontal layer navigation

**Files:**
- Modify: `dashboard-app/static/app.js` (tab block 1–148: add `stepTab(dir)` + wheel/touch/keyboard listeners)
- Modify: `dashboard-app/static/neon-today.js` (delete the vertical-wheel depth handler ~681–698; keep `[` `]`, PageUp/Down, dock, click, focus)
- Modify: `dashboard-app/templates/index.html` (`?v=` app.js, neon-today.js)

**Interfaces:**
- Consumes: `activateTab(tab, updateHash, origin)` from app.js.
- Produces: `stepTab(dir)` — clamped (no wrap) index move over `tabs`, calls `activateTab(tabs[next], undefined, {x: innerWidth/2, y: innerHeight/2})`; exported on `window.dashboardLayers = { stepTab }` for tests.

- [x] **Step 1: Wheel + keys in app.js** — window `wheel` (passive:false): return when `e.ctrlKey`, when `|deltaX| <= |deltaY|`, when any `dialog[open]`, when `e.target.closest('input, textarea, select, [contenteditable]')`, or when an ancestor of `e.target` up to `body` has `scrollWidth > clientWidth + 1` with `overflow-x` auto/scroll and can still scroll in `sign(e.deltaX)`; else `preventDefault()`, rate-lock 560 ms, threshold `|deltaX| >= 24`, `stepTab(sign(e.deltaX))`. `keydown` ArrowLeft/ArrowRight: same field/dialog guards plus skip when `e.defaultPrevented`, when target is inside `.fold-column`, `[data-iv-list]`, `[data-ag-list]`, `[role="tab"]`, or any `a, button, input, select, textarea, summary, [tabindex]`; then `stepTab(∓1)`.
- [x] **Step 2: Touch swipe** — `touchstart`/`touchend` on window: single touch, `|dx| > 60` and `|dx| > 1.5 |dy|`, same ancestor-scroll and field guards, `stepTab(sign(dx))`.
- [x] **Step 3: Remove Today's vertical-wheel depth handler** in neon-today.js (depth keeps dock `[data-z]`, `[` `]`, PageUp/PageDown, click and focusin); update the file header comment lines 5–7.
- [x] **Step 4: Browser gesture check** — at 1440×900: `page.mouse.wheel({deltaX: 240})` on Tasks body moves to Projects (nav `.active`), wheel on the nav strip scrolls the strip only, vertical wheel on Tasks still scrolls (`scrollY` changes, tab unchanged), `]` still changes Today's layer; at 390×844 a synthetic horizontal swipe changes tabs and vertical swipe scrolls; Interviews list keeps ArrowDown/ArrowRight row semantics with a row focused.
- [x] **Step 5: Narrow suite + keys + commit.**

### Task 3: Emergence from the reticle centre

**Files:**
- Modify: `dashboard-app/static/app.js` (replace `withPageTransition`/View Transition block 9–52 with `emerge(page, dir)`)
- Modify: `dashboard-app/static/style.css` (delete `::view-transition-*` rules ~629–636 and the `unfold` keyframes if unused)
- Modify: `dashboard-app/static/neon-today.js` (shader `uBurst` uniform + `pulse()` in the scene API; call it from a `layerchange` event)
- Modify: `dashboard-app/templates/index.html` (`?v=` keys)

**Interfaces:**
- Consumes: `stepTab(dir)` and `activateTab` from Task 2.
- Produces: `emerge(page, dir)` — WAAPI on the incoming `.page`: `[{opacity: 0, transform: translateX(dir*56px) scale(0.94)}, {opacity: 1, transform: none}]`, 480 ms, `cubic-bezier(0.16, 1, 0.3, 1)`, `transformOrigin` set to the viewport centre in page coordinates; cancelled and replaced on rapid navigation; skipped under reduced motion. app.js dispatches `window.dispatchEvent(new CustomEvent("layerchange", {detail: {dir}}))` on every activation; neon-today.js listens and fires the pulse.

- [x] **Step 1: Shader pulse** — add `uBurst` uniform; fragment adds `ring(r, mix(.2, .95, 1. - uBurst), .006) * uBurst * uGain` to the signal term; `frame()` decays `uBurst *= exp(-dt * 2.2)`; scene API gains `pulse()` setting `uBurst = 1` and `wake()`.
- [x] **Step 2: Replace the wipe** — delete `withPageTransition`/`pageTransition`/`pendingApply`; `activateTab` calls `mutate()` then `emerge(target, dir ?? 0)`; nav clicks pass `dir = sign(targetIndex - currentIndex)`; hash/restore passes 0. Remove the View Transition CSS block.
- [x] **Step 3: Wire the pulse** — `layerchange` listener calls `gl?.pulse()`; Today's own layer changes (`setLayer`) dispatch it too.
- [x] **Step 4: Motion check** — rapid clicks (5 tabs in <500 ms) end on the last tab with no snap-back; `document.activeElement` unchanged across a switch; reduced-motion emulation shows instant switch and static reticle; screenshots mid-emergence show the page scaled from centre; with `tab.route("**/esm.sh/**", {abort: true})` the page still renders and navigates on the solid navy ground with only the `3D layer unavailable` warn.
- [x] **Step 5: Narrow suite + keys + commit.**

### Task 4: Ship — docs, full suite, live server

**Files:**
- Modify: `dashboard-app/DESIGN.md` (§1 one world, §2.1 shell layers, §2.3 allowed engines, §3.1 glass row, §6.6 wheel/depth, new §6.9 horizontal layers + emergence, §7 motion table, §8 controls, §9 responsive)
- Modify: `dashboard-app/CLAUDE.md` (Spatial Today and app.js bullets, file map rows)
- Modify: `dashboard-app/docs/plans/reticle-world.md` (mark phases complete)

- [x] **Step 1: Rewrite the named DESIGN.md/CLAUDE.md sections** to the shipped truth (reticle permanent, glass tokens, horizontal layers, emergence, depth keys).
- [x] **Step 2: Full suite** — `venv/bin/python -m pytest tests/ -q -p no:cacheprovider` as a background job; expected all pass.
- [x] **Step 3: Polish scan** — the skill's widths × tabs loop (overflow, <12px text, 44px coarse floor) plus `impeccable detect --json templates static/*.css` filtered to non-advisory; fix real findings only.
- [x] **Step 4: Kickstart launchd and confirm live** — `/` 200 with the new `?v=` keys, no 4xx assets, reticle behind two non-Today tabs on :8000.
- [ ] **Step 5: Commit and update the plan checkboxes.** (Checkboxes updated; commit deferred, see header.)
