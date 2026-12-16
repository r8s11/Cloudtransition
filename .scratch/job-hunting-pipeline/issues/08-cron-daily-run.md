# Ticket: Daily cron wrapper and schedule

Status: open
Type: task
Blocked by: 01, 04

## Question

Context from resolved ticket 04: ingest is **already incremental** (watermark, 3-day overlap) and a six-hour launchd job is reported for Gmail; verify the actual launchd schedule before wiring anything. The daily cron may only need to trigger the Scout scan plus top-5 shortlist. A literal one-day window needs a small optional `--gmail-days`/`--after`/`--before` flag — do not rewrite or reset the watermark. Ingest auth is ticket 03 (verify-first).

Original question: What exact wrapper script and crontab entry run the daily pipeline on macOS: 24-hour Gmail ingest (ticket 04), then a free Scout scan, then a top-5 shortlist posted to the triggering channel with scan files on disk? Depends on the pinned free model (01) and the ingest mechanics (04). Must define log locations, failure surfacing, and a missed-day policy. Promotion never auto-fires from this job — it only produces the shortlist.
