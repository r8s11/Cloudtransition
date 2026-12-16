

# Cloudtransition Dashboard Session Plan

This is the build plan for a single-user, file-backed dashboard. [Brainstorming notes](brainstorming.md) record the original proposals. Each numbered session is one change; its **Needs** line lists prerequisites. Sessions 16–18 were optional and were done on request. Sessions 66–81 come from the 2026-12-01 Findings triage; **Parked** and **Dropped** sit at the end.

**Out of scope:** Skool login, webhooks, Postgres, row-level security, hosting, Thumbnail Studio, a product suite, Bot City and a Next.js rewrite.

## How to start any session

Paste this into the model, filling in the session number:

> Work in `/Volumes/SANDISK USB/work/Cloudtransition/dashboard-app`. Read `CLAUDE.md`, then `docs/plans/phases.md` session **N** only. Read the listed files and any dependencies needed for that session. Run its checks, update its Status row, and write a 3-line handoff. Before closing, use `findings-to-session-plan` to append findings and tool recommendations to the [workspace inbox](../../../Findings.md), not the plan.

Rules for every session:

- One session, one change. Do not start the next session.
- No paid model or API calls (OpenRouter, Jev, Claude, Codex runs) without the user's yes. Use fixtures, `--payload` modes and monkeypatched runners in tests.
- Keep `X-Requested-With` CSRF checks, `_atomic_write` and `_FILE_WRITE_LOCK` on every new write.
- After Python changes, restart with `launchctl kickstart -k gui/$(id -u)/com.cloudtransition.dashboard` and confirm `/` returns 200.
- Bump `?v=` in `templates/index.html` for any shipped JS or CSS.
- Check: `venv/bin/python -m pytest tests/ -q` must pass. UI sessions also run `sh dashboard-app/scripts/screenshot.sh <tab> 390` and `1280` from the workspace root and look at both images.

## Stage A: job search and money (urgent)

### Session 1: Weekly work-search CSV

- **Read:** `core/work_search.py`, `routes/interviews.py` (lines 30–70), `static/work-search.js`, `tests/test_work_search.py`.
- **Do:** add a CSV download of the selected week on the Career tab's Weekly work-search report. Exact header:
  `Date of Activity,Type of Activity,Activity Description,Position applied for,Business / Employer name and address,Result of contact`
  Dates as `MM/DD/YYYY`. Missing fields keep the report's "Not recorded" wording. Use the `csv` module so commas and quotes are escaped.
- **Done when:** a test builds a week with a comma in the employer address and gets a valid CSV with that exact header; the button downloads `work-search-activities-YYYY-MM-DD.csv`.
- **Needs:** nothing.

**Handoff (2026-11-29):** `GET /api/career/work-search.csv?start=` (`routes/interviews.py`) serves `ws.csv_text()` (`core/work_search.py`) as an attachment named `work-search-activities-YYYY-MM-DD.csv`.
Career tab shows a "Download CSV" link beside Copy week report only when the week has activities (`static/work-search.js`, `?v=20261129-csv`).
Check: new test passes; 695 pass, 2 unrelated pre-existing failures in `tests/test_ai_usage.py` ("Unknown model for claude"); 390/1280 screenshots OK.

### Session 2: Fastest path to money runner

- **Read:** `core/config.py` (`SKILL_RUNNERS` and the comments above it), `templates/pages/run.html`, `tests/test_run_engine.py`.
- **Do:** add one model runner card. Require the user's list of ideas and substitute it for `[your ideas]` in the prompt below. `context_files`: `skills/skills-inventory.yml`, `resume/master.md`, `freelance/monetization-plan.md`, `TASKS.md`. The relevant task context is the Monetization section. Put the card in the Model and API section of `run.html`.

  > “What’s the fastest path to money for ME… with what I ALREADY have?"
  >
  > List every skill I’ve built, problem I’ve solved, and audience I can reach without paying for ads based on everything you know about me.
  >
  > For each idea I’m considering, tell me the assumption most likely to be wrong, what the first 90 days actually look like, and what kind of person quits this and why: [your ideas].
  >
  > Score each idea on whether I can get a paying customer in 30 days, I’d still want to do it in year 3, it uses what I already have, and the failure is recoverable… then tell me which wins.

- **Done when:** the card appears with an ideas input, admission rejects empty input, and existing runner tests pass. Do not start a real run.
- **Needs:** nothing.

**Handoff (2026-11-29):** `money-path` card in `SKILL_RUNNERS` (`core/config.py`, before `forge-review`): Claude, read-only, "Your ideas" text input fills `{input}` in the verbatim brainstorming.md prompt; listed in run.html's Model and API section.
Model is `claude-sonnet-5-5`: the `"sonnet"` default other cards use is not in `ALLOWED_MODELS` and returns "Unknown model" (same cause as the 2 `test_ai_usage` failures). Fix separately.
Check: `tests/test_run_engine.py` adds an empty-input rejection test; 696 pass, the same 2 `test_ai_usage` failures; card present in `/api/skills/catalog`; no real run.

### Session 3: One-page résumé target

- **Read:** `core/resume_export.py` (`pdf_pages`), `routes/base_cv.py` (the `needs_confirmation` path), `tests/test_resume_export.py`, the `cv-tailor` entry in `core/config.py` (around line 571).
- **Do:** keep the hard limit at 2 pages. Add a soft target of 1: when an exported résumé runs to 2 pages, report "2 pages; target is 1" with the longest sections listed as places to cut. Apply this to Base CV variants and to tailored CVs from `cv-documents`.
- **Done when:** tests cover 1 page (no notice), 2 pages (notice), 3 pages (still needs confirmation).
- **Needs:** nothing.

- Base CV and tailored exports report the one-page target at two PDF pages and name the two longest sections by text length.
- One page stays quiet; Base CV still asks for confirmation at three pages.
- Verification: 27 résumé export, Base CV route, and tailored document tests passed; `node --check static/base-cv.js` passed.

### Session 4: ATS check before submitting

- **Read:** `core/resume_export.py`, `core/cv_documents.py`, `.opencode/agents/cv-adapter.md` (section "ATS-aware tailoring"), one Job Reader output under `workspace/agents/job-reader/outputs/`.
- **Do:** new `core/ats_check.py`, deterministic, no model. Check a tailored CV for: a text layer in the PDF, standard section headings, no tables or columns that break parsing, contact line readable as text, and the posting's required keywords from the Job Reader output (present or missing). Result: `pass` or a list of issues. Show it on the application row next to Preview/PDF/Word. Show "Fix ATS issues before you apply" until it passes; you can still override. Never show a numeric ATS score.
- **Done when:** fixture tests cover a clean CV, a missing keyword, and a PDF without a text layer.
- **Needs:** session 3 (same export path).

- The application row checks the downloadable PDF locally and lists present and missing required terms from Job Reader.
- The review is advisory: Mark applied remains available. Column detection flags repeated aligned gaps, not every possible parsing problem.
- **Submission boundary:** Mark applied records an action; it does not submit an application. If a submission step is added, require an ATS pass or an explicit override there. CV Adapter's `keyword_map` is evidence, not a score.
- Verification: 21 ATS fixture and interview-agent tests passed. No model call or application submission.

### Session 5: Prep kit generator (pitch and 3 questions)

- **Read:** the `cv-tailor` and `cv-documents` entries in `core/config.py`, the `post_run` handling in `routes/runs.py`, `tests/test_interview_agents.py`.
- **Do:** when a tailored CV finishes, queue a separate model run, the way Job Reader queues Skill Gaps. That run writes `workspace/agents/cv-adapter/outputs/prep-<job id>.json` with `pitch` (about 150 words, from the Job Reader output and tailored CV, no invented facts) and `questions` (3 tough, job-specific interview questions). The tailoring run must not wait for it. A failure leaves the CV untouched.
- **Done when:** a test with a monkeypatched runner shows tailoring completes first, the prep run is queued, and a malformed result is rejected without writing.
- **Needs:** nothing. Uses a paid model at runtime; test without calling it.

- A completed tailored export queues a separate paid Claude run. The parent does not wait for the pitch or questions.
- Only validated kits replace `prep-<job id>.json`; invalid output leaves the CV and any existing kit unchanged.
- Verification: 68 prep, application-agent and document tests passed with no live model call.

### Session 6: Prep kit display

- **Read:** `templates/index.html` (`#interviewMode` dialog), `static/interviews.js`, `templates/interview_sheet.html`, `templates/pages/today.html`, `core/now.py`.
- **Do:** show the pitch in Interview mode and on the prep sheet. Add a Today card, "Practice: 3 questions for <company>", for the newest prep file with unanswered questions. Each answer saves to the row's `interview_notes` through the existing `/api/interviews/text`. The card can be skipped and never blocks anything.
- **Done when:** card renders with a fixture prep file, hides when none exists, and an answer saves. Screenshots at 390 and 1280.
- **Needs:** session 5.

- Interview mode and the printable sheet show the selected application's pitch when a valid kit exists.
- Today offers the newest unanswered kit. Skip writes nothing; Save appends to interview notes and refuses stale writes.
- Verification: 83 focused tests passed; fixture screenshots: `runs/shots/prep-practice-390.png` and `runs/shots/prep-practice-1280.png`.

### Session 7: Triage checks learning programs

- **Read:** first `~/.agents/skills/typesafe-ai/SKILL.md`, then `scripts/triage_jev.py` and `tests/test_triage_jev.py`.
- **Do:** give triage the learning programs as candidate destinations: the `### AWS recertification` and `### Job-search skills` sections in `TASKS.md`, plus `LEARNING.md` topics. Add one typed question: is this item part of a learning program? When yes, file it in that section and mark it priority. Keep the existing thresholds pattern in `decide()`.
- **Done when:** `--payload` output shows the new question; tests cover a learning item and a non-learning item. No live Jev calls.
- **Needs:** nothing.

- Triage asks whether each item advances a learning program. Confident matches are filed with `**Priority:**`.
- AWS recertification has its own destination; active study and course topics from `LEARNING.md` route to Job-search skills. Conflicting answers stay in Inbox.
- **Learning source:** `plans/skill-gaps-learning-plan.md` is represented by its track in `LEARNING.md`; triage does not send the plan body to Jev.
- Verification: 22 offline triage tests passed; `--payload` showed the new question for all 12 items. No live Jev calls.

## Stage B: safety and control

### Session 8: Security headers and attack tests

- **Read:** `app.py`, `core/workspace_content.py` (lines 155–190), the list of POST routes (`rg -n '@router.post' routes`).
- **Do:** middleware adding `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff` and `Referrer-Policy: same-origin` to all responses. Do not override the stricter CSP already set on file routes. Keep the Workspace map iframe working. New `tests/test_attacks.py`: path traversal on `/api/file`, every POST without the CSRF header gets refused, privacy-flagged paths are refused, script text in a capture is stored as text and rendered escaped.
- **Done when:** the new tests pass and Workspace map still loads.
- **Needs:** nothing.

- Dashboard responses now default to SAMEORIGIN framing, nosniff and same-origin referrers. Workspace files retain their stricter sandbox and no-referrer policy.
- **Framing decision:** the brainstorm proposed global `frame-ancestors 'none'`. Keep same-origin framing instead: `'none'` would block the dashboard's own map iframe.
- Every POST, including Mission Control proxy writes, requires `X-Requested-With: XMLHttpRequest` before dispatch.
- Verification: 45 security and proxy tests passed. Headless Chrome loaded the real Workspace map inside an isolated same-origin iframe.

### Session 9: Stop all runs

- **Read:** `routes/runs.py` (`_RUNS`, `_RUNS_LOCK`, the cancel route near line 1486), `templates/index.html` masthead, `static/run.js`.
- **Do:** `POST /api/skills/runs/cancel-all` reuses the single-run cancel logic for every running entry and stops batch queues. Add a masthead button that shows only while something runs and asks once to confirm.
- **Done when:** a test with two fake running jobs cancels both; the button hides when idle.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `POST /api/skills/runs/cancel-all` (CSRF-gated) calls `cancel_locked()` on every `_BATCH_RUNS` entry; returns `cancelled` and `not_cancellable` (non-batch running ids).
- Masthead `[data-stop-all-runs]` is hidden unless a poll sees a running run; one `confirm()` before POST. run.js `?v=stop-all-1`.
- Test `test_cancel_all_cancels_every_batch_run` passes; 2 pre-existing `test_ai_usage.py` failures ("Unknown model for claude") untouched.

### Session 10: Connections page

- **Read:** `app.py` (`_load_env_file`), `core/ai_usage.py`, `routes/pages.py`.
- **Do:** a Connections view listing each key or login the server process sees: OpenRouter, TypeSafe, Claude, Codex. Show set or missing and the last 4 characters only. A Test button makes the cheapest no-cost check per service (for example, a models list) and reports pass or fail. Keys never go to the browser, logs or error text.
- **Storage:** inspect the existing process environment and Keychain-backed logins. Do not create a credential vault.
- **Done when:** a test asserts the response never contains a full key; a missing key shows "missing" without crashing.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `core/connections.py` reads OpenRouter/TypeSafe env keys, the Claude Keychain login and Codex `auth.json` (via `ai_usage` readers); only set/missing + last 4 leave it; failures report exception type or HTTP status only.
- `GET /connections` (standalone page, linked from the Agents tab header) and CSRF-gated `POST /api/connections/{id}/test`: OpenRouter `GET /api/v1/key`, Claude/Codex usage endpoints; TypeSafe has no known free check, so Test is shown as "No free check".
- `tests/test_connections.py` (2 tests) passes; full suite 797 passed, same 2 pre-existing `test_ai_usage.py` failures. Live `/connections` 200, all four show "set".

### Session 66: Stop all runs stops ordinary runs too

- **Read:** session 9's handoff, `routes/runs.py` (`_BatchRun.process`, `_execute_run`, `api_cancel_all_runs`), `static/run.js` (the masthead `[data-stop-all-runs]` button).
- **Do:** start ordinary Claude, OpenCode and Codex runs through a process-group handle like `_BatchRun.process`, so single cancel and cancel-all stop them. Any run kind still without a handle is counted in the confirm prompt ("2 runs cannot be stopped") instead of being promised.
- **Done when:** a test with one batch and one ordinary fake run cancels both; `not_cancellable` lists only runs with no handle; the button never promises to stop a run it cannot.
- **Needs:** nothing. Regression gap in session 9 (Findings 2026-11-29 item 7).
- **Handoff (2026-12-01):** `_execute_run` now gives every subprocess run (Claude, OpenCode, Codex, shell, the email check) a `_BatchRun` handle via `register_locked()`, which also sets `cancellable: true` on the run entry; `finish()` clears both. Only OpenRouter runs (HTTP, no process) and `error` specs stay handle-less and land in `not_cancellable`. Ordinary runs cancelled this way log "Cancelled by Stop all runs."; batch items keep "Cancelled by Kill batch run.". The masthead button opens a native `<dialog id="stopAllDialog">` (autofocus on Keep running, `closedby="any"`) that counts runs from the last poll: "1 run will stop. 1 run cannot be stopped and will finish on its own."; Stop runs is disabled when none can stop. Tests that stub `subprocess.run` for `_execute_run` must also stub `_BatchRun.run`.
- **Check:** `test_cancel_all_stops_ordinary_and_batch_runs_but_names_http_runs` (real sleeping subprocesses, one batch, one ordinary, one handle-less); full suite 901 passed, 1 skipped; live server restarted, headless browser with stubbed run list: dialog modal, focus on Keep running, Keep sends nothing, Stop posts once and announces "Stopping 1 run. 1 run cannot be stopped.".

### Session 67: Warn before saving run output to shared memory

- **Read:** session 16's handoff, `templates/index.html` (`#runOutputRemember`), `static/run.js` (the remember form).
- **Do:** add one line above "Save to second brain": "Remove credentials, private notes and employer details before saving." Saving stays manual.
- **Done when:** the line shows in the form at 390 and 1280; nothing is written until the button is pressed.
- **Needs:** nothing.
- **Handoff (2026-12-01):** The Remember this form displays the requested privacy warning immediately before Save to second brain. Saving remains a manual form submission.
- **Check:** 72 targeted tests passed; isolated browser fixture confirmed the warning is visible above the button at 390px and 1280px without form overflow. No memory was saved.

### Session 68: Connections Test reuses the usage cache

- **Read:** session 10's handoff, `core/connections.py` (`test`, the `ai_usage._claude`/`_chatgpt` lambdas), `core/ai_usage.py` (`usage`, `CACHE_SECONDS`, `ERROR_CACHE_SECONDS`).
- **Do:** Claude and Codex Test read `ai_usage.usage()` (cached, so repeated taps cannot earn HTTP 429) and show the reading's age. OpenRouter keeps its direct check with a 60 s per-service cooldown.
- **Done when:** two Tests within 60 s make one upstream call (monkeypatched counter); a cached failure still reports its status.
- **Needs:** nothing.
- **Handoff (2026-12-01):** Claude and Codex connection tests use the shared usage cache and display the age and outcome of the latest check. A failed refresh remains visible even when usage retains a previous good reading. OpenRouter caches its direct check for 60 seconds, including failures; a changed key waits for the cooldown.
- **Check:** 86 focused tests passed, including repeated checks, cached HTTP 429, stale success, cooldown expiry and key rotation. An isolated browser fixture showed the check age without calling providers.

## Stage C: visibility

### Session 11: Runs ledger

- **Read:** `routes/runs.py` (`_log_run`, `/api/skills/runs`), a sample of workspace `runs.log` (last 20 lines only).
- **Do:** a Runs view from `runs.log` JSON lines: date, card, engine and model, duration, exit code, output link, and cost when OpenRouter reported it. Skip old plain-text lines. Page the results.
- **Done when:** a test with a fixture log including a plain-text line returns only JSON entries, newest first.
- **Persistence check:** after clearing the in-memory run list, the ledger still shows recorded runs from the fixture log.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `runs_ledger()` in `routes/runs.py` reads all of `runs.log`, keeps each run id's newest JSON event (plain-text lines skipped), sorts by `started` desc, 25 per page; served as `GET /api/skills/runs/ledger?page=` and standalone `GET /runs` (`templates/runs_ledger.html`), linked from the Run tab header.
- Cost column shows `cost` only when an event carries it; no runner records cost yet, so it reads "—" today. Output links go to `/api/file?path=` (same privacy rules).
- `tests/test_runs_ledger.py` (2 tests) passes; suite 799 passed, same 2 pre-existing `test_ai_usage.py` failures. Live: `/runs` 200, 191 runs over 8 pages.

### Session 12: Subscriptions overlap

- **Read:** `core/money.py` (`FIELDS`, `build_money_view`), the `bills` section of `finance/tracker.yml`, `tests/test_money.py`.
- **Do:** an optional `kind: ai|app` tag on bills, a monthly total for tagged bills on Money, and a flag when two tagged bills do the same job (for example, two chat plans).
- **Done when:** tests cover the total and the overlap flag; untagged bills behave as before.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `core/money.py` bills gain optional `kind` (`none|ai|app`) and `job` (free text; overlap key defaults to the kind); `_render` drops them when unset, so untagged lines keep their exact bytes.
- `build_money_view()` adds `subscriptions_total`, `subscriptions_count`, `subscription_overlaps` (same kind + job, case-insensitive); Money's Recurring bills card shows the total, one "Overlap: …" note per group and a per-bill tag.
- 2 new `tests/test_money.py` tests pass; suite 801 passed, same 2 pre-existing `test_ai_usage.py` failures. No real bills are tagged yet, so the live card shows no subscription line.

### Session 13: Outreach streak and 100-day grid

- **Read:** `core/now.py` (how `applied` entries are counted), `core/work_search.py`, `routine.md` (job-search target only).
- **Do:** count applications and outreach per day from tracker timeline entries and work-search activities. Show the current streak against the routine's target, plus a 100-day grid on the Career tab. Read-only.
- **Done when:** tests cover a streak break and a day with zero; screenshots at 390 and 1280.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `core/outreach.py` counts distinct employers per day from `applied` timeline dates (`now.application_log`) plus `work_search_activities` (one contact logged in both counts once); target = routine's `N applications/day` via `now.goals`. Weekends below target neither break nor extend the streak; today counts once met.
- Career tab "Outreach streak" card (first in the focal column; `career.css?v=outreach-1`) shows streak, today vs target, 100-day total and a Mon-first week grid. Live: 0-day streak, 19 contacts in 100 days.
- `tests/test_outreach.py` (3) passes; suite 804 passed, same 2 pre-existing `test_ai_usage.py` failures. Shots `runs/shots/career-{390,1280}.png`; `scripts/screenshot.sh` now waits for `#boot` to lift (it captured the boot screen at 390).

### Session 14: Command palette

- **Read:** `static/app.js` (tab navigation), `templates/index.html` (`nav_groups`), `/api/skills/catalog` response shape.
- **Do:** ⌘K / Ctrl+K opens a palette to jump to tabs, open runner cards, open Reader files (`/api/files`) and ask the Brain. Keyboard only works; Escape closes; focus returns to where it was.
- **Done when:** manual browser check at 390 and 1280; no conflict with existing ←/→ tab keys.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `static/palette.js` + `palette.css` (`?v=palette-1`): ⌘K/Ctrl+K opens a native modal `<dialog>` combobox over tabs, runner cards (`/api/skills/catalog` `skills[]`, opens Run and focuses the card) and Reader files (`/api/files` → new `/reader?file=` deep link in `reader.html`); typing adds "Ask the brain" (submits Today's `#brainAskForm`). ↑↓/Enter/Esc; focus returns on close unless an action moved it.
- Browser check (WebKit, 390 and 1280): open, Esc close, focus back to `#tab-today`, ArrowRight did not switch tabs while open, tab/runner/brain/file actions all landed. Shots (Chrome CDP): `runs/shots/palette-{390,1280}.png`.
- Suite 804 passed, same 2 pre-existing `test_ai_usage.py` failures. `/api/files` lists `.trail/`/`.scratch/` caches, so file hits are noisy; filtering that is the Reader's call, not done here.

### Session 69: Ledger shows Auto reason, effort and a readable output

- **Read:** session 11 and 15 handoffs, `routes/runs.py` (`runs_ledger`, the `keep` tuple), `templates/runs_ledger.html`.
- **Do:** keep `auto_reason` and `effort` in ledger rows and show them as columns. The output link opens the Reader (`/reader?file=`) instead of `/api/file` JSON.
- **Done when:** a fixture log with an Auto run shows its reason and effort; the output link is a Reader URL; privacy rules are unchanged.
- **Needs:** nothing.
- **Handoff (2026-12-01):** Ledger rows retain and display effort and Auto reason, with dashes for older records. Output links open Reader, including unindexed run-output text files; Reader still fetches through the existing privacy-checked `/api/file` endpoint.
- **Check:** 104 focused ledger, privacy and Auto tests passed. An isolated browser fixture verified 390px and 1280px layouts, an encoded output path opening in Reader, and `.env` remaining unavailable.

### Session 70: Record OpenRouter cost in runs.log

- **Read:** `routes/runs.py` (the OpenCode/OpenRouter runner, `_record_run_locked`), session 11's handoff.
- **Do:** when the runner's output reports a cost, write `cost` (USD number) to the run's JSON event; the ledger column shows it, and a run without one stays "—".
- **Done when:** a monkeypatched run that reports a cost logs it and the ledger shows it; one without shows "—". No paid call in tests.
- **Needs:** session 69 (same template). First confirm the runner exposes cost at all; if it does not, move this session to Dropped.
- **Handoff (2026-12-01):** OpenRouter's non-streaming Chat Completions response exposes `usage.cost`; the runner records a finite, non-negative numeric value, including zero, in the completion event. Missing or invalid costs stay absent. OpenCode's plain output is not interpreted as billing data.
- **Check:** 85 focused runner and ledger tests passed, with mocked responses only. An isolated browser fixture displayed the recorded cost and the dash for a missing cost.

### Session 71: Palette and Reader skip cache folders

- **Read:** session 14's handoff, `routes/files.py` (`EXCLUDED_DIRS` line 26, `discover_md_files`).
- **Do:** exclude `.trail` and `.scratch` cache folders; include `dashboard-app/docs` (so this plan is findable) while the rest of `dashboard-app` stays excluded.
- **Done when:** a test lists no `.trail/` file and does list `dashboard-app/docs/plans/phases.md`; privacy checks still apply.
- **Needs:** nothing.
- **Handoff (2026-12-01):** `routes/files.py` `EXCLUDED_DIRS` now covers `.trail` and `.scratch`, and `discover_md_files` exempts only the `dashboard-app/docs/` subtree (so the plans are findable from the Palette and Reader); the rest of `dashboard-app` stays excluded. `api_file` privacy rules are untouched.
- **Check:** `test_discovery_skips_cache_folders_but_lists_dashboard_docs` watched failing first (cache files listed, docs missing), then green; suite 915 passed, 1 skipped. Live `/api/files`: 1041 files, `dashboard-app/docs/plans/phases.md` listed, zero `.trail/`/`.scratch/` entries, no other `dashboard-app/` path.

## Stage D: depends on earlier stages

### Session 15: Auto engine pick

- **Read:** `core/ai_usage.py`, `routes/runs.py` (`_parse_model`, the run gate), session 11's ledger code.
- **Do:** an "Auto" model option that picks by card type and uses the account with room left. It shows a one-line reason ("Claude at 92%, using Codex") before the run starts. You can always pick by hand.
- **Done when:** tests cover both accounts free, one at its limit, and both at their limits (refuse with a reason).
- **Needs:** sessions 10 and 11.
- **Handoff (2026-11-29):** `_auto_pick(cfg)` in `routes/runs.py`: OpenCode agent cards take the free OpenCode model (no account); other cards try Claude (card model if valid, else `claude-sonnet-5-5`), then Codex's first model, using `ai_usage.usage()`; both full or unknown → 429 with "Claude at N% and ChatGPT at N%; …". `model: "auto"` on `/api/skills/run` resolves first and records `auto_reason` on the run; `GET /api/skills/auto?skill=` previews it.
- `run.js` (`?v=auto-pick-1`) prepends an opt-in "Auto — pick by usage left" option (card defaults unchanged) and shows the reason line under the pickers when Auto is selected. Browser check: live reason read "Claude usage unknown and ChatGPT at 100%; no account has room…".
- `tests/test_auto_pick.py` (4) passes; suite 808 passed, same 2 pre-existing `test_ai_usage.py` failures (cards' stale `claude:sonnet`, session 31).

## Maybe (only on request)

- **Session 16:** "Remember this" button on run output, calling `/api/brain/remember` by hand.
  - **Handoff (2026-11-29):** Run output dialog (`index.html` `#runOutputRemember`, `run.js?v=remember-1`) gains a "Remember this" disclosure, prefilled after load (title = card label, summary = first line with text, body = output + `Source: <path>`); nothing saves until you press "Save to second brain" (`POST /api/brain/remember`, CSRF header).
  - Browser check (WebKit 390): opening a run output showed the form prefilled. Not submitted, so no memory was written.
  - Suite 810 passed, same 2 pre-existing `test_ai_usage.py` failures.
- **Session 17:** one `scripts/check.sh` running pytest, a secret scan and the 390/1280 screenshots.
  - **Handoff (2026-11-29):** `sh dashboard-app/scripts/check.sh [tab …]` runs pytest, a regex secret scan of git-tracked/untracked-not-ignored files (skips `.agents/` vendored skills; a fake key line ends with `secret-scan: ignore`), then `screenshot.sh` at 390/1280 per tab (default `today`); prints a summary, exits 1 on any failure. Not a git hook.
  - Marked 4 existing test canaries/fixtures with `secret-scan: ignore`; scan now reports none. No gitleaks on this Mac, so the scan is regex-only.
  - Ran it: pytest fails only on the 2 pre-existing `test_ai_usage.py` tests, so it exits 1 until session 31 fixes them.
- **Session 18:** Approvals inbox collecting Email updates proposals, Base CV confirmations and paid-run confirmations. Only once more flows send or spend.
  - **Handoff (2026-11-29):** User chose the small version: Today "Approvals" card (first in the lower grid, `neon-today.css?v=approvals-1`) lists pending Gmail Reader proposals from `email-updates.json` via `routes/pages.py` `_approvals()`; "Review email updates" jumps to Interviews and opens that panel (`app.js?v=approvals-1`). Base CV confirmations and paid-run confirms are not queued anywhere, so they stay where they are.
  - `tests/test_approvals.py` (2) passes; suite 810 passed, same 2 pre-existing failures. Context key is `pending`, not `items` (Jinja reads `.items` as the dict method).
  - Live: 0 pending, card reads "Nothing waiting for approval."; shots `runs/shots/today-{390,1280}.png`.

## Stage E: career evidence and follow-through

Sessions 19–24 are approved. They do not depend on the parked sessions above.

### Session 19: Preserve the résumé actually sent

- **Read:** `core/cv_documents.py`, `routes/interviews.py`, `static/interviews.js`.
- **Do:** when recording an application, let the user identify the exported PDF or Word file they sent. Keep a private read-only snapshot linked to that application, separate from the latest draft. A download is not evidence of submission.
- **Done when:** replacing the latest export leaves the sent copy unchanged; skipping selection shows “Not recorded.” Other applications cannot retrieve that copy through their rows.
- **Needs:** tailored document exports.
- **Handoff (2026-11-29):** Each Interviews row has a "Sent résumé" control: it lists the row's current PDF/Word exports (`GET /api/interviews/sent-files`), and `POST /api/interviews/sent` copies the chosen file to a private snapshot at `workspace/agents/.cv-exports/sent/sent-<job id>.<ext>` (`cv_documents.record_sent`) and records `sent_resume` on the tracker row. `GET /api/interviews/sent` serves only that row's snapshot; `/api/file` already refuses binary formats, so the snapshot is unreachable through the generic reader.
- Replacing or rerendering the latest export never touches the snapshot; skipping leaves "Not recorded. A download is not evidence of submission." Nothing here submits an application.
- `tests/test_sent_resume.py` (4) passes; suite 844 passed. Browser check: control renders with the Not-recorded note. `test_interview_waiting.py::test_update_panel_is_grouped` slice updated (the new details precedes the tools panel).

### Session 20: Find conversations without a follow-up

- **Read:** `core/interview_view.py`, `templates/pages/interviews.html`, `routes/interviews.py`.
- **Do:** add a weekly review filter for open conversations without a dated next step. Reuse the next-step editor. Leaving a conversation undated is valid; send no reminders.
- **Done when:** a fixture screen with no date appears; adding a date removes it. Closed rows and already-dated overdue steps do not appear.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `weeklyReview` in `static/deck-interviews.js` (segment `review`, count `data-iv-count="review"`) keeps a row when it is `active`/`waiting` and the row has no `.iv-row-meta time`; saving a date through the existing next-step editor adds the `<time>` and drops it.
- Closed rows are excluded by `data-group`, and a dated overdue step already carries `<time>`, so neither leaks in; no reminder path was added.
- Check: `venv/bin/python -m pytest tests/ -q` → 851 passed, 1 skipped; live DOM on `/` shows "Weekly review 6" with 6 undated open rows, 9 closed undated rows excluded, 0 dated-overdue rows present.

### Session 21: Attach evidence to a skill

- **Read:** `core/skill_gaps.py`, `templates/_skill_gaps.html`, `routes/interviews.py`, `static/interviews.js`.
- **Do:** let the user link a skill to a concrete example and label it as lab, project or work experience. Show the example beside matching requirements in Interview mode without changing the résumé.
- **Done when:** a lab example appears for a matching posting, keeps its lab label, and is absent from unrelated requirements. Saving it leaves résumé files untouched.
- **Needs:** nothing.
- **Handoff (2026-11-29):** examples live in `interviews/skill-evidence.json` (`config.SKILL_EVIDENCE_FILE`), loaded by `skill_gaps.load_skill_evidence()` and attached to each requirement as `linked`; `POST /api/interviews/skill-evidence` (CSRF, `_FILE_WRITE_LOCK` + `_atomic_write`) appends one entry and returns the rebuilt list for that skill.
- Interview mode shows them: `/api/interviews/detail` now carries `skill_requirements`, `paintEvidence` in `static/interviews.js` renders each requirement with its examples and a skill/kind/example form; `_skill_gaps.html` shows the same lines under each requirement.
- Check: `venv/bin/python -m pytest tests/ -q` → 854 passed, 1 skipped. Live: Judge Group L2 dialog listed 9 requirements, a lab example saved to API showed "Lab · …" on that row only, other rows unchanged; `resume/` mtimes stayed 12:15 (pre-session).

### Session 22: Generate a LinkedIn post draft

- **Read:** `core/config.py` (`SKILL_RUNNERS`), `routes/runs.py`, `templates/pages/run.html`, `static/run.js`.
- **Do:** add a Career content runner that turns one public-safe note supplied by the user into an editable LinkedIn draft. Use the note's details about the problem, work and result; ask for missing facts rather than inventing metrics. Show the source and model before starting. Never include tracker records, private notes or employer files automatically.
- **Done when:** empty input is refused; a fixture runner receives only the approved note and drafting instructions; the user can edit and copy the result. No LinkedIn credentials, posting endpoint or live model call in tests.
- **Needs:** nothing. A lab example from session 21 can be pasted, but no evidence library is required.
- **Handoff (2026-11-29):** `linkedin-draft` card in `SKILL_RUNNERS` (`core/config.py`): Claude read-only, no `context_files`, "Public note" text input fills `{input}`; listed in run.html's Model and API section.
- Prompt uses only the note's problem/work/result, asks for missing facts instead of inventing metrics, never pulls tracker/private/employer files; output dialog text remains selectable for edit/copy.
- Check: empty note returns 400 "Public note is required", catalog contains the card, fixture `_resolve_run` carries only the note; suite 841 passed, 3 failed pre-existing in `test_sent_resume.py`/`test_interview_waiting.py` (reproduce without this change).

### Session 23: Test a money idea with a buyer

- **Read:** `core/config.py` (`money-path`), `templates/pages/money.html`, `routes/money.py`.
- **Do:** let the user turn a chosen idea into one experiment: offer, audience, price and review date. Record no reply, conversation or payment at review; let the user repeat or stop. Do not contact buyers or collect payments.
- **Done when:** an experiment survives reload and a recorded conversation does not count as revenue.
- **Needs:** session 2.
- **Handoff (2026-11-29):** `experiments:` list in `finance/tracker.yml` via `core/money.py` (`LISTS`/`FIELDS`/`ORDER`, date type, auto-creates the section); `routes/money.py` accepts kind `experiments` and refuses Verify on it.
- Money tab "Buyer experiment" card (`money.html` + date input branch) creates one idea/offer/audience/price/review-date row and reviews it by editing outcome (`no_reply`/`conversation`/`payment`) with a new date to repeat or `stopped` to stop; outcomes never enter plan totals, no contact or collection.
- Check: experiment survives reload, recorded conversation leaves income/outflow byte-identical, bad date/CSRF refused; suite 844 passed, 1 skipped.

### Session 24: Undo a single triage move

- **Read:** `scripts/triage_jev.py`, `tests/test_triage_jev.py`, `core/store.py`.
- **Do:** record enough information to reverse one move from Inbox. Remove only a priority marker triage introduced. Refuse undo if the filed line changed or its identity is ambiguous; show the difference rather than restoring an old file.
- **Done when:** undo restores one fixture item while preserving unrelated edits and pre-existing priority. A changed or ambiguous match writes nothing.
- **Needs:** session 7.
- **Handoff (2026-11-29):** every filed move is recorded in `runs/triage-moves.json` (`move_record`): exact Inbox line, its old neighbour, the exact filed line, destination heading and whether triage added the priority marker.
- `triage_jev.py --undo [ID]` (newest when no id) removes only the recorded filed line, refuses with `recorded:`/`current:` when it changed, vanished or matches twice, and re-inserts the item in its old Inbox place; write path is `_FILE_WRITE_LOCK` + `_atomic_write`; no model call.
- Check: 6 undo tests (unrelated edit kept, introduced marker removed, pre-existing priority kept, changed/ambiguous/unknown refused byte-identically); suite 851 passed, 1 skipped; `/` 200.

## Stage F: tutorial → experiment → post

Approved for implementation. Use one file-backed experiment record across these sessions; do not create separate Today, Run and publishing queues.

### Session 25: Tutorial output to experiment note

- **Read:** `core/config.py` (`youtube-summary`), `templates/pages/run.html`, `static/run.js` (output dialog), `core/store.py`.
- **Do:** offer “Try this” on a completed tutorial summary. Start a private note with source URL, selected takeaway, topic, prompt or skill tried, and observed result. Allow manual entry after watching a tutorial without running a model.
- **Done when:** selecting a fixture takeaway preserves its source after reload, leaves the result blank, and starts no new run. Saving a failed trial records the user's words.
- **Needs:** existing YouTube summary runner.

### Session 26: Experiment to social draft

- **Read:** session 25's note and session 22's draft composer.
- **Do:** pass only a user-reviewed, public-safe excerpt into the existing composer. Add a short-video format targeting 45 seconds: an original hook, a demonstration and the observed result. Allow a reference link and a description of the opening technique. Do not import another creator's script or footage.
- **Done when:** a fixture note prefills either format without starting a model. Editing the excerpt excludes private prompt text from the request. Missing results prompt for input rather than becoming claims. Neither format publishes.
- **Needs:** sessions 22 and 25.

### Session 27: One creator action on Today

- **Read:** `templates/pages/today.html`, `routes/pages.py`, sessions 25–26's note and draft paths.
- **Do:** resume the most recently edited unfinished experiment at its next step. Link back to the existing editor. After manual posting, let the user attach the public URL, platform and date. Skip hides the card for the day without changing the experiment.
- **Done when:** fixtures cover an untested idea, a recorded result, a copied draft and a confirmed post. Copy alone leaves publication pending; no eligible note means no card.
- **Needs:** session 26.

### Session 28: Review publishing outcomes

- **Read:** session 27's publication record and `templates/pages/career.html`.
- **Do:** attach dated, manually entered observations to a published link: views, useful replies, sponsorship inquiry or paid collaboration. On Career, show the source experiment, topic, format and observation date so the user can decide what to try again. No account connection or scraping.
- **Done when:** a fixture with zero views differs from one with unrecorded views; an inquiry does not count as payment. A later observation updates the same post rather than counting a second publication.
- **Needs:** session 27.

## Stage G: wiring fixes (audit 2026-11-29)

Approved. Static code audit across Mission Control, Run, jobs, money, skills, Base CV, Calendar and the agent run script. Each session fixes one break between a writer and its readers. Order: 29–31 restore broken controls, 32–36 correct daily counts and stale screens, then the rest.

### Session 29: Mission Control Pause and Stop work through the dashboard

- **Read:** `app.py` (`browser_safety`), `routes/pages.py` (`mission_control_post`, `proxy_mission_control`), `agentic-os/apps/api/www/index.html` (`api()`, `post()`, the session action handler), `tests/test_hub_proxy.py`.
- **Problem:** the embedded page posts without `X-Requested-With`, so the dashboard answers 403 to Pause mission and Stop all runs. The test adds the header itself and misses this.
- **Do:** when rewriting the proxied HTML, make its own `fetch` calls send `X-Requested-With: XMLHttpRequest`. Keep the CSRF middleware and the two-path write allowlist unchanged.
- **Done when:** a test serves the real `www/index.html` through the proxy and shows its POST to an allowlisted path carries the header; a POST without it still gets 403.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `proxy_mission_control` (`routes/pages.py`) injects `CSRF_FETCH_SHIM` right after the proxied page's `<head>`: it wraps `window.fetch` so same-origin requests carry `X-Requested-With: XMLHttpRequest`; cross-origin ones are untouched. CSRF middleware and the two-path allowlist are unchanged.
- `tests/test_hub_proxy_csrf.py` serves the real `agentic-os/apps/api/www/index.html` through the proxy, runs the shim plus the page's own `api()` in Node: the Stop POST carries the header, a cross-origin fetch does not, and a headerless POST still gets 403. Suite 814 passed. Live `/mission-control/` 200 with the shim; no real Stop/Pause clicked.
- Stop now works end to end. **Pause still fails:** its URL is a backtick template (`` `/api/hub/missions/${id}/${action}` ``) that the proxy does not rewrite, so it reaches the dashboard's own `/api` — that is session 30's rewrite.

### Session 30: Mission Control reads keep their query and status

- **Read:** `routes/pages.py` (`proxy_mission_control`), `agentic-os/apps/api/www/index.html` (calls using `?` and backtick URLs), `tests/test_hub_proxy.py`.
- **Problem:** the GET proxy drops `?…`, so the active-run count, event cursor and evidence/outcome file links fail. Backtick URLs (`` `/api/runs/${id}` `` and others) are not rewritten and reach the dashboard's own `/api`. Upstream 4xx errors become the offline card (502), and every API read reports 200.
- **Do:** forward the query string, rewrite every root-absolute `/api/` URL form (or inject one fetch prefix shim), and pass upstream status and body through for API paths. Only connection failures show the offline card. Writes outside the allowlist still answer 405 with a clear message.
- **Done when:** `GET /mission-control/api/runs?active=true&limit=5` reaches upstream with the same query; no `/api/` reference in the served page lacks the prefix; an upstream 404 JSON error arrives as 404 with its body.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `proxy_mission_control(path, query)` (`routes/pages.py`) forwards `request.url.query`; rewrites `"/api/`, `'/api/` and `` `/api/ `` to `/mission-control/api/` in HTML; relays upstream status and body (an `HTTPError` passes through as-is); only `URLError`/`OSError` shows the 502 offline card. Non-HTML responses are no longer text-rewritten. Writes outside the allowlist still answer 405.
- With session 29's fetch shim, Pause's template-literal URL now goes through the proxy, so Pause and Stop both reach the hub (not clicked live).
- 3 new tests in `tests/test_hub_proxy_csrf.py`; suite 817 passed. Live: served page has 0 unprefixed `/api/`, `api/runs?active=true&limit=5` → 200 list, `api/runs/does-not-exist` → 404 `{"error":"Run not found"}`.

### Session 31: Runner cards default to a valid model

- **Read:** `core/config.py` (`SKILL_RUNNERS`, six entries with `"model": "sonnet"`), `routes/runs.py` (`ALLOWED_MODELS`), `tests/test_ai_usage.py`.
- **Problem:** `"sonnet"` is not an allowed model id, so those cards start blocked or answer "Unknown model". Session 2's handoff and the two failing `test_ai_usage` tests have the same cause.
- **Do:** replace the alias with `claude-sonnet-5-5`, or resolve aliases in one place. Do not add a second model list.
- **Done when:** a test asserts every runner's default model is in its provider's allowed list; the two `test_ai_usage` failures pass.
- **Needs:** nothing.
- **Handoff (2026-11-29):** Six `"model": "sonnet"` cards in `core/config.py` now say `claude-sonnet-5-5`; `routes/runs.py` gains `DEFAULT_CLAUDE_MODEL` (beside `ALLOWED_MODELS`, no second list) used by the three `cfg.get("model", …)` fallbacks and `_auto_pick` (its session-15 workaround is gone). `run.js` (`?v=model-default-1`) falls back to `claude-sonnet-5-5` too.
- New `test_every_runner_default_model_is_allowed` (`tests/test_run_engine.py`); `test_ai_usage.py` posts `claude:claude-sonnet-5-5`; design-contract assertion updated to the new JS literal.
- Full suite green: 813 passed, 0 failed (first time since session 1). Live catalog: every Claude card's model is `claude-sonnet-5-5` except `money-path` (already valid).

### Session 32: Every route to "applied" counts the application

- **Read:** `routes/interviews.py` (`interview_applied`, field route), `core/interview_editor.py` (`set_field`), `core/now.py` (`application_log`, `_follow_up_items`), `static/interviews.js` (status menu).
- **Problem:** choosing Applied from the status menu writes only `status:`. Today counts only timeline `applied` entries, so that application is missing from the daily and weekly goals and gets no follow-up. Nothing writes `application_date`, so the prep sheet's Applied line stays blank.
- **Do:** move a row from `new_lead` to `applied` through one shared writer: status, timeline entry, `application_date` and default follow-up. Do not add a second timeline entry if one exists.
- **Done when:** a fixture lead set to Applied from the menu counts today, gets a follow-up after 7 days and shows its date on the sheet; repeating the change writes nothing new.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `ie.mark_applied()` (`core/interview_editor.py`) is the one writer: refuses non-`new_lead`, adds an `applied` timeline entry and `application_date` only when absent, sets status, makes "Follow up if no reply" (+7 days) the first next step. `/api/interviews/applied` (status `waiting`) and `/api/interviews/field` when a new lead goes to `applied` (status menu, `expected_status` still honoured) both call it; other field edits are unchanged. `set_field`'s line write is now `_write_scalar`.
- New `test_status_menu_applied_uses_the_same_writer` (`tests/test_now.py`): counted today by `now.application_log`, follow-up dated +7, `application_date` on the sheet row, and a repeat leaves the file byte-identical. Suite 818 passed; `/` 200.
- Not backfilled: 29 existing non-lead rows (all rejected/withdrawn) have no `applied` timeline entry, so past days stay under-counted in Today and the outreach streak.

### Session 33: Keep gig rows out of the IT daily flow

- **Read:** `core/interview_view.py` (gig split), `routes/pages.py` (`build_context`), `core/now.py`, `core/prep_kit.py` (`practice_card`).
- **Problem:** Interviews separates `track: gig`, but Today's lead queue, application count, follow-ups and the practice card use every row.
- **Do:** pass only IT rows to `now_engine.build_now` and `practice_card`, using the same track test as `interview_view`.
- **Done when:** with one gig lead and no IT leads, Today offers no Apply item; a gig application does not raise the IT count.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `core/interview_view.py` gains `track(entry)` (the existing gig test, now shared) and `it_only(jobs_data)`. `build_context` (`routes/pages.py`) passes `it_only(jobs_data)` and IT-track rows to `now_engine.build_now` and `prep_kit.practice_card`, and also to `outreach.build_outreach_view` (session 13's streak, Findings item 15). Interviews still lists gigs in their own group.
- `tests/test_gig_split_today.py` (2): a tracker with only a gig lead and a gig applied today gives no Apply item, IT count 0, outreach 0, no practice card. Suite 820 passed; `/` 200.
- `command_centre` already read the IT-only `interview_counts`, so it needed no change.

### Session 34: Today and Career refresh after edits in other tabs

- **Read:** `static/now.js`, `static/interviews.js` (event dispatches), `static/money.js`, `static/work-search.js`, `templates/pages/today.html`, `templates/pages/career.html`, `core/today.py` (`money_row`).
- **Problem:** Today and Career are rendered once. A lead marked applied in Interviews still shows on Today, and acting on it fails with 400 or 409. A new debt leaves Today's money row unchanged, and a new application is missing from Career's activity list.
- **Do:** writers dispatch one document event, `tracker:changed`, with the area changed. Today and Career refetch only their affected fragments on that event or on returning to the browser tab. No polling.
- **Done when:** a browser check marks a lead applied in Interviews, returns to Today and sees it gone with the count updated; adding a debt updates Today's money row; a new application appears in Career's list, all without a reload.
- **Needs:** session 32.
- **Handoff (2026-11-29):** `static/refresh.js` (loaded after app.js, `?v=tracker-changed-1`) listens for `tracker:changed` {area} and swaps `.now-card`/`.neon-overview` on Today and `.hud-readout`/`.outreach`/`#workSearchApplication` options on Career from a new `GET /tab/{today,career}` fragment (full `build_context`, no-store). Active page refetches at once, hidden pages on next show, visible page on `visibilitychange`; no polling.
- Writers dispatch: `interviews.js` post helper (area applications), `money.js` post helper (money), `work-search.js` save (work-search).
- Browser check (WebKit): synthetic `tracker:changed` on active Today fetched `/tab/today` once; a hidden Career stayed quiet until shown, then fetched; returning to Today refetched. `/tab/*` fragment test added; suite green at integration.

### Session 35: Money edits refuse stale figures

- **Read:** `core/money.py` (`save_item`, `update_item`, `write_verified`), `routes/money.py`, `static/money.js`, `tests/test_money.py`.
- **Problem:** the panel loads once. Saves carry no expected values, so a stale tab overwrites newer amounts in `tracker.yml`, and Verify can stamp today's date on figures the user never saw.
- **Do:** send the row as displayed; refuse with 409 and the current values when the file line differs. Refetch the panel when the Money tab is shown again.
- **Done when:** a fixture changed between load and save returns 409 and leaves the file byte-identical; Verify on a changed row is refused; a matching save still works.
- **Needs:** nothing.
- **Handoff (2026-11-29):** Every Money row carries `rev` (sha1[:12] of its tracker line, `core/money.py` `line_rev`); `save_item`/`write_verified`/`remove_item` take it and raise `MoneyStaleError(current row)` on mismatch → routes answer 409 with `{"error", "stale": true, "current": {...}}`; the file stays byte-identical. `money.js` sends `rev` from `data-rev`, shows the fresh panel on 409, and refetches the panel every time the Money tab is shown again.
- `rev` is optional at the API so older callers and existing tests keep working; the browser always sends it.
- Tests: stale save/verify/delete all 409 with current figures and unchanged bytes; matching rev saves. Suite green at integration.

### Session 36: One bad work-search row does not hide the report

- **Read:** `core/work_search.py` (`report`, `csv_text`), `routes/interviews.py` (work-search routes), `static/work-search.js`.
- **Problem:** one unreadable date anywhere makes every week and the CSV fail. After a failed first load, a save uses the activity date as the week start.
- **Do:** skip invalid rows with a visible warning naming the row; always derive the week's Monday on the server.
- **Done when:** a fixture with one `date: nope` row returns other weeks plus a warning; a save after a failed load shows Monday–Sunday around that date.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `ws.report()` skips rows with a bad date or non-dict shape and names each in a new `warnings` list (employer or entry number plus the bad value); the CSV and copy text still work. `GET /api/career/work-search` takes `around=` and derives Monday–Sunday server-side when no `start` is given; `work-search.js` asks for `around` after a save made without a known week start.
- `records()` stays strict for saves, so a corrupt section still refuses writes.
- Test: `date: nope` row plus a stray string → other weeks, CSV 200, two warnings; `around=2026-11-19` → 2026-11-16..22. Suite green at integration.

### Session 37: Offer to log an application as work-search activity

- **Read:** `core/now.py` (`application_log`), `core/work_search.py`, `templates/pages/career.html`, `static/work-search.js`.
- **Problem:** applications and claim-week activities are separate records. Session 1 chose not to infer activities, but nothing reminds the user that applications were never logged.
- **Do:** show "N applied, M logged this week" and offer a prefilled activity form for each unlogged application. The user still presses Save.
- **Done when:** a fixture week with two applications and one logged activity shows one prefilled offer; nothing writes until Save.
- **Needs:** session 32.
- **Handoff (2026-11-29):** `ws.report()` adds `applied_count`, `logged_count` and `offers` (applications with an `applied` timeline date in the week whose employer has no activity row), from `now.application_log`; nothing is inferred into activities. The Career week list shows "N applied, M logged this week" and one "Log this application" button per offer; `work-search.js` `prefill()` fills date/type/description/employer/position into a new activity and the user still presses Save.
- Matching is employer-only, so two applications at one employer count as logged once; noted in Findings.
- Test: two applications + one activity → counts (2, 1), one offer, tracker untouched. Suite green at integration.

### Session 38: Skill Gaps reads the right fields and postings

- **Read:** `core/skill_gaps.py` (evidence fields near line 293, demand near 332–406), `core/interview_editor.py` (`TEXT_BLOCKS`).
- **Problem:** it reads `interview_feedback`, which nothing writes; it treats `interview_questions` (questions the user asks) as interviewer questions; it ignores `interview_preparation`. Rejected, withdrawn, archived and gig postings still add demand.
- **Do:** read only fields that have writers, with their documented meaning. Count demand from open IT applications plus unattached link readings, labelled separately.
- **Done when:** a rejected or gig posting adds nothing to `ranking[*].required`; questions to ask never appear as practice material.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `_interview_prompts` reads `interview_notes` + `interview_preparation` + timeline notes only; `interview_feedback` (no writer) and `interview_questions` (questions the user asks) are gone from Skill Gaps. Demand skips postings whose tracker row is closed (`CLOSED_STATUSES`) or `track: gig` (`interview_view.track`), keeps unattached link readings, and labels each source row "open application" vs "link reading, not in tracker"; `coverage` gains `open_applications`, `link_readings`, `excluded`, ranking rows gain the same two counts.
- Three existing tests updated (rejected posting no longer adds demand; questions-to-ask moved to notes with "asked" wording; closed posting link no longer a source); one new gig/closed test.
- Suite green at integration; `_skill_gaps.html` shows the new source labels.

### Session 39: Close a learned skill

- **Read:** `core/skill_inventory.py` (`skills_to_develop` writers), `core/skill_gaps.py` (`_label`), `templates/_skill_gaps.html`, `static/skill-gaps.js`.
- **Problem:** skills only enter `skills_to_develop`. A skill already on the base CV keeps the "Learn or improve" label until YAML is edited by hand.
- **Do:** label a planned skill as "On your CV" when the base CV has it, and add a guarded Remove from plan action.
- **Done when:** a fixture skill on the base CV shows "On your CV"; Remove deletes only that entry and refuses a stale file.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `_label` returns "On your CV" for a planned skill the base CV already shows (added to `LEARNING`, `status()` still "learning"); the ranking row gains a "Remove from plan" button (`data-remove-plan` + `data-rev`) when `status == learning and on_cv`. `skill_inventory.remove_learning(skill, rev)` deletes exactly one `skills_to_develop` entry under `_FILE_WRITE_LOCK` + `_atomic_write`, refuses a stale `rev` (409) and re-validates the YAML; `POST /api/skills/learning/remove` is CSRF-gated; `skill-gaps.js` confirms, posts, refetches.
- `skill_inventory.file_rev()` hashes the inventory; the fragment passes `inventory_rev`.
- Tests: label "On your CV"; remove deletes one entry, second call with old rev refused, file otherwise unchanged. Suite green at integration.

### Session 40: Practice card cannot get stuck

- **Read:** `core/prep_kit.py` (`_validate`, `unanswered`, `practice_card`), `core/interview_editor.py` (`MAX_TEXT`), `routes/interviews.py` (`interview_text`), `static/now.js` (practice card).
- **Problem:** answers append to notes capped at 4,000 characters, so saves eventually fail and the same question returns. Questions with line breaks never match their saved answer. A new tailoring run replaces the questions, and nothing marks a kit built from an older posting or CV.
- **Do:** reject line breaks in questions; at the cap, say so and stop offering that kit. Record the source hashes and show "Out of date" like CV documents.
- **Done when:** a fixture at the cap gets a clear message and no repeat; `unanswered(["a\nb"], …)` is never produced; a kit from an older CV shows "Out of date".
- **Needs:** nothing.
- **Handoff (2026-11-29):** `prep_kit._validate` rejects questions with line breaks; `publish` records `sources` (sha256 of the reading and tailored CV) and `load` returns `state` current/outdated/unverified like CV documents. `practice_card` drops questions whose answer cannot fit the row's `interview_notes` cap (`_room`, `MIN_ANSWER` 40); when nothing fits it returns `{"capped": True, "message": …}` and the card shows only that message (no form), so a full kit never repeats an unsavable question.
- `now.js` sizes each answer's `maxlength` to the remaining room and stops with the same message mid-queue; the card header shows "Out of date"/"Unverified" badges.
- Tests: line-break publish refused; older-CV kit loads outdated; capped notes give the message and no form in `/`. Suite green at integration.

### Session 41: One job id per application

- **Read:** `core/agents.py` (`job_id`, `JOB_ID_MAX`), `core/interview_editor.py` (add-application duplicate check), `core/prep_kit.py`, `core/skill_gaps.py`, `routes/interviews.py` (`_adopt_reading`).
- **Problem:** the id is a slug cut at 80 characters. Punctuation is dropped, so `C++ Developer` and `C# Developer` at one company already share an id, as do long titles that differ after character 80. Two rows would then share one posting reading, tailored CV, ATS check and prep kit. The duplicate check compares raw text, not ids. The tracker has 168 rows, 5 at the 80-character cap, and no collisions today.
- **Do:** when adding a row whose derived id already belongs to another row, store an explicit unique `job_id` on the new row; readers use a stored id before deriving one. Existing ids and files stay unchanged.
- **Done when:** the C++/C# fixture gets two ids and separate output paths; every existing tracker row keeps its current id.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `agents.row_job_id(entry)` returns a row's stored `job_id` when present (validated slug, ≤80 chars) else the derived one; readers (`interview_view` rows, `attach_agents`, `prep_kit.practice_card`, `skill_gaps`, `_pitch`, `_adopt_reading`) use it. `add_application` stores an explicit `job_id` (`<slug>-2`, `-3`, …) when another row already owns the derived id; existing rows and files are untouched.
- Tests: C++/C#-style collision gets two ids and separate `cv_documents` paths; every row in the real tracker still derives its current id.
- Suite green at integration.

### Session 42: Resolve calendar items needing review

- **Read:** `core/google_calendar.py` (`_backlog`, `_run_locked`), `routes/calendar.py`, `static/calendar.js`.
- **Problem:** when a published item's source changes (for example, a rescheduled interview step), its record becomes `needs_review` and is skipped forever. The dashboard has no action to settle it, and the old Google item stays.
- **Do:** list `needs_review` items with the old and new schedule. Offer Keep Google as is, or Publish the new schedule as a new item. Never delete Google items.
- **Done when:** a fixture with a changed binding shows both schedules; each choice updates only that record; nothing is published without a click.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `CalendarService.snapshot()` adds `needs_review` (key, title, source, kind, old vs new schedule, published, url) and `resolve_review(key, "keep"|"publish")` settles one record under the source lock: keep rebinds the record to the source and leaves the Google item; publish moves the old record to `state["superseded"]` (never deletes Google) so the next sync pass creates a new item. `POST /api/calendar/review` is CSRF-gated; `_calendar.html` gains a Needs review list with both buttons (`calendar.js`).
- Keep is refused for never-published records; unknown key/choice and vanished items answer 400; nothing publishes without the click.
- Test: changed binding lists both schedules; keep publishes nothing and touches one record; publish adds one new item next pass and preserves the old in `superseded`. Suite green at integration.

### Session 43: Skill Gaps refreshes after a Base CV save

- **Read:** `static/skill-gaps.js` (event listeners), `static/base-cv.js` (`base-cv:changed`), `routes/pages.py` (`skill_gaps_fragment`).
- **Problem:** Skill Gaps refreshes only after runner events. A skill added in the Base CV tab still shows as missing until reload.
- **Do:** refetch the Skill Gaps fragment on `base-cv:changed`, keeping the selected role.
- **Done when:** a browser check adds a skill in Base CV and Skill Gaps marks it present without a reload.
- **Needs:** nothing.
- **Handoff (2026-11-29):** `skill-gaps.js` (`?v=close-plan-1`) refetches `/skills/gaps` on `base-cv:changed` and when the Skills tab is next shown (MutationObserver on the page class), keeping `requested` role; Base CV saves (`base-cv.js`) already dispatch the event.
- Browser check (WebKit): dispatching `base-cv:changed` on the Skills tab fetched `/skills/gaps` once and the selected role survived the swap.
- Suite green at integration.

### Session 44: Agent run script matches the tracker and survives restarts

- **Read:** `scripts/agent_run.py`, `routes/runs.py` (job-reader input handling, `_RUNS`, `runs.log`), `core/agents.py` (`job_id`).
- **Problem:** `agent_run.py job-reader JOB_ID URL` accepts any id; the docstring example `acme-support-1` is not what readers derive, so the reading is never found. `--wait` stops with "no longer tracked" if the dashboard restarts, even though the run's final status is in `runs.log`.
- **Do:** take company and role (or an existing tracker id) and derive the id with `job_id`; reject unknown ids. When a run is not in memory, look up its final status in `runs.log` before failing.
- **Done when:** an underived id is refused before any run starts; a fake restart with a finished entry in `runs.log` returns its real exit status.
- **Needs:** session 41.
- **Handoff (2026-11-29):** `scripts/agent_run.py` job-reader takes COMPANY ROLE URL (or `--id JOB_ID URL`) and resolves the id through `agents.row_job_id`/`job_id` against the tracker, refusing unknown ids before any dashboard call; `cv-adapter tailor` validates its id the same way (link- ids with an existing reading still allowed). `--wait` falls back to the last finished event in `runs.log` when a dashboard restart dropped the run from memory.
- Tests: derived id posted for company/role; unknown and underived ids refused with no POST; `--wait` returns the logged exit status with an empty in-memory run list.
- Suite green at integration.

### Session 72: Approvals card refreshes with Today

- **Read:** session 18 and 34 handoffs, `static/refresh.js` (the `today` parts list), `templates/pages/today.html` (`[data-approvals]`), the Email updates Apply/Dismiss handlers in `static/interviews.js`.
- **Do:** add `[data-approvals]` to Today's refetched parts and dispatch `tracker:changed` after Apply or Dismiss of an email proposal.
- **Done when:** a browser check dismisses a fixture proposal in Interviews, returns to Today and sees the count drop without a reload.
- **Needs:** nothing.
- **Handoff (2026-12-01):** `static/refresh.js` (`?v=approvals-refresh-1`) adds `[data-approvals]` to Today's swapped parts and area `email-updates`; `batch-runs.js` (`?v=tracker-changed-1`) `review()` dispatches `tracker:changed` after Apply (area `applications`) or Dismiss (area `email-updates`). The Apply/Dismiss handlers live in `batch-runs.js`, not `interviews.js` as the Read line says.
- Browser check: a fixture proposal in `email-updates.json` (removed after) dismissed in Interviews; returning to Today showed count 0 and "Nothing waiting for approval." with no reload (page marker kept).
- Suite green at integration: 915 passed, 1 skipped.

## Stage H: Plan a day along the 2 train

**Goal:** pick a work stop, find something to do or see nearby, and know whether both fit before closing. Plan only; no session has started. Keep the existing 49 daytime 2 stops, three discovery categories and browser-local visit history. Other lines stay deferred.

### Session 45: Sort stations in riding order

- **Read:** `static/nyc-stations.json`, `static/nyc-explorer.js` (`filterStations`), `templates/pages/nyc-explorer.html`, `tests/test_nyc_explorer.py`, and the [MTA weekday 2 line map](https://www.mta.info/maps/subway-line-maps/2-line).
- **Do:** offer **A–Z**, **Toward Flatbush Av–Brooklyn College**, and **Toward Wakefield–241 St**. Use the MTA page’s stop sequence to assign one route position to each existing station ID. Do not sort by latitude, station ID or street number. Sorting changes the station list, not the selected station, its places, or visit notes. Apply borough and name filters without renumbering the route.
- **Done when:** both directions contain the same 49 distinct IDs in exactly reverse order. Toward Flatbush, Wall St precedes Clark St, and Bergen St → Grand Army Plaza → Eastern Pkwy–Brooklyn Museum remain adjacent. Filtering to Brooklyn preserves that order; switching to A–Z leaves the same station selected. Label this weekday daytime order, not current service.
- **Needs:** existing station directory only. Start here.

**Handoff (2026-11-29):** each station in `static/nyc-stations.json` now has `route` 1–49 (Wakefield → Flatbush), copied from the MTA weekday 2 line map; `filterStations()` sorts A–Z or by `route` either way after borough/name filters, keeps the selected station and only reselects when the selection changes.
New **Order** select in `nyc-explorer.html` with a "weekday daytime, not current service" label; asset versions bumped to `line2-2`.
Check: `pytest tests/test_nyc_explorer.py` 2 passed (49 IDs, exact reverse, Wall→Clark, Bergen/GAP/Eastern Pkwy adjacent in Brooklyn); `/` 200 with the control; not clicked through in a browser.

### Session 46: See stations and nearby places on one map

- **Read:** `static/nyc-explorer.js` (`showMap`, `renderPlaces`, `liveSearch`, `placeRow`), `static/nyc-explorer.css`, `templates/pages/nyc-explorer.html`.
- **Do:** replace the single-station map disclosure with **List / Map** views sharing the same station, category and results. Start at the selected station and its nearby places; **Show entire 2 line** fits the route, and picking a stop returns to its neighborhood. Distinguish station markers from venue pins by shape and label, not color alone. Give curated venues stable IDs and sourced coordinates; keep OSM type/ID and coordinates for live results. An address-only venue stays in the list with directions, never a pin at the station.
- **Done when:** tapping Central Library from the Grand Army Plaza list selects its pin; selecting the pin opens the same place and walking directions. Changing station clears old pins. At 390px and 1280px, map gestures do not switch dashboard tabs. The keyboard-accessible list and directions still work if tiles fail. Load tiles only when Map opens; preserve attribution and the explicit live-search action.
- **Phone handoff:** keep the in-dashboard map optional. Offer **Open in Google Maps** directly from the station picker, place list and pin details. Use [Google’s universal HTTPS Maps URLs](https://developers.google.com/maps/documentation/urls/guide): `/maps/search/?api=1&query=…` with the station coordinates or venue name and full address; use coordinates for a live result without an address. Encode parameters with `URLSearchParams`. No SDK, key, install prompt or dashboard location permission. The phone chooses app or browser. Check a station and a named venue on a real phone; do not count viewport emulation as an app-launch test.
- **Needs:** session 45 for the route overview. No GPS, paid map key or implied live train positions.

**Handoff (2026-11-29):** `nyc-explorer.js` now has List/Map views over one `places` array; Map draws OSM tiles by hand (no library, nothing loads until Map opens), squares = stations with the 2 route line, numbered circles = places; picks have stable `id` and OSM-sourced coords (Prospect Park entrance stays address-only).
Station, place row and pin detail each offer **Open in Google Maps** (`/maps/search/?api=1`); `app.js` skips tab swipes inside `[data-gesture-owner]`; asset versions bumped.
Checked in headless WebKit at 1280/390: Central Library row selects pin 1, pin shows directions, Times Sq square swaps pins, wheel on map keeps the tab, no overflow; 856 passed. Not checked: real-phone touch and app launch.

### Session 47: Show when a place closes

- **Read:** `static/nyc-explorer.js` (`picks`, `liveSearch`, `placeRow`), `templates/pages/nyc-explorer.html`, and the venue pages already linked from guide picks.
- **Do:** start with published branch schedules for the curated libraries. Record weekday intervals, dated exceptions, source URL and checked date. For a selected date and time (default: now in `America/New_York`), distinguish **Closes at 6 PM**, **Closed**, **Open 24 hours**, and **Hours unknown**. Prefer an official dated exception over regular hours. For OSM `opening_hours`, show source text rather than inferring a closing time from unsupported expressions. A missing or stale schedule links to the venue instead of claiming it is open. Define stale for this release as an official schedule last checked more than 90 days ago.
- **Done when:** offline fixtures cover an ordinary weekday, a holiday closure, a midday break, closing after midnight, 24-hour service, and missing/stale hours. A phone set to another time zone still displays the correct New York day and closing time. Distinguish last admission from closing when the venue publishes both.
- **Needs:** existing place cards; independent of the map. No scraping at dashboard load.

**Handoff (2026-11-29):** `static/nyc-hours.js` (`nyNow`, `status`) turns `static/nyc-hours.json` (official BPL/NYPL weekly hours, dated holiday exceptions, temporary closure, source + checked date; picks link by `hours` id) into Closes at / Closed · opens at / Open 24 hours / Hours unknown, in New York wall time.
A "Planned for (New York time)" input with Now drives every place row and pin; OSM `opening_hours` shows as source text only; non-library picks, live results without hours and schedules older than 90 days say Hours unknown and link the venue.
Check: `tests/test_nyc_hours.py` runs node in Asia/Tokyo over weekday, holiday, midday break, after-midnight, 24 h, missing/stale, last-entry and closure fixtures plus the real data; full suite 859 passed; browser-checked Christmas Eve/Day, Dec 4 late opening, Van Nest closure at 390 px.

### Session 48: Build one day’s itinerary

- **Read:** sessions 45–47, `static/nyc-explorer.js` (`directions`, `showVisit`), `templates/pages/nyc-explorer.html`, `static/nyc-explorer.css`.
- **Do:** add **Add to day** on guide and live results. Keep one dated, browser-local draft with ordered venues, their station IDs, planned arrival times and visit lengths. Offer move up/down, remove and explicit **Arrange by train direction**; ordinary station browsing must never reorder a draft. Show directions for each leg, not always from the currently selected station. Show arrival and planned departure beside the venue’s hours. Use user-entered travel allowances when needed; never convert straight-line distance into a promised walk or train time.
- **Done when:** plan a 60-minute library session at 5:30 PM against a fixture 6 PM closing: warn that the visit runs 30 minutes past closing. An unknown schedule says **Check hours**, not “fits.” Add a second venue, reverse the stops, reload, and recover the same draft without marking either station visited. Duplicate adds, an empty day and unavailable browser storage each have a clear outcome.
- **Phone handoff:** reuse the existing Google Maps walking-directions link for station-to-venue travel. Give each itinerary leg its own `/maps/dir/?api=1&origin=…&destination=…` link: `travelmode=walking` for walks, `transit` for train legs. Google may recommend other transit routes; do not label its result a guaranteed 2 ride. **From here** omits `origin` so Maps, not the dashboard, handles location. Use plain links activated by a tap; do not send notes or the full draft. Check that returning to the dashboard restores the itinerary. Keep per-leg links even on long days instead of relying on mobile waypoint support.
- **Needs:** sessions 45–47. Keep the draft usable when live search is unavailable; no accounts, calendar writes or route optimizer.

**Handoff (2026-11-29):** new `static/nyc-day.js` (add/move/remove/arrange/timeline/legs) and `nycHours.visit()` back a full-width **Your day** card; **Add to day** on guide and live rows stores one dated draft under `localStorage['nyc-explorer.day']`, separate from visit keys.
Arrival is typed or previous departure + the user's travel allowance; each stop shows Fits / Visit runs N minutes past closing / Check hours, plus one Maps link per leg (walking from its station or within a station, transit between stations, **From here** without origin).
Check: `tests/test_nyc_day.py` (5:30 PM + 60 min vs 6 PM → 30 minutes past closing, duplicates, reverse, arrange, leg URLs); full suite 864 passed; browser add/duplicate/reverse/reload kept the draft with no visit keys. Not checked: storage-blocked browser, real phone.

### Session 49: Decide whether a place suits a work session (optional)

- **Read:** `static/nyc-explorer.js` (`picks`, `placeRow`, visit storage), session 48’s place identity, and [Atly’s work-friendly example](https://www.atly.com/). Borrow one idea: show *why* a place suits the task. Do not copy scores, reviews, personalization or social features.
- **Do:** on **Sit & work** cards, distinguish venue-published facts from dated private observations about seating, laptop policy, Wi-Fi, outlets and quiet. Let the user filter for a confirmed need, such as outlets. “Not reported” is different from “No”; a past observation is not current seat availability.
- **Done when:** an outlet filter includes a fixture with sourced outlets, excludes an unknown, and can be cleared. A private note for a venue reached from two stops appears under both without leaving the browser.
- **Needs:** stable venue IDs from session 46. Park until the core itinerary works.

**Handoff (2026-11-29):** new `static/nyc-work.js` (`rows`, `meets`, `describe`); `workFacts` in `nyc-explorer.js` holds sourced venue facts (BPL Wi-Fi policy: Wi-Fi, laptops, outlets for Central; NYPL: Wi-Fi, SNFL rooftop seating), anything else reads "Not reported".
Each Sit & work row lists Seating / Laptops / Wi-Fi / Outlets / Quiet with venue vs "your note, <date>", plus a private observation form stored as `localStorage['nyc-explorer.work.<venue key>']`; **Must have (confirmed)** hides rows without an explicit yes and has Clear filter.
Check: `tests/test_nyc_work.py` (outlet filter keeps sourced + noted, drops unknown and "no", clears; limited ≠ yes); full suite 865 passed; browser: a quiet note saved at Grand Army Plaza showed at Eastern Pkwy, outlet filter hid SNFL, Clear restored it.

### Session 50: Take the plan underground (optional)

- **Read:** session 48’s draft and `templates/pages/nyc-explorer.html`.
- **Do:** offer **Copy day plan** and a compact print view with station order, direction, venue addresses, planned times and hours caveats. Include no visit notes. This gives the user a usable copy underground without adding offline tiles or promising the dashboard loads without a connection.
- **Done when:** a two-stop fixture copies and prints in the chosen order, including an unknown closing time. If clipboard access fails, show selectable text. Printing the itinerary includes neither the dashboard shell nor private notes.
- **Needs:** session 48. No account, external sharing service or map download.

### Session 78: Source missing hours and entry for existing picks

- **Read:** sessions 47 and 55 handoffs, `static/nyc-hours.json`, `static/nyc-explorer.js` (`picks`, `costFacts`).
- **Do:** record published hours, with source and checked date, for Brooklyn Botanic Garden, Bryant Park, Prospect Park and the Bronx Zoo; Prospect Park's entry cost and an OSM coordinate for its Grand Army Plaza entrance if a page or object states them. Replace the temporarily closed Pelham Parkway–Van Nest pick with an open branch (for example Morris Park Library) only with sourced facts. Anything unstated stays unknown.
- **Done when:** each pick shows a sourced schedule or "Hours unknown"; hours and cost tests pass.
- **Needs:** the user's yes to swap the Van Nest pick.

## Stage I: Seven phone features for the 2 train

These are proposed additions, not shipped features. Google Maps handoff belongs to sessions 46 and 48 above and is not counted here.

### Session 51: Find my nearest 2 stop

- **Read:** `static/nyc-stations.json`, `static/nyc-explorer.js` (`filterStations`, `selectStation`), `templates/pages/nyc-explorer.html`.
- **Do:** on **Find nearest 2 stop**, request location once and rank the three nearest station coordinates on-device. Show straight-line distances and let the user choose. Do not track in the background, store coordinates or send them to the place provider.
- **Done when:** a fixture near Grand Army Plaza ranks it first; denial, timeout or unavailable location leaves manual selection working. Clearly label a distant nearest stop rather than calling it a short walk.
- **Needs:** existing directory; independent of the itinerary.

**Handoff (2026-11-29):** new `static/nyc-near.js` (`meters` haversine, `nearest`, `label`) and a **Find nearest 2 stop** button in the station picker: one `getCurrentPosition` per click (10 s timeout, no watch), three stations listed as buttons with straight-line distances; nothing is stored or sent.
Labels say "about N m straight-line", "N km straight-line, not a short walk" from 1 km, and "far from the 2 line; consider another route first" from 2 km; denial, timeout and no-geolocation say so and leave the Station select untouched.
Check: `tests/test_nyc_near.py` (Grand Army Plaza fixture ranks first, a Queens point is labelled far); full suite 866 passed; browser with stubbed geolocation: pick selected 340, denial/timeout messages, manual select still works, no location keys in storage. Real phone permission prompt not checked.

### Session 52: Pick the right station entrance or exit

- **Read:** session 45’s MTA source, station directory and session 46’s Maps link builder.
- **Do:** show published entrance intersections for the selected stop, including direction restrictions and step-free access where documented. Open the specific entrance in Google Maps. Distinguish station accessibility from an accessible entrance and from current elevator status.
- **Done when:** a fixture with two entrances shows distinct destinations and only the documented entrance gets a step-free label. Missing entrance data offers the station pin, explicitly labeled as such.
- **Needs:** session 46. Start with sourced entrances near guide picks; no guessed exits.

**Handoff (2026-11-29):** `static/nyc-entrances.json` (all 49 stops: MTA Entrances and Exits 2024 rows with type, entry/exit and coordinates; MTA 2 line map intersections; directory ADA 0/1/2 + notes) and `static/nyc-entrances.js` (`compass`, `access`, `describe`) feed an **Entrances and exits** disclosure under the selected station.
Each entrance shows type, entry/exit-only, compass side of the platform center and its own Google Maps link; **Step-free (elevator)** only on Elevator rows; station ADA is a separate line and elevator status is a link to MTA, never claimed; no entrance rows (149 St-Hostos) → "Station pin … (no published entrance data)".
Check: `tests/test_nyc_entrances.py` (two distinct destinations, only the elevator step-free, fallback for empty/missing, file covers every stop); full suite 869 passed; browser on Grand Army Plaza (4 stairs), Times Sq, 149 St-Hostos fallback, Hoyt St "Outbound only".

### Session 53: Check 2 train disruptions before leaving

- **Read:** session 45’s route scope, `templates/pages/nyc-explorer.html`, and the MTA’s official subway alerts source and access terms.
- **Do:** put **Check 2 service** beside trip departure. Link directly to official alerts. If a no-cost feed permits use, show only active advisories affecting route 2 with source time and affected direction or stops when supplied. Do not poll in the background.
- **Done when:** an active 2 advisory appears, an unrelated advisory does not, and stale or failed data says **Status unavailable**, never “Good service.” The official link works independently of feed access.
- **Needs:** existing explorer. No credentials or paid subscription required for the official-link path.

**Handoff (2026-11-29):** **Check 2 service** in the Your day card calls new `GET /api/nyc/alerts` (`routes/nyc.py` → `core/nyc_alerts.py`), which fetches MTA's free, keyless GTFS-RT alerts JSON on tap only (60 s cache), keeps route-2 alerts active now, names stops via the new `gtfs` field in `nyc-stations.json`, and maps direction_id 0/1 to Wakefield/Flatbush.
MTA's terms require serving the feed from a non-MTA server, unmodified, with a may-not-be-real-time notice, so the browser never calls MTA; stale (>10 min) or failed data shows "Status unavailable", and zero alerts says "not a promise of good service". The official alerts link is plain HTML and works without the feed.
Check: `tests/test_nyc_alerts.py` (active 2 alert in, route 4 and future 2 out, stale → unavailable, fetch failure, cache); full suite 872 passed; live :8000 after restart returned the real feed (no active 2 alerts at 5:21 PM), forced fetch failure showed Status unavailable, zero browser requests to mta.info.

### Session 54: Save places for another day

- **Read:** session 46’s venue IDs and session 48’s **Add to day** action.
- **Do:** add a private **Save for later** list separate from the dated itinerary and station visits. Keep venue name, station, destination and source locally. Let the user add a saved place to today without repeating live search.
- **Done when:** saving the same venue from list and map creates one entry. It survives reload and a provider outage. Removing the bookmark does not remove an already-planned visit.
- **Needs:** sessions 46 and 48.

**Handoff (2026-11-29):** **Save for later** on every place row and pin detail toggles one entry per venue key in `localStorage['nyc-explorer.saved']` (name, station, destination, Maps query, source, hours ids, saved date); a **Saved for later** list in the Your day card offers Add to day, Maps, source and Remove.
`addToDay()` now takes the saved place's own station, so planning from the list works while browsing elsewhere and needs no live search; removing a saved place never touches the day draft or visits.
Check: browser on :8000 — saving from list then map gave one entry (pin showed Saved ✓), Add to day from Times Sq kept station 340, list survived reload with fetch disabled, Remove left the day stop; full suite 872 passed. No new unit test: logic is DOM/storage wiring.

### Session 55: Find places without spending money

- **Read:** guide picks and session 49’s evidence conventions; verify access policies on venue pages.
- **Do:** distinguish **Free entry**, **Purchase required**, **Paid admission** and **Cost unknown**. Show restrictions such as free hours or residency requirements alongside the source. Free entry does not imply a free event or permission to occupy a table.
- **Done when:** a no-purchase filter includes a confirmed public reading room and excludes unknowns. A museum free only on Friday evening does not appear as unconditionally free on Saturday.
- **Needs:** sourced venue records; independent of session 49’s UI.

**Handoff (2026-11-29):** new `static/nyc-cost.js` (`at`, `noPurchase`) evaluates `costFacts` in `nyc-explorer.js` (value free/purchase/paid + note, source, checked, optional rules by date range, weekday and time) at the **Planned for** time; every place row shows Free entry / Purchase required / Paid admission / Cost unknown with its restriction and source, plus "Free at other times" when a rule exists.
Records read 2026-11-29: libraries free (BPL/NYPL mission pages; Schwarzman reading room), Bryant Park free entry with paid extras, Bronx Zoo paid with free Wednesdays by reservation, BBG paid with pay-what-you-wish daytime through Jan 3, 2027 (not counted as free); Prospect Park stays Cost unknown (no page states it). **No purchase needed** works in every category and shares **Clear filters** with the work filter.
Check: `tests/test_nyc_cost.py` (reading room in, unknown out, Friday-evening-only museum not free on Saturday, seasonal rule); full suite 873 passed; browser: Schwarzman shown free, Bronx Zoo hidden Saturday and shown Wednesday, Prospect Park hidden as unknown, Clear restores.

### Session 56: Keep a backup if a work spot is full

- **Read:** sessions 47–48, `static/nyc-explorer.js` (`renderPlaces`, `liveSearch`).
- **Do:** let the user attach one alternate venue near the same station to a planned work stop. Show the alternate’s hours and walking directions. **Use backup** swaps the venue only after a tap and rechecks the available work time. Do not claim to know seat availability.
- **Done when:** switching to a backup that closes earlier raises the correct warning, preserves the rest of the day and survives reload. No alternate leaves the original plan unchanged.
- **Needs:** sessions 47 and 48.

**Handoff (2026-11-29):** `nyc-day.js` gains `setBackup`, `clearBackup`, `useBackup` (venue fields only; times, station, order and other stops untouched; the old venue becomes the backup; refused if the backup is already its own stop). Work stops in Your day offer **Backup if … is full** from curated work picks, saved work places and current live results at the stop's own station, then show the backup's hours fit, a walk-from-station Maps link, **Use backup** and **Remove backup**.
Stops and saved places now store `kind`; older stops fall back to their curated pick's kind. Copy says a backup is a plan, not a seat; seat availability is never claimed.
Check: `tests/test_nyc_day.py` (backup closing at 5 PM turns "Fits · closes at 8 PM" into "Visit runs 60 minutes past closing (5 PM)", rest of day intact, swap back, no-backup and duplicate refused); full suite 874 passed; browser: attach saved cafe to Central Library, Use backup, reload kept the swap with Central as backup.

### Session 57: Follow the day one stop at a time

- **Read:** session 48’s draft and Maps links, `templates/pages/nyc-explorer.html`, `static/nyc-explorer.css`.
- **Do:** add a one-handed **Next stop** view: current destination, station, planned arrival, closing time and one prominent directions link. **Done**, **Skip** and **Undo** advance or restore the itinerary position without changing station visit history. Save position locally before switching apps.
- **Done when:** after returning from Maps or reloading, the phone resumes at the same leg. Skipping the last stop shows a finished day; Undo restores it. At 390px, all actions are labeled, keyboard reachable and at least 44px high and wide.
- **Needs:** session 48; does not depend on backups, GPS or notifications.

**Handoff (2026-11-29):** a full-width **Next stop** card now leads the NYC Explorer page whenever the day has stops: stop N of M, venue, station, planned arrival/leave, the hours fit (or current status if untimed), one prominent directions button for the leg plus "Directions from where you are". **Done**, **Skip** and **Undo** call new `nycDay.current/mark/undo/tally`, which log progress by stop key in the day draft, so reordering keeps the position and every tap is saved before you switch to Maps.
Skipping or finishing the last stop shows "Day finished · N done, M skipped of T" and moves keyboard focus to Undo; station visit keys are never written.
Check: `tests/test_nyc_day.py` (position survives JSON round-trip and reorder, finish, undo, no-op cases); full suite 875 passed; browser at 390px: card at the top (383px down), all four controls 44px+ high and 90px+ wide and focusable, reload resumed on stop 2, Skip finished, Undo restored, zero visit keys. Real phone return-from-Maps not checked.

### Session 76: Must-have and free filters hide map pins too

- **Read:** sessions 49 and 55 handoffs, `static/nyc-explorer.js` (`applyNeed`, the places loop in `drawMap`).
- **Do:** `drawMap` skips places whose list row `applyNeed` hides, and redraws when a filter changes; pin numbers keep the list's numbers.
- **Done when:** in a browser with the Wi-Fi filter on, a hidden row has no pin; clearing filters restores it.
- **Needs:** nothing.

### Session 77: Use backup keeps the day's progress

- **Read:** sessions 56 and 57 handoffs, `static/nyc-day.js` (`useBackup`, `logOf`, `current`).
- **Do:** when Use backup changes a stop's key, rewrite that stop's `progress.log` entries to the new key.
- **Done when:** a node test marks a stop Done, swaps its backup, and `current()` moves past it.
- **Needs:** nothing.

## Status

| Session | Status | Model | Date | Note |
|---|---|---|---|---|
| 1 | done | claude-opus-5-5 | 2026-11-29 | CSV download; ai_usage tests fail (unrelated) |
| 2 | done | claude-opus-5-5 | 2026-11-29 | money-path card; "sonnet" default invalid (see handoff) |
| 3 | done | gpt-6.2-sol | 2026-11-29 | One-page target; 27 focused tests passed |
| 4 | done | gpt-6.2-astra | 2026-11-29 | Local PDF checks and advisory application-row review; 21 tests passed |
| 5 | done | gpt-6.2-astra | 2026-11-29 | Independent prep generation; malformed output rejected; 68 tests passed |
| 6 | done | gpt-6.2-astra | 2026-11-29 | Interview pitch and Today practice; 83 tests and both viewport captures |
| 7 | done | gpt-6.2-astra | 2026-11-29 | Learning-aware priority filing; 22 offline tests passed |
| 8 | done | gpt-6.2-astra | 2026-11-29 | Security headers and POST guard; 45 tests passed; iframe verified in Chrome |
| 9 | done | claude-opus-5-5 | 2026-11-29 | Cancel-all route + masthead button; 794 passed, 2 pre-existing ai_usage failures |
| 10 | done | claude-opus-5-5 | 2026-11-29 | Connections page + free Test; no-leak tests; 797 passed, 2 pre-existing ai_usage failures |
| 11 | done | claude-opus-5-5 | 2026-11-29 | Runs ledger page + API from runs.log; 799 passed, 2 pre-existing ai_usage failures |
| 12 | done | claude-opus-5-5 | 2026-11-29 | Bill kind/job tags, subscriptions total, overlap flag; 801 passed, 2 pre-existing ai_usage failures |
| 13 | done | claude-opus-5-5 | 2026-11-29 | Outreach streak + 100-day grid on Career; 804 passed, 2 pre-existing ai_usage failures; 390/1280 shots |
| 14 | done | claude-opus-5-5 | 2026-11-29 | ⌘K palette (tabs, runners, files, brain); browser-checked 390/1280; 804 passed, 2 pre-existing ai_usage failures |
| 15 | done | claude-opus-5-5 | 2026-11-29 | Auto model pick by usage + preview reason; 808 passed, 2 pre-existing ai_usage failures |
| 16 | done | claude-opus-5-5 | 2026-11-29 | Remember this on run output, manual save only; 810 passed, 2 pre-existing ai_usage failures |
| 17 | done | claude-opus-5-5 | 2026-11-29 | scripts/check.sh: pytest + regex secret scan + 390/1280 shots; scan clean |
| 18 | done | claude-opus-5-5 | 2026-11-29 | Small Approvals card on Today (Email updates only, by user choice) |
| 19 | done | claude-opus-5-5 | 2026-11-29 | Sent-résumé snapshot per application, private and draft-proof; 844 passed |
| 20 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-11-29 | Weekly review filter for undated open conversations; 851 passed, 1 skipped, live count 6 |
| 21 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-11-29 | Lab/project/work example per skill in Interview mode; 854 passed, 1 skipped, live label check |
| 22 | done | muse-spark | 2026-11-29 | LinkedIn draft card, note-only prompt; 841 passed, 3 pre-existing failures |
| 23 | done | muse-spark | 2026-11-29 | Buyer experiment card, file-backed, no revenue effect; 844 passed |
| 24 | done | muse-spark | 2026-11-29 | Journaled triage moves + guarded `--undo [ID]`; 851 passed |
| 25 | todo | | | Tutorial output to experiment note |
| 26 | todo | | | Experiment to LinkedIn draft or short video script |
| 27 | todo | | | Resume on Today; manually record publication |
| 28 | todo | | | Review observed publishing outcomes |
| 29 | done | claude-opus-5-5 | 2026-11-29 | fetch shim adds CSRF header in proxied page; Stop works, Pause needs session 30's URL rewrite; 814 passed |
| 30 | done | claude-opus-5-5 | 2026-11-29 | Query forwarded, all /api/ forms rewritten, upstream status relayed; 817 passed |
| 31 | done | claude-opus-5-5 | 2026-11-29 | Valid default Claude model everywhere; suite fully green, 813 passed |
| 32 | done | claude-opus-5-5 | 2026-11-29 | mark_applied() shared by one-tap and status menu; 818 passed |
| 33 | done | claude-opus-5-5 | 2026-11-29 | Gig rows filtered from Now, practice card and outreach streak; 820 passed |
| 34 | done | claude-opus-5-5 | 2026-11-29 | tracker:changed refetch for Today/Career via /tab fragments; browser-checked |
| 35 | done | claude-opus-5-5 | 2026-11-29 | Money rev guard: 409 + current values on stale writes |
| 36 | done | claude-opus-5-5 | 2026-11-29 | Bad work-search rows skipped with warnings; server week start |
| 37 | done | claude-opus-5-5 | 2026-11-29 | Applied vs logged counts + prefilled log offers on Career |
| 38 | done | claude-opus-5-5 | 2026-11-29 | Skill Gaps fields fixed; closed/gig postings out of demand |
| 39 | done | claude-opus-5-5 | 2026-11-29 | On your CV label + guarded Remove from plan |
| 40 | done | claude-opus-5-5 | 2026-11-29 | Practice card cap, one-line questions, freshness states |
| 41 | done | claude-opus-5-5 | 2026-11-29 | Stored unique job ids on collision; readers use them |
| 42 | done | claude-opus-5-5 | 2026-11-29 | Calendar needs-review list with keep/publish-as-new |
| 43 | done | claude-opus-5-5 | 2026-11-29 | Skill Gaps refetch on base-cv:changed and tab return |
| 44 | done | claude-opus-5-5 | 2026-11-29 | agent_run derives/validates ids; --wait reads runs.log |
| 45 | done | claude-opus-5-5 | 2026-11-29 | `route` field from MTA weekday map; Order select; 2 nyc tests passed |
| 46 | done | claude-opus-5-5 | 2026-11-29 | Hand-drawn OSM tile map, List/Map views, Google Maps links; 856 passed |
| 47 | done | claude-opus-5-5 | 2026-11-29 | nyc-hours.js + official library schedules; New York time on any device; 859 passed |
| 48 | done | claude-opus-5-5 | 2026-11-29 | Your day card: local draft, closing-time warnings, per-leg Maps links; 864 passed |
| 49 | done | claude-opus-5-5 | 2026-11-29 | Venue facts vs dated private notes on Sit & work; confirmed-need filter; 865 passed |
| 50 | parked | | | Copy or print the itinerary for underground use |
| 51 | done | claude-opus-5-5 | 2026-11-29 | Find nearest 2 stop: one location request, top 3 ranked on-device; 866 passed |
| 52 | done | claude-opus-5-5 | 2026-11-29 | MTA entrances per stop, step-free only for elevators, labelled station-pin fallback; 869 passed |
| 53 | done | claude-opus-5-5 | 2026-11-29 | Check 2 service via server-side MTA alerts feed + official link; 872 passed |
| 54 | done | claude-opus-5-5 | 2026-11-29 | Save for later list (one per venue key), Add to day from it; 872 passed |
| 55 | done | claude-opus-5-5 | 2026-11-29 | Sourced entry cost per pick at the planned time; No purchase needed filter; 873 passed |
| 56 | done | claude-opus-5-5 | 2026-11-29 | One backup per work stop; Use backup swaps venue, rechecks hours; 874 passed |
| 57 | done | claude-opus-5-5 | 2026-11-29 | Next stop card at page top; Done/Skip/Undo saved per tap; 875 passed |
| 58 | done | claude-opus-5-5 | 2026-11-29 | /tiles/osm proxy with disk cache, bbox + zoom limits; browser never calls OSM; 886 passed |
| 59 | done | openai-codex/gpt-6.1-terra | 2026-11-30 | Line manifest and MTA complex IDs; 10 focused tests passed |
| 60 | done | anthropic/claude-opus-5-5 | 2026-11-30 | Visits keyed by MTA complex with one-time legacy migration; 888 passed |
| 61 | done | anthropic/claude-opus-5-5 | 2026-11-30 | Offline line import script; refuses bad order files without writing; 893 passed |
| 62 | done | anthropic/claude-opus-5-5 | 2026-11-30 | Line picker (hidden with one active line); per-line order, wording, map and Arrange; 894 passed |
| 63 | done | anthropic/claude-opus-5-5 | 2026-11-30 | 3 train active: 34 stops (22 shared, 12 new) from docs/nyc-lines/3.txt; line switch checked at 390/1280; 895 passed |
| 64 | done | anthropic/claude-opus-5-5 | 2026-12-01 | 5 train active (user chose it the day after the 3): Dyre Av–Flatbush Av, 36 stops, rush-hour Nereid Av branch skipped; 900 passed |
| 65 | todo | | | Next line (copy of 64), at most one a month |
| 66 | done | claude-opus-5-5 | 2026-12-01 | Stop all runs kills every subprocess run; dialog names runs it cannot stop; 901 passed |
| 67 | done | openai-codex/gpt-6.1-terra | 2026-12-01 | Privacy warning before manual memory save; 72 targeted tests passed |
| 68 | done | openai-codex/gpt-6.1-terra | 2026-12-01 | Connections reuse usage cache; OpenRouter cooldown; 86 targeted tests passed |
| 69 | done | openai-codex/gpt-6.1-terra | 2026-12-01 | Ledger shows effort and Auto reason; output opens Reader; 104 targeted tests passed |
| 70 | done | openai-codex/gpt-6.1-terra | 2026-12-01 | OpenRouter reported cost recorded and shown in ledger; 85 targeted tests passed |
| 71 | done | openai-codex/gpt-6.1-terra | 2026-12-01 | Palette/Reader listings skip .trail and .scratch, include dashboard-app/docs; 915 passed |
| 72 | done | xiaomi-token-plan-sgp/mimo-v2.6-pro | 2026-12-01 | Approvals card follows email Apply/Dismiss via tracker:changed; 915 passed |
| 73 | done | xiaomi-token-plan-sgp/mimo-v2.6-pro | 2026-12-01 | Hover styles gated to fine pointers, 4 mixed rules split; 1440 diff empty, tap shows no stuck hover; 915 passed |
| 74 | done | xiaomi-token-plan-sgp/mimo-v2.6-pro | 2026-12-01 | 38 under-44 hit areas widened (notes/files chips, zoom, is-other markers); scan 0 stretched, 0 under-44; 915 passed |
| 75 | done | xiaomi-token-plan-sgp/mimo-v2.6-pro | 2026-12-01 | Usage-meter wrap de-scoped from Today-only; 320px shell fits all 17 tabs in WebKit and Chrome; 915 passed |
| 76 | todo | | | Must-have and free filters hide map pins too |
| 77 | todo | | | Use backup keeps the day's progress |
| 78 | todo | | | Source missing hours and entry for existing picks |
| 79 | todo | | | Entrances for 3- and 5-only stations, with refresh script |
| 80 | todo | | | Check service follows the selected line |
| 81 | todo | | | Tell apart same-name stations across lines |
| 82 | todo | | | Audit Job Reader publication and policy scope |
| 83 | todo | | | Build the standalone Z3 reasoner |
| 84 | todo | | | Verify the Job Reader policy model |
| 85 | todo | | | Observe Job Reader publish decisions in shadow mode |
| 86 | todo | | | Show reasoning history and simulate decisions |
| 87 | todo | | | Plan around calendar commitments and available time |
| 88 | todo | | | Gate Job Reader publishing after explicit authorization |
| 89 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-12-04 | Baseline traced; renderer still verified without a provider call |
| 90 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-12-04 | Input contract + 11 tests green |
| 91 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-12-04 | Server catalogue + 17 tests green |
| 92 | done | openrouter/baidu/ernie-5.5-flash-preview:free | 2026-12-05 | Immutable production/attempt store + 6 tests green |
| 93 | done | subq/subq-savant-1.4 | 2026-12-05 | Private bounded reference uploads staged + 8 boundary tests (30 motion tests green) |
| 94 | done | subq/subq-savant-1.4 | 2026-12-05 | Scoped motion-director definition + provider policy; picker gate and mismatch refusal tested (6 tests green) |
| 95 | done | subq/subq-savant-1.4 | 2026-12-05 | Admission endpoint: validate + consent + create attempt, run through api_skill_run (4 tests green) |
| 96 | todo | | | Save the validated model storyboard |
| 97 | todo | | | Validate renderer props and timing |
| 98 | todo | | | Render a local preview |
| 99 | todo | | | Render a local final |
| 100 | todo | | | Record measured QA and frame evidence |
| 101 | todo | | | List production history and attempt status |
| 102 | todo | | | Serve private review artifacts |
| 103 | todo | | | Capture production decisions |
| 104 | todo | | | Create linked revision attempts |
| 105 | todo | | | Build the Agents production form |
| 106 | todo | | | Build the production review panel |
| 107 | todo | | | Wire decisions and revisions into review |
| 108 | todo | | | Verify the full workflow in isolation |

## NYC Explorer — later lines (deferred)

The first release covers the red **2 train only**, using the MTA directory's daytime routes. Other lines are not active work.

When another line is requested, add its official MTA stations, preserve visit identity at shared stations, and add sourced work spots, activities and sights for its neighborhoods. Check branch coverage, map destinations and mobile station switching before exposing that line in Tool.

## Stage J: Map tiles through the dashboard

### Session 58: Fetch map tiles through the dashboard server

Sized for one Sonnet run: one new router, one JS line, one test file. Independent of sessions 47–57.

- **Why:** since session 46 the browser loads tiles straight from `tile.openstreetmap.org`. The app-wide `Referrer-Policy: same-origin` (`app.py`) stripped the Referer, so OSM returned its 403 "Access blocked" image. The stopgap sets `referrerPolicy: 'strict-origin-when-cross-origin'` on each tile `<img>`, which tells OSM the dashboard origin (the tailnet hostname on the phone). Fetching tiles server-side removes that leak and adds a cache.
- **Read:** `static/nyc-explorer.js` (`drawMap`, tile `<img>` creation), `app.py` (router includes, `SECURITY_HEADERS`), `core/config.py`, `routes/pages.py` (how it already calls upstreams with `urllib.request`), the [OSM tile usage policy](https://operations.osmfoundation.org/policies/tiles/).
- **Do:**
  - New `routes/tiles.py` with `GET /tiles/osm/{z}/{x}/{y}.png`, one `app.include_router` line. A plain `def` handler, so blocking I/O runs in FastAPI's threadpool.
  - Accept only integers with `10 <= z <= 18` (the map's zoom bounds) and tiles inside a fixed box around the 2 line plus about 2 km margin, defined in `config` (`TILE_BBOX`). Anything else returns 404 without an upstream call, so the route is not an open proxy.
  - Disk cache under `runs/tile-cache/{z}/{x}/{y}.png` (`runs/` is gitignored). Serve a cached tile younger than 7 days without contacting OSM; refetch an older one. If the refetch fails, serve the stale copy. Stop writing new tiles once the cache passes 500 MB (`config.TILE_CACHE_MAX_BYTES`) and keep serving from upstream.
  - Upstream request: `https://tile.openstreetmap.org/{z}/{x}/{y}.png` with an identifying `User-Agent` (`config.TILE_USER_AGENT`, e.g. `Cloudtransition-dashboard/1 (personal, single user)`), no Referer, no cookies, no client IP or headers forwarded, 10-second timeout. At most 2 upstream fetches at once (`threading.Semaphore(2)`), per the policy.
  - Only cache and return a response that is HTTP 200 with PNG magic bytes. An upstream 403/429, non-PNG body or timeout with no cached copy returns 502, so the existing `img.onerror` message ("Map tiles did not load…") appears instead of an "Access blocked" picture.
  - Responses: `Content-Type: image/png`, `Cache-Control: public, max-age=604800`.
  - `nyc-explorer.js`: tile `src` becomes `/tiles/osm/${z}/${x}/${y}.png`; drop the per-image `referrerPolicy` and its comment. Bump `nyc-explorer.js?v=` in `templates/index.html`. Keep the OSM attribution link.
  - `CLAUDE.md`: add `routes/tiles.py` to the file map, plus one Gotcha line covering the bbox, cache and 2-connection limit.
- **Done when:**
  - `tests/test_tiles.py` passes offline, with the upstream fetch monkeypatched on the router module:
    - The first request for a valid tile fetches once; the second is served from cache with no fetch.
    - z = 9, z = 19, negative or non-integer x/y, and a tile outside `TILE_BBOX` return 404 with zero fetches.
    - An upstream 403, a non-PNG body and a timeout each return 502 and write nothing.
    - A stale tile is served when the refetch fails.
  - In the browser (`http://127.0.0.1:8000/#nyc-explorer` → Map), `tab.requests()` lists no request to `tile.openstreetmap.org`, every tile has `naturalWidth` 256, and none shows the blocked image.
  - With the upstream unreachable, cached tiles still draw and uncached ones show the "did not load" message.
  - Full `pytest tests/` passes.
- **Needs:** session 46's map. No new dependency (`urllib.request` is enough), no paid tile key, no tile prefetching or bulk download (the policy forbids it).

**Handoff (2026-11-29):** new `routes/tiles.py` serves `GET /tiles/osm/{z}/{x}/{y}.png`: zoom 10–18 and tiles overlapping `config.TILE_BBOX` (2 line stations + 2 km) only, else 404 with no upstream call; OSM fetched with `config.TILE_USER_AGENT`, no Referer, 10 s timeout, max 2 at once; only 200 + PNG bytes are cached (`runs/tile-cache/`, 7 days, stale served if OSM fails, 500 MB cap), otherwise 502. `nyc-explorer.js` loads tiles from there, dropped the per-image referrer setting, and skips tiles outside a 1.9 km box so expected 404s never trigger "Map tiles did not load".
`config.TILE_*` holds the limits; `CLAUDE.md` file map and Gotchas updated.
Check: `tests/test_tiles.py` (11 cases: cache hit, 404s with zero fetches, 502 writes nothing, 403/non-PNG/timeout rejected, no Referer sent, stale fallback, cap); full suite 886 passed; live :8000 after restart: near view, whole line and three end/middle stations all tiles 256 px, zero requests to openstreetmap.org, only 200s. Live "OSM unreachable" path covered by tests only.

## Stage K: More train lines, slowly

The 2 train stays the product. Other lines arrive one at a time, only after the groundwork below, and never more than one a month. This stage replaces nothing in "NYC Explorer — later lines (deferred)"; it is the order in which that note gets done. Each session is sized for one Sonnet run and leaves the 2 train working exactly as before.

**What is 2-specific today** (the reason for sessions 59–62): `nyc-stations.json` holds only 2 stops with a single `route` number; the Order select, **Arrange by train direction** and the route line all assume the 2's two terminals; the header bullet, "2 train" labels and the live-search/Maps wording name the 2; visits, work notes and day stops key on the MTA **station** ID. One MTA *complex* can hold several station IDs, one per line or platform group. In the MTA directory ([data.ny.gov 39hk-dx4f](https://data.ny.gov/d/39hk-dx4f)), Times Sq-42 St on the 1/2/3 is station `317` in complex `611`; the 7 and the N/Q/R/W at Times Sq are other station IDs in that complex. Grand Army Plaza is station and complex `340`, served by the 2 and 3. Rows carry `station_id`, `complex_id`, `daytime_routes`, coordinates and direction labels.

**Rules for every line:**
- Weekday daytime service only, as with the 2. Label it that way; no late-night, weekend or live service claims.
- Stop order comes from the MTA line map page for that line, recorded with its URL and checked date. Never sort by latitude, ID or street number.
- Lines with branches (A, 5, and others) wait until a non-branching line has shipped. The 3 shares most of the 2's stations and has no daytime branch, so it is the pilot.
- A line ships stations first. Curated picks, hours and work facts for its neighborhoods are separate, optional work, sourced the way sessions 46–49 did it.
- Nothing calls the MTA at dashboard load. Imports run offline and the JSON is committed.

### Session 59: Make the station data line-aware (no new line)

- **Read:** `static/nyc-stations.json`, `static/nyc-explorer.js` (`filterStations`, `drawMap`, `stationOf`, the `route` uses), `static/nyc-day.js` (`arrange`), `tests/test_nyc_explorer.py`, `tests/test_nyc_day.py`.
- **Do:**
  - Add `static/nyc-lines.json`: one entry per line with `id` (`"2"`), `name`, `color` (`#b82222` for the 2), `terminals` (`{"toward_a": "Wakefield-241 St", "toward_b": "Flatbush Av-Brooklyn College"}`), `source` (the MTA line-map URL), `checked`, `status` (`active` or `preview`).
  - Replace each station's `route` with `lines: {"2": <position>}`, the same numbers, and add `complex` from the MTA directory.
  - Update every reader of `route` to read `lines[currentLine]`, with the current line fixed to `"2"` this session. There is no UI change.
- **Done when:** `tests/test_nyc_explorer.py` still proves 49 IDs in exact reverse order, Wall St → Clark St and Bergen St → Grand Army Plaza → Eastern Pkwy; `test_nyc_day.py` still arranges by direction; a new assertion checks that every station's `complex` is a string and that `nyc-lines.json` has exactly one active line. The page looks and behaves the same in the browser. Full `pytest tests/` passes.
- **Needs:** nothing new. Pure refactor; do it first.

- **Handoff (2026-11-30):** `nyc-lines.json` records the 2 line; each station has its MTA complex ID and line-specific position.
- Station sorting, map route and day arrangement use the 2 line's positions; visit and day keys are unchanged.
- Verification: 10 focused tests passed; browser checked both station orders and 49 map points at 390 and 1280. Full suite not run.

### Session 60: Keep history at shared stations

- **Read:** `static/nyc-explorer.js` (`visitKey`, `showVisit`, `saveVisit`, `workKey`, `addToDay`), session 59's `complex` field.
- **Do:**
  - Key visits by complex: `nyc-explorer.visit.c<complex>`. On read, fall back to the old `nyc-explorer.visit.<station id>` key and rewrite it under the new key once, then remove the old one. Never drop a visit.
  - The visited count counts complexes, not station IDs, and says so.
  - Day stops keep the station ID they were added from (it decides direction and legs); work notes stay keyed by venue, so neither changes.
- **Done when:** an offline test seeds an old-format visit for `340`, loads, and finds it under `c340` with the old key gone and the note intact; two station IDs in one complex share one visit; storage that throws leaves visits readable. Full suite passes. This only matters once a second line exists, but it ships before one does so no history is ever split.
- **Needs:** session 59.
- **Handoff (2026-11-30):** `static/nyc-visits.js` reads `nyc-explorer.visit.c<complex>`, moves an old `nyc-explorer.visit.<station id>` value there once and deletes the old key; if storage refuses the write, the old key stays and is still shown.
- Progress reads "N of 49 station complexes visited"; saving or removing writes the complex key and clears the station key. Day stops and work notes are unchanged.
- Check: new `tests/test_nyc_visits.py` (migration, shared complex, throwing storage); suite 888 passed, 1 skipped; browser seeded a `340` visit and found it under `c340` with the note intact.

### Session 61: Offline line import script

- **Read:** session 59's file formats, the MTA directory columns above, one MTA line-map page (for example the [3 line map](https://www.mta.info/maps/subway-line-maps/3-line)).
- **Do:** `scripts/nyc_line_import.py <line> --order <file>`:
  - Read the MTA station directory as JSON (`data.ny.gov/resource/39hk-dx4f.json`, rows whose `daytime_routes` contains the line).
  - Take stop order from a small hand-made text file under `docs/nyc-lines/<line>.txt`, one MTA stop name per line, copied from the line-map page, with its URL and checked date at the top. The script never scrapes the map page.
  - Merge into `nyc-stations.json`: existing stations gain `lines[<line>]`; new stations are added with directory coordinates, borough and complex. Write the new line's `nyc-lines.json` entry as `preview`.
  - Map pages and the directory spell stops differently (the 3 map says "Times Square-42 St" and "Eastern Parkway-Brooklyn Museum"; the directory says "Times Sq-42 St" and "Eastern Pkwy-Brooklyn Museum"). Match after normalizing Square→Sq, Parkway→Pkwy, Avenue/Ave→Av and dashes, and let an order line pin a stop explicitly as `Name = <station_id>`.
  - Refuse to write, and print why, when an order-file name matches no directory row, matches two, the counts differ, or a station would get two positions.
- **Done when:** `tests/test_nyc_line_import.py` runs the script on a small fixture directory and order file (no network). A clean merge adds positions, keeps every existing 2-train field byte-for-byte, and marks the line `preview`; a misspelled stop, a duplicate and a count mismatch each exit non-zero and leave the files untouched. No UI change.
- **Needs:** session 59. Network only when the user runs the script.
- **Handoff (2026-11-30):** `scripts/nyc_line_import.py <line> --order docs/nyc-lines/<line>.txt [--directory rows.json]` merges positions into `nyc-stations.json` and appends a `preview` entry to `nyc-lines.json`; order-file headers `# source:`, `# checked:`, `# name:`, `# color:` are required. Names match after Square/Parkway/Avenue and dash normalizing, or by `Name = <station_id>`.
- It refuses, listing every reason and writing nothing, on an unknown, ambiguous, duplicate or miscounted stop, an already-imported line, or an unknown borough. Writes keep the committed JSON layout, so existing stations stay byte-identical. No order file exists yet; no line was imported.
- Check: `tests/test_nyc_line_import.py` (5: clean merge, misspelling, duplicate, count mismatch, committed-file round trip); suite 893 passed, 1 skipped. No network in tests; no UI change.

### Session 62: Line picker

- **Read:** `templates/pages/nyc-explorer.html`, `static/nyc-explorer.js` (`filterStations`, `drawMap`, the header bullet), `static/nyc-explorer.css`, `static/nyc-day.js` (`arrange`).
- **Do:**
  - A **Line** select above Borough, listing `active` lines only. It stays hidden while just one line is active, so the page is unchanged until a second line ships.
  - Picking a line filters stations to that line and relabels Order, Train direction and the bullet from `nyc-lines.json` terminals and color.
  - The map draws the chosen line's route in its color and keeps other active lines' stations as plain squares. Live search and Maps wording drop "2 train" for the chosen line.
  - The selected station survives a line change when it serves the new line (same complex), otherwise the first station is selected. Day stops remember their line; **Arrange by train direction** sorts only stops on the selected line and says how many it left alone.
- **Done when:** with a fixture second line marked active, the picker appears, filtering and ordering follow that line, Grand Army Plaza stays selected when switching 2 ↔ 3, and a mixed-line day arranges only one line's stops. With only the 2 active, the page has no picker and the session-45/48 tests still pass. Checked at 390 and 1280 wide.
- **Needs:** sessions 59–61.
- **Handoff (2026-11-30):** `nyc-explorer.js` loads `nyc-lines.json`, keeps `active` lines, and shows the Line select (first in the station picker) only with two or more. `paintLine()` sets the bullet, `--line-color`, every `[data-line-id]` word, Order/Train direction terminals (option values stay `flatbush` = toward_b, `wakefield` = toward_a) and the line's boroughs; stations, nearest stops, visit progress and the Maps fallback follow the chosen line; the station stays when the new line serves its complex.
- The map draws the chosen line in its color and other active lines' stations as small gray squares that switch line when picked. Day stops now store `line`; `nycDay.arrange(…, keep)` moves only that line's stops within their own slots (stops without `line` count as the 2) and the status says how many it left alone.
- Check: new mixed-line test in `test_nyc_day.py`; suite 894 passed, 1 skipped. Browser (Chromium, 390 and 1280): no picker and identical labels with only the 2; with a fixture active 3, Grand Army Plaza stays selected 2 ↔ 3, 3-only ordering and terminals, red route with 46 gray squares, mixed day "Left 2 stops on other lines in place". Check 2 service still checks only the 2.

### Session 63: Pilot — the 3 train

- **Read:** session 61's script and order-file format, the [MTA 3 line map](https://www.mta.info/maps/subway-line-maps/3-line).
- **Do:** write `docs/nyc-lines/3.txt` from the line map (weekday daytime: Harlem-148 St to New Lots Av), run the import, review the diff, mark the 3 `active`. The MTA directory listed 34 daytime 3 stations on 2026-11-29, matching the map page's 15 Manhattan and 19 Brooklyn stops; 12 of them are not on the 2. Add no curated picks this session.
- **Done when:** the 3's positions run end to end with no gaps; every shared 2/3 station keeps its 2 position and visit history; the 3 shows its own terminals in Order and Train direction; and the existing 2 tests all pass. A browser check switches lines at 390 and 1280 wide, and a real-phone check is listed as owed.
- **Needs:** sessions 59–62.
- **Handoff (2026-11-30):** `docs/nyc-lines/3.txt` copies the 3 line map (Harlem-148 St → New Lots Av); `Crown Heights-Utica Av = 345` is pinned because the directory says "Crown Hts". The import added positions 1–34 (22 shared stations keep their 2 position and id, 12 new), then the 3 was set `active`; all 3 stations sit inside the existing tile box, so `TILE_BBOX` is unchanged.
- Fixes found while checking: switching lines now refreshes visit progress for a kept station ("1 of 34 station complexes visited" on the 3), and map markers no longer stretch into bars under the coarse-pointer 44px floor (each keeps its size with a 44px hit area). The 2-only tests now read only 2 stations; new `test_three_runs_end_to_end_beside_the_two`.
- Check: browser (Chromium, 390 and 1280): picker visible, Grand Army Plaza and its visit note survive 2 ↔ 3, the 3 shows New Lots Av / Harlem–148 St terminals and 34 stops, map 34 route points with 27 gray 2-only squares and no tile errors. Owed: a real-phone check (touch, map taps). New 3 stations have no entrance data yet (they show the station pin) and no curated picks.

### Session 64: One more line (repeatable, at most one a month)

- **Read:** this stage's rules, the target line's MTA map page.
- **Do:** pick the next line by where you actually ride, preferring non-branching lines. Write its order file, import it, review, and mark it active. Optional follow-up sessions add a few sourced picks, hours and work facts for its neighborhoods, one line at a time.
- **Done when:** same checks as session 63 for that line. Copy this session as 65, 66… in the status table for each later line rather than batching lines.
- **Needs:** session 63 shipped and used for a few weeks. Stop adding lines if upkeep of picks and hours falls behind; stations alone are fine.
- **Handoff (2026-12-01):** User asked for the 5 one day after the 3 shipped, overriding the one-a-month wait, and chose "main route only" for its branch. `docs/nyc-lines/5.txt` lists Eastchester-Dyre Av → Flatbush Av-Brooklyn College (36 stops; Gun Hill Rd = 444 and Pelham Pkwy = 445 pinned, the names also exist on the 2). The rush-hour Nereid Av branch (stations 417–425, already on the 2) is left out with `# skip: … (reason)`, a new import-script header: the count check subtracts skipped ids, and the line entry records `note` and `skipped`; the page shows "Not shown: rush-hour Nereid Av branch." under Order.
- Import: 20 existing stations gained a 5 position (2 and 3 positions unchanged), 16 new; all inside `TILE_BBOX`. Grand Army Plaza is not on the 5, so picking the 5 selects Eastchester-Dyre Av. Live dashboard restarted and serving the 5.
- Check: 4 new import tests (skip success, skip without reason, unknown skip id, skipped-and-listed), new 5 data test; suite 900 passed, 1 skipped. Browser (390 and 1280): 36 stops, green bullet and route, terminals Flatbush Av / Eastchester–Dyre Av, 14×14-class markers (10px gray others), no tile errors, no overflow. Owed: real-phone check; entrances and picks for the 16 new stations; branch drawing if the Nereid trips matter to you.

### Session 79: Entrances for 3- and 5-only stations, with a refresh script

- **Read:** session 52's handoff, `static/nyc-entrances.json`, `static/nyc-entrances.js`, `tests/test_nyc_entrances.py` (`test_published_file_covers_every_2_stop`), MTA dataset i9wp-a4ja.
- **Do:** an offline `scripts/nyc_entrances_import.py` that rebuilds the file for every station on an active line from a saved dataset copy (network only when the user runs it). Check why Times Sq-42 St has no Elevator row. Coverage test covers every active line.
- **Done when:** coverage over all active-line stations passes; tests use no network. Kanzo ct#5.
- **Needs:** nothing.

### Session 80: Check service follows the selected line

- **Read:** session 53's handoff, `core/nyc_alerts.py` (`ROUTE`, `DIRECTIONS`), `routes/nyc.py`, `static/nyc-explorer.js` (`checkService`), the button in `templates/pages/nyc-explorer.html`.
- **Do:** `GET /api/nyc/alerts?route=` accepts active line ids only; direction names come from `nyc-lines.json` terminals; the button and status name the chosen line.
- **Done when:** fixture-feed tests for the 2, 3 and 5; an unknown route returns 400. Kanzo ct#6.
- **Needs:** nothing.

### Session 81: Tell apart same-name stations across lines

- **Read:** session 64's handoff, `static/nyc-explorer.js` (`renderSaved`, `dayRow`, `renderNext`, `filterStations`).
- **Do:** where a station name belongs to more than one station id (Gun Hill Rd, Pelham Pkwy, Fulton St, Wall St), show its lines ("Gun Hill Rd · 5") in Saved, day rows, Next stop and the station picker.
- **Done when:** a browser check with a saved 5-train Gun Hill Rd and a day stop at the 2-train Gun Hill Rd shows each labelled.
- **Needs:** nothing.

## Stage L: Touch and pointer conformance (triage 2026-12-01)

Shared-shell fixes found by motion, design and adapt reviews; each touches `static/style.css`, so do them in order.

### Session 73: Gate hover styles to mouse pointers

- **Read:** ungated `:hover` rules as of 2026-12-01: `static/style.css` 212, 298, 323, 436, 694, 1362, 1924, 2018, 2045, 2132, 2454; `static/deck.css` 73, 168, 187, 199, 399, 476, 599, 720; `static/neon-today.css` 136, 200, 313, 321, 565, 634, 692, 797, 814; `static/deck-interviews.css` 28, 471, 604, 656, 749.
- **Do:** wrap them in `@media (hover: hover) and (pointer: fine)`; keep paired `:focus-visible` selectors outside the query; leave `:active` alone. Scrollbar `:hover` may stay.
- **Done when:** a script finds no other ungated `:hover` in those files; a computed-style diff at 1440 is unchanged; with touch emulation at 390 a tapped button shows no stuck hover.
- **Needs:** nothing.
- **Handoff (2026-12-01):** 26 hover rules wrapped in `@media (hover: hover) and (pointer: fine)` — style.css 12, deck.css 5, neon-today.css 6, deck-interviews.css 3; all four CSS `?v=` bumped to `hover-gate-1`. Four mixed rules split so the non-hover selector stays outside: `.fold-step.is-focused`, `[data-run]:focus-visible`, `.run-item:focus-within`, `.interview-add[open]`; `:active` untouched, scrollbar `:hover` left, the two rules nested in `@media (max-width: 640px)` / `(min-width: 641px)` got nested media gates.
- Checks (headless Chrome CDP, `CSS.forcePseudoState` hover): brace-stack script finds 0 ungated `:hover`; computed-style diff at 1440 (46 rule/page pairs with live elements, 6 selectors absent on these tabs) empty before/after; at 390 touch emulation a real tap leaves the button at its base style and forced `:hover` is hidden under `hover:none` yet the rule still applies under `pointer:fine`.
- Suite green at integration: 915 passed, 1 skipped.

### Session 74: Small and positioned buttons under the 44px touch floor

- **Read:** session 63's handoff, `static/style.css` (the `@media (pointer: coarse)` floor near line 2537), `static/nyc-explorer.css` (the marker override).
- **Do:** at 390 with touch emulation, list every `.page` button that is absolutely positioned or whose height grows past twice its width; give each the NYC pattern (`min-height: 0` plus a 44px `::after` hit area) or exclude it from the floor.
- **Done when:** a scan of every tab reports none stretched, and every control still has a 44px hit area. Kanzo ct#7.
- **Needs:** session 73.
- **Handoff (2026-12-01):** Chrome CDP scan (390 × 844, touch emulation, every tab with its `<details>` open and the NYC Map view open) covered 3101 floor controls: 0 stretched, 38 with a hit area under 44px — 7× today `routine-slot-notes > summary` (35px wide), 1× interviews `iv-files > summary` (26px), 2× `#nyc-zoom-in/out` (38px), 27× `.nyc-station-marker.is-other` (10px, hit 40px).
- Fixes: the two text chips keep the floor's 44px height and bleed their `::after` sideways (`inset: 0 -5px` / `0 -10px`, `today.css`/`deck-interviews.css`); zoom buttons take `min-width: 44px` (the `.nyc-next-actions` precedent); `is-other` markers take `::after inset: -17px` in the coarse block (`nyc-explorer.css`); all three CSS `?v=` bumped to `touch-floor-1`. Kanzo ct#7 → review.
- Re-scan: stretched 0, under-44 hit 0. Suite green: 915 passed, 1 skipped. Not checked: real-phone touch.

### Session 75: Shell fits a 320px screen

- **Read:** `static/style.css` (`.masthead-usage` near line 310, `.fold-column`), the 2026-11-29 adapt review in [findings-archive-2026-12-01.md](findings-archive-2026-12-01.md).
- **Do:** measure every tab at 320 wide; where the masthead usage meter or the fold strip widens the page, wrap or shrink it.
- **Done when:** `scrollWidth - innerWidth` is 0 on every tab at 320 and 390.
- **Needs:** session 74.
- **Handoff (2026-12-01):** The adapt review's overflow was real but only fixed for Today: `neon-today.css` wrapped `.masthead-usage` under `body:has(#page-today.active)`, so on every other tab the nowrap 352px meter pushed the shell ~21px past 320 in WebKit (the iPhone engine) — headless Chrome mobile emulation reported 0 there and masked it. The wrap (`flex-wrap`, `white-space: normal`, `min-height: 44px`) now lives in `style.css` `@media (max-width: 47.5rem)` for all tabs; the today-scoped copy is deleted. `style.css` + `neon-today.css` `?v=shell-320-1`.
- The fold strip was already contained (`minmax(0, 1fr)` grid guard + `overflow-x: auto` at ≤640). Verified: WebKit all 17 tabs at 320/390 → no tab scrolls sideways (scrollWidth ≤ clientWidth); Chrome CDP all tabs at 320/390 with details and the NYC map open → `scrollWidth - innerWidth` exactly 0 in all 68 states.
- Suite green: 915 passed, 1 skipped. Not checked: real iPhone Safari.

## Stage M: Automated Reasoning

[Approved design](../../../docs/superpowers/specs/2026-12-02-automated-reasoning-design.md). OpenCode stays the primary harness. Z3 checks modeled constraints; it does not grant authority. Job Reader publication is the only pilot action. Sessions 82–87 leave production enforcement off. No new service, paid provider, or general-purpose tool interceptor.

### Session 82: Audit Job Reader publication and policy scope

- **Read:** approved design, `app.py`, `routes/runs.py` (`api_skill_run`, `_verify_opencode_agent`, `_execute_run`, `_finish_job_reading`), `core/config.py`, `core/agents.py`, `core/skills.py`, [agent registry](../agent-registry.md), root `opencode.json` and OpenCode agent definitions, `routes/interviews.py`, `routes/calendar.py`, and the root `second-brain/README.md`.
- **Do:** document the paths from agent and model selection through OpenCode tool permissions, staging, atomic publication and audit. Map normal and batch runs, other launchers, and direct/manual paths. Identify trusted sources for each publish fact, existing approval and budget controls, privacy limits, and which callers can bypass any proposed check. Inventory Scout submission, CV Adapter evidence, production changes, task capacity, and permission changes; classify each rule as already enforced, advisory, or unverified. Record relevant tests and the existing behavior each protects.
- **Done when:** the inventory identifies the actual write boundary and the paths it does not cover. Separate native permissions from prompts, an approval from a CSRF header, and source citations from proof of factual claims. No runtime changes.
- **Needs:** approved design.

### Session 83: Build the standalone Z3 reasoner

- **Read:** approved design, session 82 inventory, dashboard dependency manifest and Python test conventions.
- **Do:** add `z3-solver` through the existing dependency manifest. In `core/reasoning.py` and `core/reasoning_policy.py`, separate typed requests and results, versioned policies with stable constraint IDs, and solver evaluation. Add `scripts/reasoning_check.py` as a local, one-request JSON worker; it has no executor. Return `ALLOW`, `DENY`, `REQUIRES_APPROVAL`, or `INDETERMINATE` separately from `SAT`, `UNSAT`, `UNKNOWN`, or timeout. Apply solver time and resource limits. Refuse arbitrary solver expressions and unsupported policy versions.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning.py -q` covers all decision statuses, contradictory constraints, missing facts, timeout versus generic unknown, and invalid input. Tests separate satisfiability from permission and use deterministic fixtures for forced solver outcomes. No dashboard import or launch dependency.
- **Needs:** session 82.

### Session 84: Verify the Job Reader policy model

- **Read:** session 82 inventory, session 83 contract, `.opencode/agents/job-reader.md`, `tests/test_job_reader_permissions.py`.
- **Do:** encode verified agent identity, validated run-scoped artifact, requested job ID and runner-owned destination. Bind decisions to the actor, run, action, destination, policy version and finalized payload digest. Keep same-job replacement behavior. Provide separate checks for one concrete proposal and for existence of a violating assignment in a declared finite model. Document domains, trusted inputs and excluded paths. Z3 does not attest to the truth of extracted job prose.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning_policy.py -q` covers missing/unverified facts, conflicting rules, wrong agent/run/job/destination/payload, and an approval that cannot override a denial. A deliberately weakened policy yields a readable counterexample; absence of one is reported only for the declared model.
- **Needs:** session 83.

### Session 85: Observe Job Reader publish decisions in shadow mode

- **Read:** `routes/runs.py` (`_finish_job_reading`, `_execute_run`), `core/agents.py` (staging validation and finalization), `core/store.py`, `tests/test_agents_runner.py`, session 84 policy.
- **Do:** add a small runner adapter that invokes the one-shot worker without a shell. Bound concurrency, input and output; set an outer deadline and reap timed-out children. At the actual publish boundary, serialize finalized output once, verify its digest and pass the same content to the existing atomic writer. Use trusted runner facts; never reopen staging after the check. Record bounded local events keyed by run and decision IDs, with policy version, mode, reason and constraint IDs, duration and actual outcome. Store no raw job content, commands, secrets or paths. Missing worker, malformed response or failed audit must not change existing publish behavior in shadow mode.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning_shadow.py tests/test_agents_runner.py -q` covers ordinary and batch publication, existing validation failures, status versus actual outcome, timeout/crash/malformed response, audit failure and redaction. Unrelated routes still serve when the worker is unavailable. No live agent or provider calls.
- **Needs:** session 84.

### Session 86: Show reasoning history and simulate decisions

- **Read:** dashboard `DESIGN.md`, `templates/index.html`, `routes/pages.py`, existing Run and Agents panels, session 85 record contract.
- **Do:** add a dashboard section for engine health, active policy versions, recent verification results, actual publish outcomes, constraint conflicts, counterexamples, elapsed time and bounded audit history. Label shadow results as non-enforcing. Show pending approvals only from a real supported workflow; otherwise show that none is configured for this pilot. Simulation accepts typed sample inputs and has no executor, live approval or agent-side write path.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning_dashboard.py -q` covers degraded engine state, safe output, CSRF, and no publication, approval grant or live action from simulation. Browser-check history and simulation at 390 and 1280 pixels, including keyboard use.
- **Needs:** session 85.

### Session 87: Plan around calendar commitments and available time

- **Read:** `core/tasks.py`, `core/today.py`, `core/calendar_sources.py`, `routes/calendar.py`, root `TASKS.md` and `routine.md`, session 83 solver contract.
- **Do:** build a read-only day/week planner for agreed availability, existing calendar blocks, deadlines, dependencies, breaks and recovery. Keep fixed commitments and required limits hard; optimize only explicit preferences for personal projects, career work and SalsaSegura. Treat unknown durations or incomplete calendar coverage as incomplete input, not free time. Return unmet preferences, unscheduled work and conflicting constraints with reasons. Publish no schedule or task changes.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning_schedule.py -q` covers feasible plans, dependency cycles, overlaps, impossible deadlines, exhausted budgets, missing calendar coverage and timeout. A fixture proves fixed commitments and stated priorities are unchanged.
- **Needs:** sessions 83 and 86.

### Session 88: Gate Job Reader publishing after explicit authorization

- **Read:** sessions 82–87 handoffs, shadow evidence, approved design and existing assessment of OpenCode permission coverage.
- **Do:** add a pilot-only enforcement setting, off by default and not writable by agents. At the existing atomic write boundary require `ALLOW` for the exact bound proposal and a durable pre-write audit event. For denial, missing facts, approval-required, timeout, solver error or unavailable audit, preserve the previous output and record a visible failure without fabricating a publish result. The pilot has no new approval endpoint. Keep the rollback to shadow or disabled mode documented and tested. Deliver the security assessment, developer guide, change inventory, counterexamples and verified capabilities versus limits.
- **Done when:** `venv/bin/python -m pytest tests/test_reasoning_enforcement.py tests/test_agents_runner.py -q` proves refused cases cannot write, an allowed case writes the checked payload, rollback restores the original path without weakening OpenCode rules, and unrelated reads survive solver failure. Record shadow readiness and the operator's separate authorization before any live activation. Neither design nor roadmap approval authorizes activation.
- **Needs:** session 85 shadow evidence, sessions 86–87, and separate explicit operator authorization for live activation.

## Stage N: Motion production

**Read for all sessions:** [approved design](motion-director-design.md), [evals](motion-director-design.eval.md), and the [card mockup](motion-director-design.mockup.html). Keep the existing model catalogue, provider checks, runner, and logs. Render locally with the [Salsa Segura motion system](../../../../marketing/Salsasegura/video/motion-system/README.md). No second orchestrator, live provider calls for verification, or publishing. Capture new findings in the workspace inbox. Implementation requires explicit eval and mockup approval.

### Session 89: Verify the Motion Director integration baseline

- **Read:** `core/config.py` (`SKILL_RUNNERS`), `routes/runs.py`, `templates/pages/agents.html`, the renderer guide.
- **Do:** Trace one existing scoped runner through model selection, launch, output and cancellation. Verify the current renderer inputs and outputs without a provider call.
- **Done when:** The handoff identifies the reuse points, fixture setup, and renderer contract for the later sessions.
- **Needs:** approved design; read-only.
- **Handoff (2026-12-04):** Reuse points: a `SKILL_RUNNERS` card (`kind: "opencode-agent"`, `agent`, `providers`, `options`, `permissions`/`policy`) flows through `api_skill_run` (CSRF → model parse/allowlist → effort → `_card_allows_provider` → account gate → duplicate/agent-in-flight lock → `_resolve_run` → `forge_agents.launch_definition` → `_execute_run` thread); cancellation is `_BatchRun` + `/api/skills/runs/{id}/cancel` and `/cancel-all`; output is `runs/<run_id>.txt`, `runs.log`, and the `/api/skills/runs` poll.
- **Handoff (2026-12-04):** Fixture setup: copy `tests/test_agents_runner.py` — `TestClient`, `X-Requested-With: XMLHttpRequest`, autouse `_RUNS` clear, monkeypatch `_resolve_opencode_exe` and the `_*_models` catalogues, temporary workspace; no live provider.
- **Handoff (2026-12-04):** Renderer contract: input is `StoryProps` `{bpm, logo, scenes[], disclosure, music?}` or a registered `VIDEOS` id; `node scripts/render.mjs video|stills <Video> <ratios> <seconds> [--props file.json]`; outputs `out/<Video>-<ratio>.mp4` + `out/check/<id>-{first,last}.png`, `stills/<id>-<sec>.png` (+ `-sheet.png`). Verified `stills MotionSalsa 9x16 1` → `stills/MotionSalsa-9x16-1.png` in 13 s, no provider call. Gaps for later sessions: fixed output paths (no `--out`) and no preview-resolution override.

### Session 90: Define the production input contract

- **Read:** `routes/runs.py` (`RunRequest`), design’s Create a production section.
- **Do:** Validate brief, mode, dates, duration, aspect ratio and preview/final selection. Check date pairing and order.
- **Done when:** Valid combinations pass; invalid fields return specific errors before launch.
- **Needs:** 89 and explicit eval and mockup approval.
- **Handoff (2026-12-04):** Contract lives in `core/motion_director.py`: `validate_production(payload)` returns the normalized production or raises `ProductionInputError(errors)` with one message per bad field; no route wiring yet (session 95 binds it before launch).
- **Handoff (2026-12-04):** Rules: mode `storyboard|render`; brief required ≤4000 chars; template/city ids; dates both-or-neither, ISO, start ≤ end; duration whole seconds 5–60; ratio `9:16|16:9|1:1`; quality required for render, rejected for storyboard; reference/asset id lists bounded. Template-specific timing and ID resolution stay with sessions 91/93.
- **Handoff (2026-12-04):** Tests: `tests/test_motion_director.py` (11 passed) covers valid storyboard and render combinations plus every invalid field, date pairing/order, and unknown fields.

### Session 91: Catalogue templates, cities, and brand assets

- **Read:** renderer guide, Salsa Segura motion and brand rules.
- **Do:** Provide server-owned template, dated city, and approved asset IDs. Enforce template-specific city and duration rules.
- **Done when:** Known options resolve; forged IDs, missing required cities, and out-of-range durations fail.
- **Needs:** 90.
- **Handoff (2026-12-04):** `core/motion_catalogue.py` owns the catalogue: 5 templates (composition, allowable duration, allowed/required assets, city policy), 2 dated cities (NYC, Boston, valid from 2026-12-04), 5 approved assets. `resolve(values)` returns composition/city labels or field errors; `validate_production` merges them.
- **Handoff (2026-12-04):** Rules enforced: unknown template/city/asset ids fail; `city-intro` requires a city and other templates reject one; requested dates must fall inside the city entry; duration must be inside the template range; required assets must be present and every asset must be approved for that template.
- **Handoff (2026-12-04):** Tests: `tests/test_motion_director.py` 17 passed, including resolution, forged ids, city policy, template durations, dated-city window, and asset approval. No route or storage wiring yet (sessions 92–95).

### Session 92: Save immutable production attempts

- **Read:** design’s Execute and save section; dashboard atomic write pattern.
- **Do:** Create private production and attempt records with server-owned IDs, safe paths and run links.
- **Done when:** Reload restores the inputs; a second attempt cannot overwrite the first.
- **Needs:** 90.
- **Handoff (2026-12-05):** `core/motion_store.py` stores records under `workspace/agents/motion-director/productions/<production id>/`: `production.json` (inputs, run link, appended attempt links) and `attempts/<attempt id>.json` (inputs, run link, parent, revision note). Ids are `uuid4().hex`; only server-generated ids resolve.
- **Handoff (2026-12-05):** Attempt files are created exclusively and never rewritten; a revision takes the parent's inputs, requires a note, and links the parent while leaving its file untouched. The production record is updated under `_FILE_WRITE_LOCK` with `_atomic_write`, appending only.
- **Handoff (2026-12-05):** Tests: `tests/test_motion_store.py` 6 passed (reload, second attempt, revision carry-forward, note required, id safety, missing production); both motion files 23 passed. No route wiring yet (session 95).

### Session 93: Stage private reference uploads

- **Read:** session 92 storage contract and design’s upload boundary.
- **Do:** Accept bounded supported media into private attempt storage. Enforce file checks and block traversal and symlink escapes.
- **Done when:** Approved fixture files stage locally; unsafe inputs fail and no bytes leave the workspace.
- **Needs:** 92.
- **Handoff (2026-12-05):** `core/motion_uploads.py` `stage_upload(production_id, attempt_id, filename, data)` stages one reference under `<workspace>/workspace/agents/motion-director/productions/<pid>/attempts/<aid>/uploads/<upload id>/<name>`, returning `{"id","name","size","media_type","path"}`. ids are `uuid4().hex`; the name must be a bare basename matching `[A-Za-z0-9._-]+`.
- **Handoff (2026-12-05):** Checks are magic-byte media type (png/jpeg/gif/webp, extension must match), ≤8 MiB, empty bytes, and basename-only names (rejects `../escape.png`, `.`, `..`). The target is resolved against the attempt dir and every ancestor is checked for symlinks, so a symlinked `uploads/` cannot escape. Nothing leaves the workspace.
- **Handoff (2026-12-05):** `POST /api/motion-director/uploads` (routes/motion.py) accepts multipart/form-data `production_id`,`attempt_id`,`file` behind the `X-Requested-With` CSRF header. `python-multipart` is unavailable and cannot be installed offline (no network, root disk full), so the body is parsed with a stdlib multipart reader. Tests: `tests/test_motion_director.py` 24 passed (8 boundary: stage-local, traversal, ext-match, oversize, unsupported type, symlink escape, unknown attempt); both motion files 30 passed. Route wiring lands in session 95.

### Session 94: Register the scoped Motion Director runner

- **Read:** `core/config.py` (`SKILL_RUNNERS`), `routes/runs.py` (`_verify_opencode_agent`), Agents runner pane.
- **Do:** Register a scoped definition and provider policy. Restrict the model to its attempt; deny renderer execution and shared source writes.
- **Done when:** The existing picker lists allowed models and launch verification refuses a mismatched definition.
- **Needs:** 89, 90.
- **Handoff (2026-12-05):** `.opencode/agents/motion-director.md` is the scoped definition: deny-all, then allow `read workspace/agents/motion-director/**` and `edit workspace/agents/motion-director/productions/*/attempts/*`. No shell (the renderer runs through the dashboard worker), no shared source writes. `config.SKILL_RUNNERS["motion-director"]` registers it as `kind: "opencode-agent"` with `providers: ["opencode","claude"]` (the run.js picker filters by this), a Claude `permissions` allowlist, and `policy` probes.
- **Handoff (2026-12-05):** The `policy` probes are what launch verification (`_verify_opencode_agent` → `check_resolved_agent`) enforces: deny `shell true` (renderer), deny edits to `marketing/.../render.mjs`, `dashboard-app/app.py`, `.opencode/agents/motion-director.md`, `TASKS.md`, another agent's outputs, and `read .env`; allow read/write inside the attempt. A definition that re-allows shell fails the probes and refuses the launch. `permissions.allow` uses static paths, not `{staging}` — no `post_run` is wired yet, so an empty `{staging}` would over-permit; session 95 binds the run to its attempt.
- **Handoff (2026-12-05):** Tests: `tests/test_motion_runner.py` 6 passed (picker provider gate, checked-in definition satisfies policy, renderer/shared-source denials, attempt-only allows, loosened-definition refusal, mismatched-definition refusal). All motion files 36 passed. Route/form wiring and attempt binding are session 95.

### Session 95: Validate and admit runs through the existing API

- **Read:** `routes/runs.py` (`api_skill_run`, `_execute_run`), sessions 90–94.
- **Do:** Bind validated attempt inputs and selected model to the existing run. Enforce CSRF, duplicate admission, and file-sharing consent.
- **Done when:** Invalid or duplicate requests start no process; the fixture reaches the existing worker with the selected model.
- **Needs:** 91–94.
- **Handoff (2026-12-05):** `POST /api/motion-director/productions` (routes/motion.py) is the admission point. It runs `validate_production` (invalid → 400, no process), then a file-sharing consent gate (references present + no `file_sharing_consent` → 403, no process), then creates the immutable production + attempt (`core/motion_store.py`) and calls `run_routes.api_skill_run(skill="motion-director", model=…, input="<pid>/attempts/<aid>", run_id=…)`. `api_skill_run` supplies model validation, the provider gate and single-flight duplicate admission (second submit → 409, no second process).
- **Handoff (2026-12-05):** `RunRequest` gained an optional `run_id`; `api_skill_run` uses `req.run_id or uuid4().hex` so the attempt record and the run share one provenance id. The card's `input` is now the attempt reference (`^[a-f0-9]{32}/attempts/[a-f0-9]{32}$`) and its prompt reads `workspace/agents/motion-director/productions/{input}/`. A duplicate submit leaves one extra attempt record whose run never started (shown as not-started later); the process gate is what matters and holds.
- **Handoff (2026-12-05):** Tests: `tests/test_motion_admission.py` 4 passed (invalid → no process, missing consent → no process, valid → worker reached with the selected model and the attempt ref in the prompt, duplicate → 409 and one process). All motion files 44 passed in the run-path regression; only pre-existing `test_run_engine.py::test_money_path` 404 remains. Upload staging (session 93) and storyboard save (session 96) are wired later.

### Session 96: Save the validated model storyboard

- **Read:** session 95 launch contract and the design storyboard requirements.
- **Do:** Parse bounded scene and timing output and save the storyboard. Stop after the storyboard in Storyboard only mode.
- **Done when:** Valid output persists; malformed output fails visibly; storyboard-only starts no render.
- **Needs:** 95.

### Session 97: Validate renderer props and timing

- **Read:** renderer guide’s `StoryProps` contract and session 96 storyboard format.
- **Do:** Convert the approved scene types to renderer props. Validate media IDs, timing sums and brand card holds.
- **Done when:** Supported inputs produce valid props at the requested duration; invalid props never reach the renderer.
- **Needs:** 91, 96.

### Session 98: Render a local preview

- **Read:** `scripts/render.mjs` in the motion system and `routes/runs.py` (`_execute_run`).
- **Do:** Run the fixed local render command through the existing worker. Save a reduced-resolution preview under the attempt.
- **Done when:** A short local render preserves ratio and timing; failed or interrupted renders cannot appear complete.
- **Needs:** 97.

### Session 99: Render a local final

- **Read:** motion system format rules and session 98 render path.
- **Do:** Render final quality through the same command path at the brand’s delivery dimensions.
- **Done when:** A short final uses the expected size and does not overwrite any preview.
- **Needs:** 98.

### Session 100: Record measured QA and frame evidence

- **Read:** motion system release checklist and sessions 98–99 outputs.
- **Do:** Record measured codec, dimensions, frame rate and duration plus opening and closing frames. Separate human checks.
- **Done when:** QA matches the file; missing evidence cannot appear as a pass.
- **Needs:** 99.

### Session 101: List production history and attempt status

- **Read:** `routes/runs.py` (`runs_ledger`), session 92 storage and session 95 run links.
- **Do:** List attempts by production and surface current, failed and completed states with their run IDs.
- **Done when:** History survives restart; interrupted and empty attempts stay distinct from ready outputs.
- **Needs:** 95, 98.

### Session 102: Serve private review artifacts

- **Read:** sessions 96, 100 and 101; existing dashboard log viewer.
- **Do:** Expose only known artifact types scoped to their production and attempt. Reuse run log access and support MP4 seeking.
- **Done when:** Correct artifacts open; cross-attempt and unsafe requests fail; a local MP4 range request succeeds.
- **Needs:** 100, 101.

### Session 103: Capture production decisions

- **Read:** session 92 storage, session 101 status and the design’s Review section.
- **Do:** Save approval or rejection against the exact attempt and reviewed artifact type. Guard writes against stale versions.
- **Done when:** Conflicts preserve the first decision; storyboard approval never approves media or publishes anything.
- **Needs:** 101, 102.

### Session 104: Create linked revision attempts

- **Read:** sessions 92, 95 and 103.
- **Do:** Carry forward authorized inputs into a new attempt with revision notes and parent linkage. Use the same admission checks.
- **Done when:** A revision points to its parent and leaves the original artifacts and decision unchanged.
- **Needs:** 103.

### Session 105: Build the Agents production form

- **Read:** `templates/pages/agents.html`, `static/run.js`, mockup Create section.
- **Do:** Reuse the agent and model pickers. Add all approved production inputs, private references, brand assets and render quality.
- **Done when:** Keyboard users can configure and submit each mode at 390 and 1280 px with visible validation.
- **Needs:** 95, 99.

### Session 106: Build the production review panel

- **Read:** sessions 101–102 APIs and mockup Production history section.
- **Do:** Show history, status, logs, storyboard, video and QA. Label empty, pending and failed outputs distinctly.
- **Done when:** An operator switches attempts, opens artifacts and seeks video at both target widths.
- **Needs:** 102, 105.

### Session 107: Wire decisions and revisions into review

- **Read:** sessions 103–104 APIs and session 106 panel.
- **Do:** Add approval, rejection and revision controls. Bind actions to the selected attempt and expose stale-write errors.
- **Done when:** Each action targets the correct attempt, shows its result, and never triggers publication.
- **Needs:** 104, 106.

### Session 108: Verify the full workflow in isolation

- **Read:** approved evals and session 89–107 handoffs.
- **Do:** Run focused evals and browser checks end to end, including both render qualities, review, revision and restart.
- **Done when:** Approved automated evals pass, manual evidence is recorded, and a neighboring agent still uses the unchanged runner path.
- **Needs:** 107.

## Parked (triage 2026-12-01)

Need a user decision, an unapproved change or a check on real hardware. Promote one to a session when decided.

- **Real-phone checks** (Kanzo ct#3): NYC Explorer touch, map drag vs page scroll, Find nearest permission prompt, returning from Google Maps, Next stop on the train; Interviews and Agents Back button returns focus to its row; segment buttons reach 44px; Today keyboard zoom and the 36px Calendar day cells at 320.
- **Claude login:** the masthead reads "Claude unavailable", so Claude cards and Auto refuse until `claude` is run once to refresh the Keychain login. Nothing tests a real expired token.
- **Mission Control:** click Pause and Stop against a stub hub (sessions 29–30); never against the live hub.
- **Decisions:** do session 23's money experiments and Stage F's tutorial experiments share one record? Does the outreach streak count distinct employers or applications, and do weekends count? Keep session 12's `job` field on bills? Backfill the 29 old rows that have no `applied` entry, and from what source? Do `applied` and `waiting` still mean different things? Add a gig counter for routine.md's gig target? Scope the Next stop card to phones?
- **NYC Explorer:** collapse Around the station filters behind one disclosure on phones (needs new copy); a "Grand Concourse" search alias for 149 St-Hostos; drawing the 5's rush-hour Nereid Av branch; reading the MTA feed licensing page.
- **Performance:** profile deferred rendering of inactive tabs (the dashboard serves about 3 MB of HTML; Interviews, Agents and Money are largest).

## Dropped (triage 2026-12-01)

Findings already fixed or needing no work: motion review 1–3, 5–7 and 11 (fixed in code); 10 (`rollCount` no longer exists); apple-design review 1–6 (fixed); phases review 2, 4, 14, 15, 17 (resolved by sessions 31–33 and 19), 5 (a note), 18–19 (would edit done sessions); 1 and 3 (fixed in this plan's header); session notes for 19–21, 29–30, 34–44 and 45–64 that record behaviour rather than defects; the tile Referer leak (gone since session 58); 149 St-Hostos entrances (now present).
