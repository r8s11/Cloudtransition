# Dashboard brainstorming

Idea archive for the dashboard. Approved additions have numbered sessions in the build plan; ideas marked “Maybe” remain parked.

For build order and current status, see [phases.md](phases.md). Older entries below describe the dashboard when the ideas were proposed.

## Approved additions: career, income and task recovery (sessions 19–24)

1. **Keep the résumé I actually sent.** Interview mode can open a tailored export, but a later tailoring run can replace that file. When recording an application, offer to keep a private, read-only copy of the PDF or Word file the user says they sent. In Interview mode, label it **Sent version**, alongside **Latest draft**. If no file was selected, say “Not recorded”; never infer submission from a download. **First pick:** once the file is overwritten, the timeline alone cannot recover it.

2. **Catch a missed follow-up, not just a late one.** Interviews already flags overdue dated steps. Add a weekly filter for open conversations with *no* dated next step: for example, a recruiter screen recorded on Tuesday with no plan for Wednesday. Let the user set a date or leave it undated. Exclude closed rows and never send a reminder to the recruiter.

3. **Turn a skill gap into interview evidence.** Skill Gaps identifies what to learn; Today provides practice questions. Let the user attach one concrete example to a skill: a lab write-up, a project, or a short account of what they fixed. Surface that example beside a matching requirement in Interview mode. Keep “practised in a lab” distinct from “used at work”; attaching evidence must not silently change the résumé.

   **LinkedIn post generator (session 22).** Turn one user-selected, public-safe project note or lab result into an editable first-person post. Show what was tried, what happened and what someone else could learn. Copy the draft for manual posting; no LinkedIn login, scheduling or publishing.

4. **Test a money idea against a real buyer.** The money-path runner ranks ideas. Give its winner a small experiment: one offer, one audience, a price to test, and a review date. At review, record what happened—no reply, conversation, or payment—before deciding to repeat or drop it. A conversation is evidence of interest, not revenue. No automatic outreach or payment integration.

5. **Undo one mistaken triage move.** Triage already reports where an Inbox item went. Offer **Undo this move** for a filed item, removing the priority marker only if triage added it. Restore it only when the filed line still matches the recorded result; if someone edited it afterward, show the difference instead. Never roll back the entire `TASKS.md` file to recover one checkbox.

## Approved: connect learning to publishing (sessions 25–28)

The Run tab already offers `youtube-summary` (`core/config.py`), and its output dialog opens the saved result (`static/run.js`). Session 22 plans a LinkedIn draft from a note. The missing piece between them is the user's experiment: what the tutorial claimed, what the user actually tried, and what happened. A summary alone is not evidence of a result.

- **25 · Start an experiment from a tutorial.** Carry the source URL and a selected takeaway into one local note. Record the prompt or skill tried and the observed result separately. Failed experiments count. Keep raw prompts private unless the user selects text for sharing.
- **26 · Draft from the result, not the tutorial.** Hand a reviewed excerpt to the session 22 composer. Offer a LinkedIn post or a short video script with an original opening, one demonstration and one takeaway. A TikTok or Instagram reference can illustrate a hook's structure without copying its opening line or footage. Treat 45 seconds as a production target, not a performance guarantee.
- **27 · Resume the loop on Today.** Show one next action for the current experiment: try it, draft it, or record the published link. Skip without penalty. Copying a draft never marks it published.
- **28 · Learn from posts that actually went out.** Compare manually recorded outcomes by topic and format. Distinguish views, useful replies, sponsorship inquiries and paid collaborations; missing counts are unknown. A million-view reference, 10k followers and six months are hypotheses, not requirements or promises.

## From the "AI Agent OS" mega prompt (2026-11-29)

Kept: the items that fit a single-user, file-backed dashboard. The multi-member SaaS parts (Skool login, webhooks, Postgres, row-level security, hosting, Thumbnail Studio, product suite, Bot City, Next.js rewrite) were dropped.

### Worth adding

1. **Command palette (⌘K).** Jump to tabs, `SKILL_RUNNERS` cards, Reader files and Brain queries. `static/app.js` has no palette today.
2. **Stop all runs.** One endpoint plus a masthead button that cancels every entry in `_RUNS`. Today only per-run cancel (`POST /api/skills/runs/{id}/cancel`) and Kill batch run exist.
3. **Connections page.** Shows which keys the server process can see (OpenRouter, TypeSafe/Jev, Claude, Codex auth), last 4 characters only, with a Test button that reports pass or fail. Keys stay in `.env` and Keychain; no new vault.
4. **Auto engine pick with a one-line reason.** An "Auto" model choice that picks by job type and uses the account with room left (from `core/ai_usage.py`), for example "Claude at 92%, using Codex".
5. **Runs ledger.** A Runs view built from `runs.log`: engine, duration, exit code, output link, and cost when OpenRouter reports it. Survives restarts, unlike the 50 in-memory runs.
6. **Outreach streak and 100-day grid.** Daily applications and outreach against the target in `routine.md`, with a streak and a grid, read from tracker data already written.
7. **Subscriptions overlap.** Tag AI and app bills in `finance/tracker.yml`, show the monthly total on Money, and flag overlapping plans.
8. **Security headers and an attack test file.** Global `frame-ancestors 'none'`, `nosniff` and referrer policy (today CSP exists only on file routes). `tests/test_attacks.py` covering path traversal on `/api/file`, missing CSRF header on every POST, privacy-flagged paths, and script text in a capture.

### Maybe

- **Approvals inbox.** One queue for Email updates proposals, Base CV `needs_confirmation`, and paid-run confirmations. Only worth it once more flows send or spend.
- **"Remember this" on run output.** Sends a run result to `/api/brain/remember` by hand. No automatic write-back.
- **One check script.** pytest, a secret scan and 390/1280 screenshots in one command. There is no pre-commit hook in the repo today.

## Job search and résumé workflow (2026-11-29)

1. **Triage checks learning programs.** When Triage inbox (`scripts/triage_jev.py`) files a task, compare it against learning programs and anything related to them: the `### AWS recertification` and `### Job-search skills` sections of `TASKS.md`, `LEARNING.md`, and the skill-gaps learning plan. If the task belongs to one of those, file it there and raise its priority. Today triage sends only the item text and section headings.
2. **ATS check before submitting.** After CV Adapter writes a résumé and before any submission, run an ATS pass: parseable layout, standard section headings, a text layer in the PDF, and coverage of the posting's keywords. Block the submission step until it passes or the user overrides. CV Adapter already builds a `keyword_map` and must not promise a numeric ATS score; the `resume-ats-optimizer` skill exists.
3. **Page limit: two pages at most, ideally one.** Base CV apply already asks for confirmation over two pages. Add a one-page target: report when a résumé runs past one page and suggest what to cut.
4. **150-word pitch in interview prep.** A strong pitch of about 150 words for each application, built from the Job Reader output and the tailored résumé. Show it in Interview mode and on the prep sheet.
5. **Three tough interview questions on Today.** When résumé writing finishes, put three hard, job-specific questions on the Today workspace for the user to answer. This must not block or pause the rest of the workflow.
6. **Standard weekly work-search export.** The weekly review activity follows one format and exports a CSV with these columns, as used on 2026-11-21:

   `Date of Activity,Type of Activity,Activity Description,Position applied for,Business / Employer name and address,Result of contact`

   Dates are `MM/DD/YYYY`. Source: the Career tab's Weekly work-search report (`core/work_search.py`), which already holds these fields.

## Fastest path to money (2026-11-29)

A runner card or one-off analysis that answers the prompt below. Its inputs: the workspace record (skills inventory, résumé, `freelance/monetization-plan.md`, the Monetization section of `TASKS.md`) and the user's list of ideas. The prompt is saved verbatim; `[your ideas]` must be filled in before a run.

> “What’s the fastest path to money for ME… with what I ALREADY have?"
>
> List every skill I’ve built, problem I’ve solved, and audience I can reach without paying for ads based on everything you know about me.
>
> For each idea I’m considering, tell me the assumption most likely to be wrong, what the first 90 days actually look like, and what kind of person quits this and why: [your ideas].
>
> Score each idea on whether I can get a paying customer in 30 days, I’d still want to do it in year 3, it uses what I already have, and the failure is recoverable… then tell me which wins.
