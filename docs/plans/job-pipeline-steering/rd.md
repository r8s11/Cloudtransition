# Job pipeline steering: night gigs, batch runs, CV pickup, email updates

Status: **implemented in the workspace** (2026-11-21). Deployment to the running dashboard is separate.
Related: [core-windows-site](../core-windows-site/rd.md) (Interviews is the pilot
for the core-and-windows stage; this work supplies its workflow).

## Intent

The main goal stays a daytime IT job, found by the existing pipeline:
Scout → review → Job Reader → CV Adapter → apply. Roosevelt also wants
night and weekend gigs (hospitality: barback, host, server assistant, and
similar) for bridge income. He works the pipeline in batches: promote several
leads, read them, then tailor them. He wants to choose which applications go
to each step, watch them progress, and collect each tailored CV as PDF and Word.
He also wants the pipeline to check his email for replies (confirmations,
rejections, interview invites) and update the matching applications.

## Goals

1. Scout also finds night and weekend gigs, kept separate from the IT ranking.
2. From Interviews, select several applications and queue Read posting or Tailor CV
   for all of them; see each one's progress; stop the queue at any time.
3. Every finished tailoring produces a formatted preview, a PDF and a Word file,
   each opened or downloaded from the application's row.
4. Forge knows both tracks and reports them separately.
5. An email check finds replies about tracked applications and turns each into
   a proposed tracker update that Roosevelt applies with one tap (or several at once).

## Non-goals

- No automatic submission. Roosevelt still sends every application himself.
- No unattended paid work. A queue runs only what he ticked, on the model he picked.
- Gigs do not get an IT-tailored CV. Read and Tailor stay IT-track steps.
- No new job sources behind logins or paywalls.

## Anti-goals

- Gig listings crowd out IT leads in the IT shortlist or the IT counts.
- A queue silently skips, repeats or reorders an application.
- A tailored CV contains anything not in `resume/master.md` (existing CV Adapter rule).
- An email changes an application's status without Roosevelt seeing the evidence,
  or matches the wrong company or role.

## Facts found (2026-11-21)

- Scout's runner (`dashboard-app/core/config.py` → `scout-scan`) asks the Scout
  agent to search and score in one LLM run. Scout's memory shows it excludes
  part-time listings, and evening/weekend roles score low (Relativity
  "Technical Support Specialist – Evening" 62, Replit "Support Engineer (NYC,
  Weekend Shift)" 65; neither surfaced).
- The tracker already notes a "service-industry / survival stream" (barback at
  Marriott Marquis and Manhatta/USHG, Chipotle, Starbucks, Eataly host) only as a
  YAML comment at the bottom of `interviews/job-applications.yml`.
- Read posting / Tailor CV buttons only prefill one runner card (`data-agent-fill`);
  the server allows one run per agent at a time (409 otherwise).
- Dashboard CV Adapter runs write `tailored-<job id>.json` and `.md` only. The
  Word/PDF files for CAIS, NYC DSS and Stable Rock came from manual runs of
  `workspace/agents/cv-adapter/scripts/render_cv.py` (tailored JSON + base JSON →
  `.docx` + print `.html`; Chrome prints the PDF).
- `/api/file` serves text formats only (md, json, html, …), not `.docx` or `.pdf`.
- `python-docx` is installed for the system `python3`, not the dashboard venv.
- Gmail is ingested read-only into `kb.sqlite` (`ingest_all.py`). Gmail Reader
  (`.opencode/agents/gmail-reader.md`) searches it with `kb.py`, never writes files,
  and is Forge's subagent. Forge's rule today: status changes are proposed as a
  confirmation link and saved by Roosevelt with **Save status** on Today; Forge
  never writes the tracker. Status writes go through `POST /api/interviews/field`.
- Forge's memory (2026-11-20) shows a manual email status check that found
  7 confirmations and 1 rejection but had no write path.

## Approaches considered

### Night gigs in Scout

| Option | Trade-off |
|---|---|
| **A. Separate "Gig scan" runner (recommended)** | Own button, own output `gig-scan-<date>.json`, own rubric. IT scan untouched. One more card to run. |
| B. Second track inside the IT scan | One button, but one long LLM run covers two unrelated searches and mixes two scoring rubrics. |

### Batch queue

| Option | Trade-off |
|---|---|
| **A. Queue in the browser (recommended)** | Small: reuses `POST /api/skills/run` one item at a time. The queue is lost if the page reloads mid-batch; the run in progress still finishes. |
| B. Queue on the server | Survives reloads and can run while the tab is closed, but needs new storage, endpoints and cancel semantics. |

### Tailored CV documents

| Option | Trade-off |
|---|---|
| **A. Render after the run (recommended)** | Like Job Reader's post-run step: when a `cv-tailor` run finishes, the dashboard runs `render_cv.py`, then headless Chrome prints the PDF. Deterministic, no extra model cost. |
| B. Ask CV Adapter to produce the files | The agent would need shell access, which its rules deny. |

### Email check

| Option | Trade-off |
|---|---|
| **A. Gmail Reader run with a staged proposals file (recommended)** | Same pattern as Job Reader: the agent may write only a per-run staging file; the dashboard validates each proposal against the tracker and shows it with its evidence. Uses a model per check. |
| B. Deterministic keyword rules over `kb.sqlite` | Free and fast, but keyword matching misreads replies ("we received your application" vs "we are not moving forward" phrased many ways). Workspace rules point such checks to a typed question (`typesafe-ai` skill), which needs Roosevelt's permission and a budget for live calls. |
| C. Apply changes automatically | Fastest, but conflicts with the standing rule that Roosevelt confirms every status change. Could later apply only to unambiguous cases if he asks. |

## Design (recommended options)

### 1. Gig scan

- New runner card `gig-scan` ("Run gig scan"), same Scout agent and permissions,
  prompt scoped to: NYC, evening/overnight/weekend shifts, entry hospitality roles
  that need no bartending experience (barback, host, server assistant, food runner,
  busser, front desk night shift), plus IT evening/weekend shift roles.
- Output `workspace/agents/scout/outputs/gig-scan-<date>.{json,md}` with each
  listing's `track: "gig"`, shift (evening/overnight/weekend), pay as posted and
  a commute note. Score 0–100 on: hours fit beside a day job, entry-level fit,
  pay, location. No pay floor (Roosevelt left it open).
- Public fetch check: Poached exposed posting links (including out-of-market listings, so verify location); USHG exposed its public hourly careers link; Culinary Agents exposed the NYC search metadata but not posting text through the static reader. Scout skips listings it cannot verify.
- Scout's memory records gig searches as their own entries.

### 2. Gigs in the tracker and on Interviews

- Gig applications live in `active_applications` with `track: gig`
  (absent = IT). The Interviews schema accepts the field; existing rows are unchanged.
- Interviews gets a "Night gigs" segment and a "Gig leads" list beside Scout's IT leads.
- IT counts (Tracked, In conversation, New leads, Waiting) count IT rows only;
  gigs show their own count.
- The YAML comment's service-industry list stays as is; Roosevelt can promote
  any of them into real rows later.

### 3. Batch queue on Interviews

- Each application row gets a checkbox (44px touch target).
- A toolbar appears with a selection: "Read postings (n)" and "Tailor CVs (n)",
  enabled only for rows at that step (has URL and no reading / has reading and
  no tailored CV). Rows not ready are named, not silently dropped.
- The queue runs one item at a time through the existing run endpoint, on the
  model chosen in that runner card. Each row shows Queued / Running / Done /
  Failed. Stop finishes the current run and cancels the rest.
- Account models (ChatGPT/Claude) still pass the existing usage gate per item; a
  capped account stops the queue with the reason shown.

### 4. Tailored CV pickup

- New `post_run: "cv-documents"` for `cv-tailor`: after a successful run, render
  `Roosevelt-Segura-<Company>-<Role>.docx` and `.html` with `render_cv.py`, then
  print `.pdf` with headless Chrome. Failures are shown on the row; the `.md`
  remains available.
- New download route for files under `workspace/agents/cv-adapter/outputs/` only,
  `.pdf` and `.docx` only, sent as attachments.
- The row's "Tailored CV" step shows Preview (the formatted HTML in the output
  dialog), PDF and Word.
- Existing CAIS, NYC DSS and Stable Rock files appear too when their job ids match.

### 5. Forge

- `forge.md`: two tracks. IT remains the priority; gigs are a separate,
  lower-priority track. Batch promotion is allowed when Roosevelt names the jobs.
- Forge reports the two tracks separately.

### 6. Email check and application updates

- After Apply and during Waiting, Forge points to **Interviews → Email updates → Check email**. Pick an OpenCode model in the runner card and confirm sending candidate excerpts to that model. Neither Forge nor the dashboard launches a check unattended.
- The dashboard searches the local read-only Gmail archive for company names and recruiter contacts for open IT and gig rows. First check looks back 30 days; subsequent checks overlap the last successful run by a day. If the Gmail archive is over 12 hours old, refresh Gmail only before searching.
- The dashboard stages bounded excerpts. The scoped Gmail Reader sees only the staging input and can only write `workspace/agents/gmail-reader/staging/<run id>/proposals.json`. It cannot read Gmail directly, access the tracker, open links, use the shell, or send or modify mail.
- The dashboard validates that the evidence occurs in the staged excerpt, the proposed status is known, and the company and role match exactly one tracker row. Unknown or ambiguous rows appear as **Unmatched email**, with no Apply action.
- **Apply** or **Apply selected** rechecks the expected status and atomically writes status and the Gmail-linked timeline event through the tracker editor. **Dismiss** only removes the proposal from review. The other tracker fields and the mailbox stay unchanged.

## Build order

1. Tailored CV documents + download route (smallest, immediately useful).
2. Batch queue for Read and Tailor.
3. Email check with proposals and Apply.
4. Gig scan card, `track: gig`, Interviews segment and counts.
5. Forge, Scout and Gmail Reader definition updates.
6. Later: the core-windows stage for Interviews with these steps as windows.

## Verification

- Unit tests: download route allowlist (path, extension), post-run rendering with a
  fixture tailored JSON, `track` parsing and counts, proposal validation (exact
  match, unknown status, duplicate rows, unmatched mail).
- Browser (isolated server, fixture tracker copy): queue three rows, stop after the
  first, confirm states; open preview, download PDF and Word; apply one email
  proposal and dismiss another.
- The isolated browser exercised a busy-agent retry, a queue stop, an account cap, CV preview/downloads, the gig filter, and email Apply/Dismiss against fixture data. Live Gmail and a model-backed gig scan require an operator-initiated check; neither was run.
