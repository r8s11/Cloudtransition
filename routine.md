# Routine — 2026 (job search: apply, earn, build)

_Last updated: 2026-11-18 (Ross ended; job search reopened)_

**Current context:** Ross contract ended 2026-10-30. Job search is open and full-time: 10 applications a week. Freelance IT work brings in cash meanwhile. One DevOps build and one SalsaSegura.com build a week keep skills and portfolio moving. IT Mgmt Playbook, Bogatyr/French and MD-102 are paused until an offer lands.

> Operational view: [DASHBOARD.md](DASHBOARD.md). Active list: [TASKS.md](TASKS.md). Tracker: [interviews/job-applications.yml](interviews/job-applications.yml).

---

## The working rhythm

| Slot                               | What                           | Notes                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Workday (Mon–Fri, mornings)**    | Job search: 2 applications/day | Pull from the latest leads file ([interviews/job-leads-2026-11.md](interviews/job-leads-2026-11.md)). Top leads get a tailored résumé in `resume/tailored/`; the rest use a standard variant from `resume/2026-10/` ([resume/CLAUDE.md](resume/CLAUDE.md)). [job-autofill](job-autofill/README.md) fills the forms; review before submitting. Log each application in the tracker the same day. Screens booked → prep in `interviews/` that day. |
| **Afternoons (2–3×/week)**         | Freelance income               | Fixed-scope packages first ([freelance/lane-a-services.md](freelance/lane-a-services.md)), hourly gigs second ([freelance/profiles-2026-08.md](freelance/profiles-2026-08.md)). Count cash received and its date, not invoices sent.                                                                                                                                                                                                             |
| **Learning block (Mon/Wed/Fri 1:00–2:30 pm, through Dec 21)** | AWS recert, then SC-900 check | Cloud Quest recertification until renewed (expiry Dec 23), then the SC-900 practice check. Sessions are dated in [TASKS.md](TASKS.md) and on Google Calendar. Freelance afternoons take Tue/Thu meanwhile. |
| **Evening gig search (2×/week)**  | Part-time income alongside main work | Review NYC Craigslist barback, host/server (host, server assistant, food runner, busser), event, and evening support roles in the browser. Apply with the `resume/service-industry/` variant. Aim for 5 viable leads and 3 replies a week; log employer responses and paid shifts separately from full-time applications. |
| **Project block (Sat, 60–90 min)** | SalsaSegura.com                | One shippable change per block in [`../Salsa`](../Salsa). Pick it from [docs/TODO.md](../Salsa/docs/TODO.md) or [docs/ROADMAP.md](../Salsa/docs/ROADMAP.md). Maintenance mode until customer revenue: [plan](docs/plans/2026-11-24-salsasegura-maintenance-mode.md). |
| **DevOps block (Sat, 45–60 min)**  | Automation build               | One manual step from the job search or home lab → small Python/PowerShell tool → tutorial guide. A build, not a course.                                                                                                                                                                                                                                                                                                                          |
| **Weekend (Sun, \~30 min)**        | Money + review                 | Weekly review below, debt check, plan next week's 10 applications. Until cleared: run the [financial stabilization checklist](docs/plans/2026-11-24-financial-stabilization.md). |

**Weekly totals:** ~10 hr job search + freelance as it comes + ~4.5 hr learning block + ~2.5 hr build + 30 min admin.

---

## Weekly Review (~15 min, Sunday)

- [ ] Applications sent this week: count vs 10 in [job-applications.yml](interviews/job-applications.yml)
- [ ] Screens/interviews: any booked → prep scheduled; any rejections → note the stage
- [ ] Leads: enough `new_lead` rows for next week's 10? If not, refresh the leads file
- [ ] Evening gigs: record viable leads, outreach sent, replies, shifts booked, and cash received. If no replies after 2 weeks, try AV/event IT staffing or another venue channel.
- [ ] AWS recertification until renewed: record completed Cloud Quest assignments, next session, and confirmed expiry. Target Dec 12; deadline Dec 23.
- [ ] Freelance: cash received this week (amount + date)
- [ ] Debt: payments on track?
- [ ] [TASKS.md](TASKS.md): check off, refresh; next SalsaSegura and DevOps task picked

---

## Rules

1. **The job search comes first.** Ten applications a week, done in the mornings before anything else.
2. **Same-day tracking.** Every application, screen and rejection goes in the tracker the day it happens.
3. **The screen stage is the known weak point.** Every booked screen gets written prep in `interviews/` before the call.
4. **Freelance is cash, not the career.** Fixed-scope packages over hourly; track money received, not billed.
5. **Builds, not courses.** Every Saturday block produces an artifact: a SalsaSegura change, a tool, a tutorial page.
6. **Debt payments are part of the routine**, not a someday project. Weekly check, automated payments.
7. **Paused lanes stay paused.** Playbook, French and the AI certs (AI-901 → AI-103) wait for an accepted offer; that offer is the re-plan trigger.
8. **Rest is productive.** Zero days are allowed. Hit 10 a week, not 10 a day.

---

## Key Dates Ahead

| Date                    | Event                   | What to do                                                                                                                           |
| ----------------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| **2026-10-30**          | Ross contract ended     | Done. Job search reopened; `resume/master.md` already shows Jun 2026 – Oct 2026                                                      |
| **2026-11-30**          | Month-end check         | Applications vs \~40 target; screen and interview counts; if screens but no second rounds, rework interview prep before sending more |
| **2026-12-12**          | AWS renewal target      | Finish enrolled Cloud Quest and verify the new expiry in the AWS Certification Account                                               |
| **2026-12-23**          | AWS certification expiry | Deadline from AWS; check the renewal status and do not wait until deadline day                                                       |
| **Mid-Dec → early Jan** | Holiday hiring slowdown | Keep 10/week; move spare hours into freelance, and the Saturday builds                                                               |
| **2027-02-01**          | Learning slots split    | Mon/Wed → [skill-gaps plan](plans/skill-gaps-learning-plan.md) (to Jun 14); Fri + Saturday DevOps block → [AZ-104](plans/az104-study-plan.md). Rewrite the learning-block row above |
| **2027-07-31**          | AZ-104 exam deadline    | Prerequisite for AZ-401 (Agentic DevOps Engineer Expert). Cert path: [goals/career-goals.yml](goals/career-goals.yml)                |
| **Offer accepted**      | Re-plan trigger         | Rewrite this routine; unpause Playbook / AI certs as the new job dictates; close out the tracker                                     |
