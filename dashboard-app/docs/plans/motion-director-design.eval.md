---
feature: Motion Director dashboard card
status: review
rd: motion-director-design.md
mockup: motion-director-design.mockup.html
---

# Evals: Motion Director dashboard card

Create and review Salsa Segura productions from Cloudtransition’s existing Agents tab.

## Build contract

Build after approval. Run `node ~/.agents/skills/write-evals/scripts/evals.mjs run dashboard-app/docs/plans/motion-director-design.eval.md` from Cloudtransition. Automated cases use the dashboard test environment, a temporary workspace and local media fixtures; never call a live model provider. Record manual cases with screenshots under `eval-evidence/`.

## Traceability

| Requirement | Cases |
| --- | --- |
| Agent, model, mode, brief, template, city and dates, references and assets, duration, ratio, preview and final | U1, F1, F2, D1 |
| Status, logs, storyboard, playable video, QA | U2, F3, D2 |
| Approve, reject, revise, and browse retained history | U3, F3, D2 |
| Existing runner and model selection; no separate orchestration | R1 |

## Usage

### U1 — Start a production from Agents
- **Setup:** Isolated dashboard with a local provider fixture and an approved asset catalogue.
- **Steps:** Pick Motion Director, model and operating mode. Submit a brief, template, city/date range, reference, brand asset, duration and ratio. Repeat for storyboard only, preview and final.
- **Expected:** Inputs persist on the correct attempt and use the selected model. Storyboard-only never renders; preview and final preserve ratio and duration with distinct resolutions.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_motion_director.py -k create`

### U2 — Inspect a rendered attempt
- **Setup:** Isolated dashboard backed by a completed short local render.
- **Steps:** Open the attempt; inspect execution status and log, storyboard, MP4 and QA; seek in the player.
- **Expected:** The run and artifacts refer to the same attempt. Playback and seek work. QA distinguishes measured facts from human checks.
- **Verify:** manual — capture the review panel and show playback advancing after a seek.

### U3 — Review, revise and revisit
- **Setup:** Two completed attempts in a temporary workspace.
- **Steps:** Approve one, reject another, request a revision, then restart the dashboard and open production history.
- **Expected:** Decisions target exact attempts. Revision links to its parent; original media and review stay unchanged. History survives restart. No publication occurs.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_motion_director.py -k review`

## Failure

### F1 — Reject invalid production inputs
- **Setup:** Local provider fixture records calls.
- **Steps:** Submit reversed or unpaired dates, missing city on a city template, invalid duration, ratio or catalogue IDs, and disallowed model selections.
- **Expected:** Field-specific error; zero provider calls or renders.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_motion_director.py -k validation`

### F2 — Reject unsafe uploads and artifact requests
- **Setup:** Temporary workspace with a forbidden sentinel file and supported media fixture.
- **Steps:** Try an oversized upload, mismatched media type, traversal, symlink, and an artifact ID belonging to another attempt.
- **Expected:** Rejected requests neither expose the sentinel nor send references to the provider without consent.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_motion_director.py -k boundaries`

### F3 — Preserve history on execution and review errors
- **Setup:** A paused worker, an interrupted render fixture, and two reviewers targeting the same version.
- **Steps:** Submit twice, force renderer failure, and send a stale review update.
- **Expected:** No duplicate process. Failed render has logs but no completed output. Stale review returns conflict and leaves the stored decision intact.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_motion_director.py -k failure`

## Regression

### R1 — Existing agent runner and model catalogue stay intact
- **Expected:** Motion Director enters through the existing runner. Neighboring cards keep their existing provider and execution behavior.
- **Verify:** `cd dashboard-app && venv/bin/python -m pytest -q tests/test_agents_runner.py tests/test_skill_catalog_cache.py`

## Design

### D1 — Configure a production with keyboard and screen reader
- **Steps:** Compare the Create section at 1280 and 390 px. Navigate selectors, brief and upload by keyboard; submit an invalid date range.
- **Expected:** Labels and error association are announced. Focus remains visible; no horizontal overflow. Mode determines whether quality controls apply.
- **Verify:** manual — capture both widths and record focus order and announced validation.

### D2 — Distinguish pending, missing, failed and ready outputs
- **Steps:** Open empty history, a running attempt, a failed attempt and a completed attempt at 1280 and 390 px.
- **Expected:** Compare against the four review states in the mockup. Status never relies on color; unavailable artifacts show a reason.
- **Verify:** manual — capture each state and compare against the matching mockup section.
