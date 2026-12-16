# Surface Brief — Mission Control

<!-- impeccable:surface-brief 1 -->

## Scope and Visitor Mode

- Surface: Mission Control dashboard, served at `/` on `agentic-os/apps/api` (`www/index.html`, port 8787). Operate mode.
- Audience: a solo operator (Roosevelt) at a workstation supervising a small pipeline of agent-run missions.
- Job: scan the full mission pipeline and approvals queue at a glance, identify the item needing a decision (running needs watching; awaiting_approval needs an approve/decide), inspect it, and act (transition / approve). Re-launch missions via the New Mission form.

## Audience, Job, Action/Task, Proof/Content, Constraints

- Audience: a single developer-operator; local-only tool; no external network dependency; dim-room workstation.
- Job: keep the pipeline moving with zero missed transitions or approvals and no stale reads.
- Proof/content: live SQLite-backed mission data; per-lane counts; per-card title, priority, created date; acceptance criteria; latest plan (task list); transition history (timeline with reason); approval requests with capability/action/reason/risk run id.
- Constraints: one HTML file + `tsx`-served Hono API on `127.0.0.1`; 5s auto-refresh; atomic state edits via API (not in-file markdown).

## Selected Direction

- Visual authority: incumbent "Control Room" world already in code — deep `#0b0e14` void ground, `#16203a→#0b0e14` radial gradient header wash, `#131722`/`#1b2130` frosted panels, neon `#7c9eff` (accent) / `#63e6be` (accent2) / `#ff6b6b` (danger) / `#ffa94d` (warn) callouts, brass-gold labels. Type is the system stack (SF/Inter). No redesign of the world; this surface refines composition and state clarity within it.
- Structural thesis: a fixed four-zone command layout — Mission Board (lane Kanban) at left, Approvals Queue + Mission Detail + New Mission stacked at right across two columns, with status colors mapped per lane and a live clock in the header.
- Focal moment: the header title + live clock give immediate "I am on station"; the lane counts and the gold-dotted accent on the selected card are the single glance that resolves "what needs a hand right now."
- Implementation consequence: edits stay within `www/index.html` and its inline `<style>`/`<script>`; preserve the auto-refresh loop and the API contract; progress is measured by scan-time of the most-urgent lane and by zero stale reads at 5s cadence.

## States and Ranges

- Content states: empty board lane ("—"), empty approvals ("All clear — no pending approvals."), empty history ("No transitions yet."), empty plan ("No plan yet."), empty selection ("Select a mission card to inspect it.").
- Density states: 0–24 missions per lane; 0–8 approvals pending. New Mission form submission in progress (submit button disabled + "Creating…").
- Error state: `#errorStrip` banner surfaced on any fetch failure.
- Data ranges: mission title (short phrase), description (280 chars), acceptance criteria (1–8 lines), plan tasks (1–12), history entries (0–∞).

## Fidelity, Breadth, Interactivity

- Breadth: single-screen surface only (the command dashboard; the runtime `/api/runs` surfaces are out of scope here).
- Interactivity: lane filtering is implicit (one lane column = one status); card select → detail panel; transition form appears only when legal next states exist; approvals resolve inline; new-mission submits and resets; 5s poll + 1s clock.

## What Remains Untouched / Anti-Goals

- Untouched: the "Control Room" visual world (colors, gradient wash, panel language, system-font type). The Mission Control upstream connection from dashboard-app at `http://127.0.0.1:8787`.
- Anti-goals for this surface: no new pages or navigation rail (this is the command screen, not a navigational hub); no glassmorphism; no spatial animation beyond the existing 0.15s micro-eases; never introduce a separate state store.

## Constraints and Open Decisions

- Platform: web, desktop-first (single operator at a workstation); must also read on a 390px viewport per the existing 980px breakpoint.
- Accessibility: polished in place — `prefers-reduced-motion` honored (motion disabled under the OS setting), visible focus ring restored on form controls, error strip is an `aria-live="assertive"` `role="alert"` region, mission cards are fully keyboard-activatable (`role=button"`, `tabindex`, `aria-selected`, `keydown` Enter/Space), and `<main>` is labeled. `prefers-color-scheme: light` is NOT added — the "Control Room" world is a deliberate dark-room use scene (dim workstation), out of scope for a refine pass.
- Open decisions (deferred to builder, must not be invented): whether the runtime `/api/runs` project/agent surfaces get pulled into this command screen or stay a separate tab; whether the "New Mission" form gains a description-vs-task template picker.

## Polish round (refine mission control)

Resolved via `refine` polish edits to `www/index.html`:

- `prefers-reduced-motion: reduce` media block now disables the `.mission-card` hover transform and all `.btn` transitions (craft floor "States" requirement — motion must honor the OS setting).
- Visible keyboard focus: form controls previously used `outline: none` with no replacement — restored as `outline: 2px solid var(--accent); outline-offset: -2px` (craft floor "Browser surfaces" / polish focus-visible).
- `#errorStrip` gained `role="alert" aria-live="assertive" aria-atomic="true"` so fetch errors are announced instead of flashing silently.
- `<main>` gained `aria-label="Mission Control command board"` for landmark clarity.
- Mission cards gained `role="button"`, `tabindex="0"`, `aria-selected`, and a composed `aria-label` (title + priority + date); a `keydown` handler activates Enter/Space for keyboard selection (cards were click-only, non-focusable).
- Action buttons now show loading states: the New Mission submit was already `Creating…`; added `Approving…`/`Rejecting…` to the approval buttons and `Transitioning…` to the transition button, each with disable/restore on completion (polish Tier 2 — missing loading states on async actions).
- Themed browser surfaces: `::selection`/`::-webkit-selection` use the world's `--accent` at 38% opacity; the horizontal `.board` scroll lane has a themed `scrollbar-width`/`scrollbar-color` + `::-webkit-scrollbar` thumb in `--border` (craft floor "Browser surfaces").
- Detector (`impeccable detect --json`) final scan: only 2 `gradient-text` warnings, both from the single `h1` neon-gradient rule — kept as a deliberate, **intentional exception**: the gradient title is the incumbent "Control Room" world's signature element and an established visual authority the brief pins. No other defect classes remain.
- Verified: server serves `GET /` → HTTP 200 with all new tokens present (confirmed live via curl); `git diff agentic-os/apps/api/www/index.html` = 42 insertions / 7 deletions; tag balance 1/1 for `<script>`/`<style>`/`<html>`/`<body>`; no new detector findings.
