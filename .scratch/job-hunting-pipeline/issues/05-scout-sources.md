# Ticket: Scout source landscape and tooling

Status: resolved
Type: research
Blocked by:

## Question

Which sources and tools should Scout use for daily scans of NYC-metro IT support/desktop/service-desk/sysadmin/EUC roles (secondary: junior cloud/Azure/M365)? Roosevelt, 2026-11-18: fix all current sources (LinkedIn dead, Robert Half NYC 404, cityjobs keyword filter broken, Dice no citable per-job URLs), keep whatever works, and give Scout additional tools. Find 2–3 replacements/additions with citable per-job URLs; assess free tooling (job APIs, ATS boards, RSS, scrapers); judge each broken source repairable vs replaceable. Findings on branch `research/scout-sources`, file `.scratch/job-hunting-pipeline/research/05-scout-sources.md`.

## Answer

Keep Greenhouse/Ashby/Lever and Built In NYC; prune the 49 dead board tokens found on 2026-11-17 rather than adding tools. Add three sources with citable per-job URLs: (1) more ATS public APIs — Workday (POST `/wday/cxs/{tenant}/{site}/jobs`, robots-gated), SmartRecruiters and Workable, all free/no-auth with stable per-job links; (2) USAJOBS GET `/api/Search`, free key, `JobCategoryCode=2210` + `LocationName=New+York,+NY`, 500 rows/page, 10k rows/query, `PositionURI` is citable; (3) NYC Open Data Socrata `kpav-sd4t`, free SoQL `$where` on `business_title`, which supplies the keyword filter cityjobs lacks. Free tooling: one stdlib-Python poller over those APIs with job-ID diffing; Firecrawl stays discovery-only (free 1,000 credits/month, 10 req/min search, 2 concurrent — exceeding returns 429); Adzuna free key (25/min, 250/day) as backup; JobSpy/RSS optional fallbacks, not primary. Broken sources: LinkedIn REPLACE (no read API; guest endpoint lasts ~10 pages/IP and breaches ToS); Robert Half REPAIR via `/us/en/job/{city-state}/{slug}/{req-id}-usen` and re-harvest expired reqs; cityjobs REPAIR via Socrata `kpav-sd4t` + `cityjobs.nyc.gov/job/...` URLs (`?keyword=` is ignored); Dice REPAIR opportunistically via `site:dice.com/job-detail/{uuid}` but prefer ATS. Stay in terms: one sequential pass per host with 200–300 ms gaps (1 s Lever, robots check Workday), identifying User-Agent, cache, ≤10 Firecrawl searches/min with `parsers: []`, `Retry-After` + exponential backoff with jitter (max 2–3 retries), stop on CAPTCHA, prune dead tokens, and diff by `(source, company, job_id)`.

Findings: `.scratch/job-hunting-pipeline/research/05-scout-sources.md` (throwaway branch `research/scout-sources`, commit `da93040`, pushed, no PR).
