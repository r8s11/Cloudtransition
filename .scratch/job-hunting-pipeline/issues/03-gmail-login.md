# Ticket: Repair Gmail ingest auth (interactive login)

Status: open
Type: task (HITL — Roosevelt acts)
Blocked by:

## Question

Context from resolved ticket 04: read-only `python3 kb.py stats` on 2026-11-18 showed gmail fresh at `2026-11-18T18:35:32Z` — the 11-16 auth outage appears already repaired. Verify with `kb.py stats` FIRST; only run the login if ingest is actually broken. If broken, place the Desktop OAuth client JSON at `~/.local-routines/personal-kb/gmail-credentials.json`, run `.kb-venv/bin/python3 ingest_all.py --gmail-login`, approve readonly consent, then re-run ingest and stats.

Original question: Roosevelt runs the interactive Gmail login to repair the ingest auth failure present since ~2026-11-15 (`ingest_all.py --source gmail` fails with GmailError in 0.006s, 0 pages). Forge will hand over the exact command (expected: the kb ingest script's `--gmail-login` flow). Resolved when one manual ingest completes successfully and kb reports fresh mail. Only Roosevelt can do the interactive step.
