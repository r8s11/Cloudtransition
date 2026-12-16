# Ticket: 24-hour incremental ingest and applied-detection

Status: resolved
Type: research
Blocked by:

## Question

How does the kb/Gmail ingest work today, and can it run as a 24-hour incremental step in the daily cron (Roosevelt, 2026-11-18: scope ingest to a single day)? Read the actual scripts (`second-brain/`, `ingest_all.py`, `kb.py`). Determine: date-window support or what small change adds it; how application-confirmation emails can become structured applied-company records for the dedup floor; exactly what the auth repair in ticket 03 requires. Findings on branch `research/ingest-24h`, file `.scratch/job-hunting-pipeline/research/04-ingest-24h.md`.

## Answer

Ingest is `ingest_all.py` → `connectors.py`, with `kb.py`/`kb_store.py` for search and a six-hour launchd job (reported by research; confirm the exact schedule before wiring cron). Gmail is already incremental: `after:{watermark - 3 days}` (`GMAIL_OVERLAP_DAYS = 3`, `connectors.py:54`, query at `:1053`), 12-month first run, checkpointed pages/threads, watermark advanced only after a full window; unchanged Claude files are hash-skipped. A daily cron step can call `.kb-venv/bin/python3 ingest_all.py --source gmail` today and stay small; an explicit one-day window needs only an optional `--gmail-days`/`--after`/`--before` flag setting the checkpoint window and a `before:` bound — leave watermark/resume logic untouched. Confirmation emails are already stored and searchable with subject/URL/date metadata and were mined manually for the applied list, but there is no classifier, structured applied record, or bridge to Scout's proposed `dedup-state.json`; add a conservative offline classifier, stage company keys for human confirmation, then merge by normalized company name. Auth repair is human-only: save the Desktop OAuth client JSON to `~/.local-routines/personal-kb/gmail-credentials.json`, run `.kb-venv/bin/python3 ingest_all.py --gmail-login`, approve readonly scope, then verify with a Gmail ingest and `kb.py stats`. Gmail already reports fresh (`2026-11-18T18:35:32Z`, verified by Forge via read-only `kb.py stats`), so the 2026-11-16 outage appears fixed — verify before acting, do not assume.

Findings: `.scratch/job-hunting-pipeline/research/04-ingest-24h.md` (throwaway branch `research/ingest-24h`, commit `12b2c9f`, pushed, no PR).
