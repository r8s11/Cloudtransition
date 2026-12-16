# Recruiter demand report — 2026-11-27

What recruiters are contacting Roosevelt about, and what US IT employers are hiring for overall.

## Part 1 — Roosevelt's inbox (Oct 1 – Nov 21, 2026)

Source: two keyword searches over Gmail in `kb.sqlite` (`kb.py search`). A sample, not a full count. Gmail sync failed on auth after 2026-11-21, so the last 6 days are missing. Original emails not opened; pay not checked.

| Role type | Examples (date) | Pattern |
|---|---|---|
| Desktop / deskside support | Deskside Support/PC Engineer, Melville NY (11-09, Dice, "urgent"); Desktop Technician II (10-23, Software Resources); Sr Desktop Support Tech, VA Tax (10-20, 100% onsite) | Most common. Onsite, often urgent |
| AV / conferencing | AV Technician, onsite NY, W2 contract (11-20); AV with Zoom/Teams, NYC onsite (11-18) | Rising in November; Zoom/Teams room skills |
| IT specialist / generalist | Expert IT Specialist, NYC (10-22); IT Specialist at Melio/Xero (11-20, reply to application) | Generalist support |
| Infrastructure / network | Sr Infrastructure Engineer (10-14); Sr Network Engineer, Bethpage NY, W2 (10-16) | Senior; fewer |
| Real interview | Compass Pathways, IT Support Engineer — scheduled and confirmed (11-03 to 11-05) | Live lead |

Signals: almost all onsite (NYC / Long Island); mostly W2 contracts through staffing firms (Dice, Infojini, Software Resources), not direct hires.

## Part 2 — US IT market

No public source tracks individual recruiter calls. Proxies used: job postings (CompTIA, Lightcast data) and recruiter search activity (SignalHire).

### Postings — CompTIA

Sources: [October 2026 release](https://finance.yahoo.com/technology/articles/tech-employment-gains-momentum-october-153900377.html) (2026-11-06); [September 2026 release](https://www.prnewswire.com/news-releases/employer-demand-for-tech-talent-reaches-three-year-high-comptia-analysis-finds-302897245.html) (2026-10-02).

| Metric | Value |
|---|---|
| New IT postings, Oct | 290,892 (up 22.2% year over year) |
| Active IT postings | 629,876 — highest in 3+ years |
| IT worker unemployment | 2.8% vs 4.1% national |
| Active postings asking for AI skills | 366,322 (about 282% above May 2024) |
| Top role | Software developer/engineer: 51,944 new postings in Oct |

- September ranking by volume: software developers, systems engineers, tech support specialists, data analysts, DevOps engineers.
- Fastest-rising in October (double-digit gains): DevOps, infrastructure architects, cybersecurity engineers, data scientists.
- AI skill requests are spreading into roles without "AI" in the title.

### Recruiter searches — SignalHire, H1 2026 vs H1 2025

Source: [SignalHire, 2026-10-20](https://blog.signalhire.com/it-searches-fell-73-in-signalhires-h1-2026-rankings/).

| Search category | Change |
|---|---|
| Information Technology (broad) | −73% |
| Engineering | −69% |
| Software Engineering | −61% |
| Data & Analytics | −58% |

- SignalHire's own guess (not measured): recruiters may search narrower titles (cloud, cyber, AI) instead of "IT".
- Cited from [Indeed Hiring Lab, July 2026](https://hiringlab.indeed.com/2026/07/08/ai-and-job-postings-from-destruction-to-creation/): senior roles drove 71% of the software-postings rebound, AI-titled roles 37% (overlapping). Software postings still about 27.5% below pre-pandemic.

## Takeaways

1. Postings are up but recruiter searches are down: employers post and wait for applicants rather than hunting broad IT generalists.
2. People who get contacted carry a specific title and skill: cloud/DevOps, security, systems/infrastructure, data, or AI-adjacent work.
3. Support is still a large share of demand (tech support is #3 by postings) — matches the inbox: onsite contract desktop and AV roles.
4. For Roosevelt: support background plus one named skill (Intune/M365 admin, security basics, cloud, or Teams/Zoom rooms) beats an "IT generalist" profile.

## Limits

- Three web sources; Indeed Hiring Lab, Dice and LinkedIn Economic Graph not opened directly.
- CompTIA's October release gave no role ranking; the top-5 list is September.
- SignalHire figures are searches on one platform, not hires or recruiter calls.
