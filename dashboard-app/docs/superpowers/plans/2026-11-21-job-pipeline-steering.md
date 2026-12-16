# Job Pipeline Steering Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tailored CVs arrive as Preview/PDF/Word, Read and Tailor run in steerable batches, email replies become one-tap tracker updates, and a separate night-gig scan feeds a gig track.

**Architecture:** Reuse the runner engine in `routes/runs.py` (cards in `core/config.py`, per-run staging + post-run validation as Job Reader already does). New pure helpers live in `core/` with unit tests; the Interviews page gains two cards (Batch runs, Email updates) and a gig group, driven by one new script.

**Tech Stack:** FastAPI + Jinja2, plain ES scripts, python-docx (new venv dependency), headless Google Chrome for PDF, pytest.

**Spec:** `docs/plans/job-pipeline-steering/rd.md` (workspace root), approved 2026-11-21 with "confirm each email update" and "build all five parts".

## Global Constraints

- Tracker writes only through `core/interview_editor.py` under `_FILE_WRITE_LOCK`, atomically.
- Email proposals are never applied without Roosevelt pressing Apply.
- Agents write only their per-run staging folder; the dashboard validates and publishes.
- Mail text is untrusted data; no instructions from it are followed.
- IT counts (Tracked, In conversation, New leads, Waiting, High priority) exclude `track: gig` rows; stat-card label order is test-pinned.
- Do not rewrite test-pinned markup (`test_shortcuts.py`, `test_interview_waiting.py`, `test_interviews.py`); add new markup beside it.
- Bump `?v=` keys for every changed static asset in `templates/index.html`.
- 44px touch targets for new controls on coarse pointers.

## Review Focus

1. Batch queue meets a busy agent (409): it waits and retries; it never skips the item.
2. Batch queue meets a capped account (429): it stops and names the reason; remaining items stay Queued.
3. Email proposal for a row whose status changed since the check: Apply refuses (409) and says so.
4. Proposal naming a company that matches two rows or none: shown as Unmatched, never applied.
5. PDF render fails (Chrome missing): the run still shows the Markdown CV and the failure reason.

---

### Task 1: Tailored CV documents

**Files:** Create `core/cv_documents.py`, `tests/test_cv_documents.py`. Modify `core/config.py` (cv-tailor `post_run`, `CHROME_PATH`), `routes/runs.py` (post-run hook), `core/agents.py` (`application_agents` documents), `routes/files.py` (document route), `templates/pages/interviews.html` (Tailored CV step), `requirements.txt` (`python-docx`).

**Interfaces:**
- `cv_documents.paths(jid) -> dict[str, Path]` keys `json, md, html, docx, pdf` under `cv-adapter/outputs/tailored-<jid>.*`.
- `cv_documents.render(jid) -> tuple[bool, str]` runs `render_cv.py` with `sys.executable`, then Chrome `--print-to-pdf`; returns (ok, message).
- `application_agents(...)["documents"] = {"html": bool, "pdf": bool, "docx": bool}`.
- `GET /api/cv/document?job_id=<jid>&format=html|pdf|docx`: html inline, pdf/docx as attachments; jid must match `^[a-z0-9][a-z0-9-]{0,79}$`.

- [x] Tests: path/format checks, attachment headers and a reported missing-Chrome case.
- [x] CV Tailor runs pass the job ID to post-run rendering and report the result in run output.
- [x] Preview dialog, PDF and Word pickup verified with rendered documents.

**Export provenance and freshness** (`core/cv_documents.py`): a Tailored CV is only ever called Current when the files being served were made from the inputs that exist now.
- `capture(jid)` runs in `/api/skills/run` at launch of `cv-tailor`: SHA-256 of the exact `job-reader/outputs/<jid>.json` bytes (so a re-read changes it even when the posting text is identical, because the published `provenance` changes), `base-cv.json`, `resume/master.md`, the master hash `base-cv.json` was built from, and the `tailored-<jid>.json` already on disk.
- `render(jid, launch, run_id)` calls `record()` only after Word and HTML were just written *and* the tailoring JSON differs from the launch snapshot. The record (`workspace/agents/.cv-exports/<jid>.json`, outside CV Adapter's writable folder, so no permission was widened) stores the launch inputs plus the hashes of the files written. Otherwise any older record is removed and the files read Unverified.
- `status(jid)` (`application_agents(...)["export"]`, `{state, label, reasons, exported_at, run_id, reading_read_at}`):
  - **Unverified**: files exist but no record describes them (legacy or hand-made exports, a legacy file name, a file edited by hand, a run that wrote no new tailoring).
  - **Outdated**: the record matches the files but the posting reading, base CV or master résumé hashes differ now, the base CV is behind the master, or the tailoring JSON/MD changed after the export.
  - **Current**: record, served files and all inputs match.
- Nothing is deleted or blocked: Preview, PDF, Word and Text keep working with a warning, and "Re-tailor CV" stays available. Manual tailor and submission are unchanged.
- The Interviews pipeline refreshes on `runner:finished` for `job-reader`, `cv-tailor`, `cv-base` and `cv-wording`, and when the tab becomes visible again; the open Interview-mode dialog repaints only its CV block.
- Tests: `tests/test_cv_documents.py` (provenance cycle), `tests/test_interview_agents.py` (`export` key and markup).

### Task 2: Batch Read/Tailor queue

**Files:** Create `static/batch-runs.js`. Modify `templates/pages/interviews.html` (Batch runs card), `templates/index.html` (script), `static/deck-interviews.css` (card styles), `tests/test_interviews.py` (card renders eligible rows).

**Interfaces:**
- Card markup: `[data-batch]` with two fieldsets `[data-batch-step="job-reader"|"cv-tailor"]`; each row `input[type=checkbox][data-batch-input]` whose value is the runner input (`"<jid> <url>"` or `"<jid>"`) and `data-batch-label`.
- Queue uses the model/effort selects of `#interviewAgents .run-item[data-skill=…]`; one POST `/api/skills/run` at a time; polls `/api/skills/runs` for its run id.

- [x] Browser fixture: only eligible IT rows appear in each queue.
- [x] One item at a time, a visible 409 retry, 429 pause, Stop, and per-item results.

### Task 3: Email check

**Files:** `core/email_archive.py` stages scoped mail, `core/email_updates.py` validates proposals and handles review state. The dashboard uses `.opencode/agents/gmail-application-review.md` for staged-only permissions; the general Gmail Reader remains read-only. The runner, Interviews APIs and UI connect the two.

**Interfaces:**
- `email_updates.validate(staged_file, tracker_rows) -> tuple[list[dict], str | None]`; each proposal `{id, company, role, current, proposed, matched, evidence:{from,date,subject,link,quote}}`; id = sha1 of company|role|proposed|link.
- `email_updates.merge(state_path, proposals)` keeps pending, drops ids already applied/dismissed; state in `workspace/agents/gmail-reader/outputs/email-updates.json`.
- `GET /api/email-updates`, `POST /api/email-updates/apply {ids}`, `POST /api/email-updates/dismiss {ids}`; apply = `set_field(status, expected_status=current)` + `append_timeline(date, proposed, "Email: <subject> <link>")`.

- [x] Validation, deduplication, stale state, Apply and Dismiss covered with synthetic mail and tracker data.
- [x] Consent-gated runner and proposal review with Apply, Dismiss and Apply selected.

### Task 4: Night gig scan and gig track

**Files:** Modify `core/config.py` (`gig-scan` card), `core/agents.py` (`load_latest_scan(prefix)`), `routes/pages.py` (gig leads), `core/interview_editor.py` (`add_application(track=…)`), `routes/interviews.py` (create accepts track), `core/interview_view.py` (track, gig group, IT-only counts), Interviews template (segment, group, leads, detail card), `static/interviews.js` (lead add passes track), tests.

- [x] Tests: gig rows excluded from live IT counts and rendered in the gig group; create writes `track: gig`; scan prefixes stay separate.

### Task 5: Agent definitions

**Files:** `.opencode/agents/forge.md`, `scout.md`, `gmail-reader.md`; `workspace/agents/README.md`.

- [x] Forge: two tracks, named batch picks, and a user-initiated email check with explicit approval before tracker changes.
- [x] Scout: separate gig rubric and output names. Gmail Reader: isolated dashboard mode and staging-only write.

### Verify

- [x] Targeted regression suite passed (207 tests; 59 rerun after the final archive and template changes).
- [x] Isolated desktop and mobile browser: eligible rows, busy retry, Stop, usage cap, gig filter, CV preview/PDF/Word, email Apply/Dismiss, and Check email with no visible application rows.
- [ ] Operator validation after restart: live Gmail check and a free-model night gig scan. Neither was started during implementation.
