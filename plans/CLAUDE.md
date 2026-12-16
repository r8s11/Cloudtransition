# CLAUDE.md — Plans Directory

This file provides guidance to Claude Code when working in the `plans/` directory.

## What This Directory Is

Strategic learning, project, and career roadmap documents. Plans describe **direction over weeks-to-years** — they are intentionally separate from:

- `../TASKS.md` — active task list (what's due now, with statuses)
- `../progress/` — execution logs and progress tracking
- `../goals/` — high-level career goal documents

A "plan" is a study/work curriculum or a multi-month roadmap. A "task" is a single actionable item. Don't conflate them.

## Master Plan

**Phase since 2026-11-18: job search** (Ross contract ended 2026-10-30). The job search, freelance and evening gigs come first ([../routine.md](../routine.md)). Learning serves that search; dated sessions live in [../TASKS.md](../TASKS.md) and are added to Google Calendar from there. Order:

1. **AWS Cloud Practitioner recertification** — Cloud Quest (13 assignments, ~13 h). Mon/Wed/Fri 1:00–2:30 pm through Dec 11; confirm renewal by Dec 12. Hard deadline: expiry Dec 23, 2026.
2. **SC-900 check** — only once AWS is renewed: free practice assessment, two 1-hour blocks on the weakest domains, a retake, then book or park (Dec 14–21). Domains: [sc900-study-plan.md](sc900-study-plan.md).
3. **Entra/Intune troubleshooting case study** — January, after the SC-900 decision. Practice tenant only, never employer data.
4. **Feb 1 – Jul 31, 2027, split slots:** Mon/Wed = [skill-gaps-learning-plan.md](skill-gaps-learning-plan.md) (ends Jun 14); Fri + Saturday DevOps block = [az104-study-plan.md](az104-study-plan.md), exam by Jul 31. AZ-104 is the prerequisite for AZ-401 (Agentic DevOps Engineer Expert); cert path and dates in [../goals/career-goals.yml](../goals/career-goals.yml).
- **Saturday DevOps block (12:00–1:00 pm, after Food Shopping):** through January, automation builds — one manual step from the job search or home lab → small Python/PowerShell tool + tutorial guide. From Feb 1, AZ-104 labs (Azure CLI, Az PowerShell, Bicep).
- **Paused until an offer:** IT Mgmt Playbook, Bogatyr/French, MD-102. The accepted offer is the re-plan trigger.

Superseded, kept as reference:
- [job-search-plan-2026-05.md](job-search-plan-2026-05.md) — the income-track plan that landed the Ross role
- [year-plan-2026-2027.md](year-plan-2026-2027.md) — the SNHU-era spine (school discontinued 2026-05-24)

Capacity check before suggesting new commitments: ~5.5 hr/wk learning (three 90-min weekday sessions + the Saturday build) around ~10 hr/wk of applications, freelance and gigs. Don't propose more.

## Plan Inventory

| File | Purpose |
|---|---|
| `az104-study-plan.md` | **Active Feb 1 – Jul 31, 2027** (Fri + Sat slots). Reactivated 2026-11-27 as the step before AZ-401. |
| `job-search-plan-2026-05.md` | Closed — landed the Ross contract (Jun 2026). Re-open at contract end. |
| `year-plan-2026-2027.md` | Superseded (was master while SNHU was active). Reference. |
| `regeneron-cloud-devops-roadmap_2.md` | Deep curriculum for the Regeneron Lead Cloud DevOps target — 7 phases of books, courses, labs, capstone. Self-paced reference now. |
| `devops-learning-plan.md` | Earlier general DevOps learning plan (predecessor to the Regeneron roadmap). |
| `azure-az204-plan.md` | **Not on disk.** AZ-204 retired 2026-07-31; no longer on the cert path. |
| `sc900-study-plan.md` | Apr 2026 4-week plan. Domains and resources reused for the Dec 2026 practice-assessment check (see Master Plan); the 4-week schedule itself is not active. |
| `skill-gaps-learning-plan.md` | **Active Feb 1 – Jun 14, 2027** (Mon/Wed slots). Missing in-demand skills from Skills → Demand (Workspace, APIs, networking, security ops, SQL, ITIL), with O'Reilly resources and a proof per track. Entra/Intune/AD deepening stays unscheduled. |
| `sql_plan.md` | SQL learning plan. |
| `react_plan.md` | React fundamentals plan. |
| `books-reading-plan.md` | Reading list / sequencing for technical books. |
| `archive/Learning Plan + Russian V2.md` | **Archived 2026-07-15** — Russian track dropped (replacement: **French**, locked 2026-08-10). Kept for reference. |
| `weekly-goals.md` | Weekly goal-setting template. |
| `week1-daily-guide.md` | First-week daily breakdown (likely from the original 20 hr/wk plan). |

## Naming Convention

- `<topic>-plan.md` or `<topic>-roadmap.md`
- Add a year range only when the plan is calendar-bound: `year-plan-2026-2027.md`
- Cert plans use the cert name: `az104-study-plan.md`, `sc900-study-plan.md`
- Avoid generic names like `plan.md` or `study.md`

## When to Create vs. Update vs. Delete

**Create** a new plan only for a genuinely new initiative — a new cert, a new domain, a new multi-month project. Don't churn-create planning docs.

**Update** an existing plan when:
- Scope, pace, or timeline shifts (e.g., re-pacing the Regeneron roadmap from 20 hrs/wk to 5 hrs/wk)
- New context arrives (e.g., starting school changes the calendar)
- A phase completes and the next phase needs detail

**Don't delete** old plans even when superseded. Move them mentally to "reference" status — they capture prior thinking the user may want to revisit. If the user explicitly asks to clean up, ask which to archive vs. delete.

## Working in This Directory

- **Always reference current capacity** (see the capacity check above). Job search comes first; Intune/MD-102 stays paused until an offer.
- **Don't duplicate curriculum content.** The Regeneron roadmap holds the deep book/course/lab lists. The year plan references those by phase number, not by re-listing them. Maintain that separation.
- **Pacing is honest.** The user is job searching full-time and on a debt-paydown phase. Don't propose 20 hr/wk plans — realistic study capacity is the ~5.5 hr/wk above.
- **Plan files describe direction, not deadlines.** Specific deadlines (assignment due dates, cert exam dates) belong in `../TASKS.md` or course-specific trackers under `../College Planning/`.
