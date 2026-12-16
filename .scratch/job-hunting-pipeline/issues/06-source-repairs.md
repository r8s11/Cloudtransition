# Ticket: Repair or replace the broken sources

Status: open
Type: task
Blocked by: 05

## Question

Implement the source fixes using the resolved research in ticket 05: prune the 49 dead Greenhouse/Ashby/Lever board tokens; add Workday (POST `/wday/cxs/{tenant}/{site}/jobs`, robots check), SmartRecruiters, Workable, USAJOBS `/api/Search` (`2210`, NYC, free key, `PositionURI`), NYC Socrata `kpav-sd4t` (`$where` on `business_title`); REPLACE LinkedIn; REPAIR Robert Half URL pattern, cityjobs via Socrata, Dice via `site:dice.com/job-detail/{uuid}` opportunistically. One stdlib-Python poller with `(source, company, job_id)` diffing; Firecrawl discovery-only, Adzuna backup. Pace requests sequentially per host with 200-300 ms gaps, `Retry-After` + jittered backoff, stop on CAPTCHA.

Original question: Implement the source fixes: LinkedIn (returns nothing), Robert Half NYC (404), cityjobs (keyword filter broken), Dice (no citable per-job URLs), using the repair-vs-replace verdicts and new tooling from ticket 05. Every retained source must yield citable per-job URLs. Resolved when a Scout scan runs with all sources healthy or formally replaced.
