# Map: Daily unattended job-hunting pipeline

## Destination

The Forge→Scout→Job Reader→CV Adapter pipeline runs a daily unattended scan via macOS cron on free models, dedups against a complete seen+applied floor, and posts a same-day top-5 shortlist to the triggering channel. Promotion (Job Reader + CV Adapter) stays gated on Roosevelt's explicit numbered pick. This effort fixes the system in place; it is not a spec handoff.

## Notes

- Execution override (Roosevelt, 2026-11-18): this effort carries execution into the map. Task tickets implement fixes directly.
- Skills every session consults: wayfinder, grilling, domain-modeling. Research tickets resolve via the research skill on a throwaway `research/<name>` branch, pushed, never merged.
- Money rule: search/ranking free; promotion only on Roosevelt's explicit pick. All four pipeline agents must run on free models or free routers (Roosevelt, 2026-11-18).
- Submission = Roosevelt sends the application himself. Deliverable is a ready-to-send package plus the apply URL. Never auto-apply.
- Two Sigma stays master-only; never in tailored CVs. No AI-tool claims until resume facts support them.
- Workspace isolation: each agent writes only inside its own directory. `.scratch/` is this effort's tracker (local markdown, see `.agents/skills/setup-matt-pocock-skills/issue-tracker-local.md`).
- Root cause of the 2026-11-16 failures: agents ran unpinned on `alibaba-token-plan/auto` (8,192-token limit) with 41–47k-token prompts. Fix is both a free-model pin AND prompt slimming.

## Decisions so far

- (Settled at charting, 2026-11-18) Destination shape: change made in place. Scope: scan→dedup→shortlist→promotion→deliverable plus the data spine; resume content and other departments excluded. Reliability before throughput. Daily cadence, human-gated promotion.
- (Settled at charting, 2026-11-18) Trigger: macOS cron job driving the opencode CLI. Shortlist surface: scan files on disk plus top-5 in the triggering channel. Gmail ingest scoped to 24-hour increments for the daily run.
- [24-hour incremental ingest and applied-detection](issues/04-ingest-24h.md): Gmail ingest is already incremental via a 3-day-overlap watermark; a literal 24h window needs a small optional flag, not a rewrite. `kb.py stats` shows gmail fresh 2026-11-18T18:35:32Z — the 11-16 auth outage appears already repaired; verify before running login. Applied-confirmation detection needs an offline classifier, staged human-confirmed company keys, then a merge into dedup state.
- [Scout source landscape and tooling](issues/05-scout-sources.md): keep ATS public APIs + Built In and prune 49 dead board tokens; add Workday/SmartRecruiters/Workable, USAJOBS (`2210`, NYC), NYC Socrata `kpav-sd4t`. LinkedIn REPLACE; Robert Half, cityjobs, Dice REPAIR. Free stdlib poller with job-ID diffing; Firecrawl discovery-only; Adzuna backup.

## Not yet specified

- Dashboard surfacing of the daily shortlist; revisit once the daily run is stable.
- Scoring calibration: whether 0–100 scores track real interview outcomes; needs a stable daily run to observe.
- Auto-marking listings applied from Gmail confirmations: shape now known (offline classifier → staged company keys → human confirmation → merge by normalized company name), but still waits on the dedup-floor decision in ticket 07.
- Splitting the fleet across different free models per agent (cheap Scout vs Forge); after the pinned model proves stable.
- Source health monitoring / auto-disable of flaky sources: now concrete (prune dead ATS tokens, per-host sequential pacing, Retry-After/backoff, stop on CAPTCHA); graduates after ticket 06 lands.
- Whether free models degrade promotion quality (CV tailoring) versus the paid runs to date.

## Out of scope

- Resume content (`resume/master.md`), including the pending AI-evidence paste: resume facts are a separate effort; not on the route to a reliable daily scan.
- Auto-submitting applications: submission stays manual by standing rule.
- Other workspace departments (IT playbook, learning, dashboard app as a whole).
