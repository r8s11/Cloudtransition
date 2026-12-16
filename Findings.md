
## 2026-12-01 · Triage

All entries up to this date were triaged into [dashboard-app/docs/plans/phases.md](dashboard-app/docs/plans/phases.md). The originals are in [findings-archive-2026-12-01.md](dashboard-app/docs/plans/findings-archive-2026-12-01.md) (this file is not tracked in git).

- Added sessions 66–68 (Stage B), 69–71 (Stage C), 72 (Stage G), 78 (Stage H), 76–77 (Stage I), 79–81 (Stage K) and 73–75 (new Stage L: touch and pointer conformance).
- Fixed the plan header: sessions 16–18 wording and the screenshot script path.
- Parked: real-phone checks, the expired Claude login, Mission Control stub-hub clicks, seven product decisions, four NYC Explorer ideas and inactive-tab profiling.
- Dropped as fixed or informational: most motion and apple-design items, resolved review items and session notes.

## 2026-12-04 · Dashboard plan review and session 89 intake

- **NYC Explorer · verification pending:** Session 48 did not check the itinerary when browser storage is blocked. Recheck that adding a stop has a clear outcome without marking stations visited. Source: [session 48](dashboard-app/docs/plans/phases.md#session-48-build-one-days-itinerary). This is an unverified case, not a confirmed defect.
- **Motion Director · review pending:** The eval linter passed (9 cases); the mockup has not been verified in a browser. Check keyboard access and layout at 390 px and 1280 px before approving the evals. Source: [evals D1–D2](dashboard-app/docs/plans/motion-director-design.eval.md#design). Session 89 is saved; no implementation started.

## 2026-12-04 · Session 89 (Motion Director baseline, read-only)

- **Renderer output paths are fixed:** `scripts/render.mjs` writes `out/<Video>-<ratio>.mp4` and `stills/…` with no `--out`; sessions 92/97 must copy artifacts into the attempt directory or extend the script. Evidence: `marketing/Salsasegura/video/motion-system/scripts/render.mjs:15-19,78-84`. Disposition: design gap for a later session; no code changed.
- **No preview-resolution override:** preview vs final must be implemented by the caller (composition/props or a new flag); the script only exposes `--props`. Evidence: `scripts/render.mjs:20-22`. Disposition: requirement for session 97.
- **Renderer verified without a provider:** `stills MotionSalsa 9x16 1` produced `stills/MotionSalsa-9x16-1.png` in 13 s using the project-local headless shell. No model call. Disposition: applied in session 89.
- **No automated checks run:** read-only session, no source edits; pytest not applicable.

## 2026-12-04 · Session 90 (Motion Director input contract)

- **Applied:** `core/motion_director.py` validates mode, brief, template/city ids, paired ordered dates, duration 5–60 s, ratio, and preview/final by mode; `tests/test_motion_director.py` 11 passed. No route wiring yet; session 95 binds it before launch.
- **Deferred to session 91:** template-specific allowable timing and resolution of template/city/asset ids against the server catalogue.
- **Deferred to session 93:** reference upload staging and file checks; session 90 only bounds the id lists.

## 2026-12-04 · Session 91 (Motion Director catalogue)

- **Applied:** `core/motion_catalogue.py` holds 5 templates, 2 dated cities (NYC/Boston from 2026-12-04) and 5 approved assets; `validate_production` resolves them and enforces city policy, template duration ranges, the dated-city window and asset approval. `tests/test_motion_director.py` 17 passed.
- **Deferred to session 92:** persisting the resolved production and attempt records; no storage or route wiring yet.
- **Note:** catalogue composition ids match `src/content/videos.ts` (`BrandFilm`, `BrandIntro`, `FindYourNight`, `CityNYC`, `CityBoston`, `LogoSignature`); renderer still needs an output-dir/preview-resolution path (session 89 finding).

## 2026-12-05 · Session 92 (Motion Director attempt storage)

- **Applied:** `core/motion_store.py` writes private production/attempt JSON under `workspace/agents/motion-director/productions/`; exclusive attempt creation, append-only production links, revision carry-forward with a required note. `tests/test_motion_store.py` 6 passed.
- **Deferred to session 93:** staging reference uploads inside an attempt directory and enforcing media/file checks.
- **Note:** run links are stored as the existing dashboard run id; no route or UI reads these records yet (session 95).

## 2026-12-05 — Cloudtransition session 93 (Stage private reference uploads)

Scope: Motion Director attempt uploads (dashboard-app). Implemented `core/motion_uploads.py` + `routes/motion.py`, 8 boundary tests in `tests/test_motion_director.py`.

- Applied in session 93 — `core/motion_uploads.py:stage_upload` stages one bounded reference under the attempt dir (`productions/<pid>/attempts/<aid>/uploads/<upload id>/<name>`); magic-byte media type (png/jpeg/gif/webp), extension must match, ≤8 MiB, empty bytes rejected, basename-only name (`[A-Za-z0-9._-]+`, rejects `../`, `.`, `..`). Target resolved against the attempt dir and every ancestor symlink-checked. Proof: `tests/test_motion_director.py` 8 boundary tests green (24 total in file).
- Applied in session 93 — `routes/motion.py:POST /api/motion-director/uploads` accepts multipart `production_id`,`attempt_id`,`file` behind the `X-Requested-With` CSRF header (403 without it). Verified live via TestClient: 403 no-CSRF, 400 "No file field" on malformed body. Proof: manual TestClient run 2026-12-05.
- Observation (not a defect) — `python-multipart` is not installed and cannot be added offline (no network; root disk 100% full, 179M free). A stdlib multipart reader was used instead of FastAPI `UploadFile`. If network/disk returns, switching to `UploadFile` is optional cleanup. Evidence: `routes/motion.py:_parse_multipart_file`.
- Observation (not a defect) — On this FastAPI version, `include_router` wraps routers in `_IncludedRouter` objects with no top-level `.path`, so grepping `app.app.routes` for a path string does not find a route. Use `TestClient` or inspect `router.routes` to confirm registration. Proof: route confirmed live via TestClient despite empty `.path` grep.
- Skipped / not run this session — No UI/screenshots (this is a storage+route session; the form wiring and review panel are later sessions 94–105). No `check.sh` (would re-run the full suite and the known-failing files below).
- Pre-existing failures (unrelated to session 93, NOT touched) — Full suite: 55 failed / 888 passed / 1 skipped. Confirmed pre-existing by re-running with the motion router disabled: the same tests fail identically (`KeyError: 'runs'`, `assert 404 == 400`). Files: `tests/test_runs_ledger.py` (9, `KeyError: 'runs'`), `tests/test_run_engine.py` (`test_money_path_requires_ideas_and_fills_prompt`, 404!=400), `tests/test_interview_agents.py` (runner input validation, 404!=400), `tests/test_resume_export.py` (`test_real_pipeline_counts_pages`, Google Chrome exit -6, environment). These belong to runs/ledger and interview-agent infrastructure, not the Motion Director upload path. Needs a separate fix session.

## 2026-12-05 — Cloudtransition session 94 (Register the scoped Motion Director runner)

Scope: Motion Director runner registration (dashboard-app). Implemented `.opencode/agents/motion-director.md`, the `motion-director` SKILL_RUNNERS entry, and `tests/test_motion_runner.py` (6 tests).

- Applied in session 94 — Scoped definition `.opencode/agents/motion-director.md`: deny-all, then allow `read workspace/agents/motion-director/**` and `edit workspace/agents/motion-director/productions/*/attempts/*`. Denies shell (renderer) and shared source writes. Registered in `config.SKILL_RUNNERS["motion-director"]` as `kind: "opencode-agent"`, `providers: ["opencode","claude"]`, a Claude `permissions` allowlist, and `policy` probes. Proof: `tests/test_motion_runner.py` 6 passed (picker gate, policy satisfaction, renderer/shared-source denials, attempt-only allows, loosened/mismatched definition refusal).
- Observation (not a defect) — `permissions.allow` uses static paths (`Edit(workspace/agents/motion-director/productions/**)`) rather than `{staging}`. No `post_run` is wired yet (that is session 95), so an empty `{staging}` would substitute to `Edit(/**)` and over-permit. When session 95 binds the run to its attempt, it can switch to `{staging}` for tighter per-attempt scoping. Evidence: `core/config.py` motion-director entry.
- Observation (not a defect) — The "picker lists allowed models" half of the Done-when is enforced server-side by `_card_allows_provider` (tested) and client-side by `static/run.js` filtering `s.providers` (not unit-tested; JS). The server gate is the enforceable truth.
- Skipped / not run — No live OpenCode verification (would need `opencode` installed and a resolved agent; the `check_resolved_agent` path is tested with synthetic resolved entries instead). No route/form wiring (session 95). No `check.sh`.
- Pre-existing failures (unrelated to session 94, NOT touched) — `tests/test_agents_runner.py` 17 failed / 28 passed even with the motion-director entry removed from config (confirmed by disabling it and re-running). The failures are `{"detail":"Not Found"}` / `assert 404 == 200` on `/api/skills/run`, i.e. route-not-found in the test client, present before this session. Also still failing from session 93: `tests/test_runs_ledger.py`, `tests/test_run_engine.py`, `tests/test_interview_agents.py`, `tests/test_resume_export.py`. Needs a separate fix session. Note: root disk was full mid-session (`database or disk is full`); freed to 2.6G before tests ran.

## 2026-12-05 — Cloudtransition session 95 (Validate and admit runs through the existing API)

Scope: Motion Director run admission (dashboard-app). Implemented `POST /api/motion-director/productions`, an optional `RunRequest.run_id`, the card input/prompt switch to the attempt ref, and `tests/test_motion_admission.py` (4 tests).

- Applied in session 95 — Admission endpoint `routes/motion.py:api_motion_production`: `validate_production` (invalid → 400, no process), file-sharing consent gate (references + no consent → 403, no process), create immutable production+attempt (`core/motion_store.py`), then `run_routes.api_skill_run(skill="motion-director", model, input="<pid>/attempts/<aid>", run_id)`. Model validation, provider gate and single-flight duplicate admission come from `api_skill_run`. Proof: `tests/test_motion_admission.py` 4 passed.
- Applied in session 95 — `RunRequest.run_id: str | None` + `run_id = req.run_id or uuid4().hex` in `api_skill_run`, so the attempt record and its run share one provenance id. Card `input_pattern` is now `^[a-f0-9]{32}/attempts/[a-f0-9]{32}$`; the prompt reads `workspace/agents/motion-director/productions/{input}/`.
- Observation (not a defect) — A duplicate submit creates one extra attempt record whose run never started (the process gate still holds; `api_skill_run` returns 409 before starting a second worker). Per the design, incomplete attempts stay in history and show as not-started. Cleanup/rollback of the orphan is intentionally not done (attempt records are immutable). Evidence: `tests/test_motion_admission.py::test_duplicate_admission_starts_no_second_process`.
- Shortcut — Upload staging (session 93) is not re-wired here: `references` in the payload are upload ids and the consent gate only checks their presence. Which attempt the staged files live in is resolved when the upload/intake flow is wired (later session). `file_sharing_consent` therefore gates the presence of references, not the byte transfer itself.
- Skipped / not run — No live model run (worker stubbed in tests). No `check.sh`. No form/UI wiring (later session).
- Pre-existing failures (unrelated, NOT touched) — `tests/test_run_engine.py::test_money_path_requires_ideas_and_fills_prompt` (404), `tests/test_agents_runner.py` (17, 404 on `/api/skills/run` in TestClient), plus session 93's `test_runs_ledger.py`, `test_interview_agents.py`, `test_resume_export.py`. Confirmed unchanged: run-path regression = 44 passed / 1 pre-existing failure. Needs a separate fix session.
