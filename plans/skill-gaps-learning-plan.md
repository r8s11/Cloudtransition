# Skill Gaps Learning Plan (Feb–Jun 2027)

Built 2026-11-25 from **Skills → Demand** ([../skills/job-skill-demand.generated.md](../skills/job-skill-demand.generated.md), 25 saved postings, generated 2026-11-24). Covers only the **missing** rows: in demand, not on the base CV, not confirmed. Skills already on the CV (Troubleshooting, Azure, macOS, M365, AD, Entra, Intune, DNS, Okta, …) are out of scope here.

Counts reflect postings read, not the job market.

## Slots and capacity

Uses two of the existing learning slots from [CLAUDE.md](CLAUDE.md): **Mon/Wed 1:00–2:30 pm** (2 × 90 min a week). Since 2026-11-27 the Friday slot and the Saturday DevOps block go to AZ-104 (Feb–Jul 2027, [az104-study-plan.md](az104-study-plan.md), goal ST-03 in [../goals/career-goals.yml](../goals/career-goals.yml)). December and January are already booked (AWS renewal, SC-900, PowerShell, the Entra/Intune case study, macOS/Jamf in [../TASKS.md](../TASKS.md)), so this plan starts **Mon Feb 1, 2027** and ends **Mon Jun 14, 2027**.

**Conflict:** `skills_to_develop` also targets Entra ID, Intune and AD. Those are deepening work on skills already on the CV, and they are not scheduled here. Entra ID rides on the AZ-104 identity labs (Apr–Jun). Intune (by Aug 31) and AD (by Oct 29) take the Mon/Wed slots after this plan ends. An accepted offer still triggers a re-plan.

## Gap clusters, ranked

| # | Track | Demand evidence (required / preferred / alt) | Blocks |
|---|---|---|---|
| 1 | Google Workspace admin | Google Workspace 3/0/2, Google Workspace Admin 0/0/1 | 1–2 |
| 2 | APIs and integrations | API 2/1/0, REST APIs 1/1/0, HTTP, JSON, webhooks 1 each, OAuth 0/1/0, SaaS integration 1 | 3–4 |
| 3 | Networking | networking 2/0/0, plus 1 each: network fundamentals, network infrastructure, switching, wireless, multi-site networks, next-generation firewalls, RDP | 5–8 |
| 4 | Security operations | 1 each: EDR, SIEM, incident response, vulnerability management, security monitoring, monitoring and alerting, logs, cybersecurity principles | 9–10 |
| 5 | SQL | SQL 2/1/1 | 11–12 |
| 6 | ITSM / ITIL vocabulary | 1 each: ticketing systems, ITSM tools, SLA-driven support, software incident management; IT service management frameworks 0/0/1 | 13 |

**Not a learning gap:** MDM (3/0/0) is covered by existing Intune work and the January Jamf block. Confirm it as **Have it** in Skills → Demand instead of studying it. PowerShell (1/1/3) is already planned for Dec 31; the builds below keep it in use.

**Deferred:** single-posting niche rows: healthcare/clinical (HIPAA, HL7, FHIR, CRF, EDC, IRB, 21 CFR Part 11), BigQuery/GCP/ETL, Workato, AV/VC, virtualization plus backup/DR. Revisit if a second posting asks for one.

## Resources (O'Reilly)

Source key: **[C]** = returned by the O'Reilly connector search on 2026-11-25. **[W]** = found on oreilly.com by web search the same day, because the connector session hit its usage limit partway through. Open each link while signed in to confirm it is in your subscription.

| Track | Resource | Format, length | Source |
|---|---|---|---|
| Google Workspace | [Google Workspace Administration Bootcamp 2026](https://learning.oreilly.com/videos/-/9781806111176/) — Anand Rao Nednur, Packt, Nov 2025 | Video course | C |
| Google Workspace | [Google Workspace User Guide](https://learning.oreilly.com/library/view/-/9781801073004/) — Balaji Iyer, Packt, 2022 | Book, 264 pp (reference only) | C |
| APIs | [Fundamentals of APIs](https://www.oreilly.com/library/view/fundamentals-of-apis/0636920938019/) — Mike Amundsen, O'Reilly, Sep 2024 (includes a webhooks lesson) | Video, 2h 56m, beginner | W |
| APIs | [API Testing and Development with Postman, 2nd ed.](https://www.oreilly.com/library/view/api-testing-and/9781804617908/) — Dave Westerveld, Packt, Jun 2024 | Book, 358 pp | W |
| Networking | [CompTIA Network+ (N10-009) Crash Course](https://www.oreilly.com/library/view/comptia-network-n10-009/9781836204299/) — Kevin Wallace, Packt, Oct 2024 | Video | W |
| Networking | [CompTIA Network+ Study Guide, 6th ed.](https://www.oreilly.com/library/view/comptia-network-study/9781394235605/) — Lammle, Buhagiar, May 2024 | Book (reference) | W |
| Networking | [CompTIA Network+ Practice Tests, 3rd ed.](https://www.oreilly.com/library/view/comptia-network-practice/9781394239290/) — Craig Zacker, May 2024 | Book, practice questions | W |
| Security ops | [CompTIA Security+ SY0-701](https://www.oreilly.com/videos/comptia-security-sy0-701/9780138251062/) — Sari Greene, Pearson, Sep 2023 | Video, 27h 24m; **Security Operations domain only** | W |
| Security ops | [Detection and Response with XDR](https://www.oreilly.com/library/view/detection-and-response/9780135345641/) — McNutt, McNamara, Vander Horst, Pearson, Nov 2024 | Video, 3h 49m | W |
| SQL | [Learn SQL in a Month of Lunches](https://www.oreilly.com/library/view/learn-sql-in/9781633438576/) — Jeff Iannucci, Manning, Feb 2025 | Book, 24 lessons, ~15-min labs | W |
| SQL | [Learning SQL, 3rd ed.](https://www.oreilly.com/library/view/learning-sql-3rd/9781492057604/) — Alan Beaulieu, O'Reilly, 2020 | Book with sandbox (reference) | W |
| ITSM | [ITIL 4 Foundation Certification Exam Prep Course](https://www.oreilly.com/videos/itil-4-foundation/0642572015544/) — Samuel Parri, O'Reilly, May 2025 | Video, 4h 30m | W |
| PowerShell (Saturdays) | [Learn PowerShell in a Month of Lunches, 4th ed.](https://www.oreilly.com/library/view/learn-powershell-in/9781617296963/) — Plunk, Petty, Leonhardt, Manning, May 2022 | Book (and audiobook) | W |

## Schedule

Each block = three 90-minute Mon/Wed sessions, so a block spans about a week and a half. Each track ends with a **proof**: a small artifact you can point to in an interview, then add to the base CV or confirm as Have it in Skills → Demand. The **build** column is the hands-on piece: do it in the block's last session. The AZ-104 labs on Fri/Sat use Azure CLI and Az PowerShell, so PowerShell stays in weekly use.

| Block | Dates | Sessions | Build (PowerShell) |
|---|---|---|---|
| 1 | Feb 1–8 | Workspace Bootcamp: admin console, users, OUs, groups | Bulk-create test users from CSV in a Workspace trial |
| 2 | Feb 10–17 | Bootcamp: security, SSO/SAML with Entra as IdP; lab day; **proof** | Offboarding script: suspend, transfer Drive, remove groups |
| 3 | Feb 22–Mar 1 | Fundamentals of APIs (2 sessions); Postman ch. 1–2 | `Invoke-RestMethod` against a public API; parse JSON |
| 4 | Mar 3–10 | Postman: auth/OAuth, tests, collections; webhook lab; **proof** | Webhook receiver that logs posted JSON to a file |
| 5 | Mar 15–22 | Network+ Crash Course: OSI, IP addressing, subnetting | `Test-NetConnection` / `Resolve-DnsName` triage script |
| 6 | Mar 24–31 | Crash Course: switching, VLANs, routing | Extend triage script: gateway, DNS, DHCP lease report |
| 7 | Apr 5–12 | Crash Course: wireless, firewalls, multi-site WAN/VPN | Home-lab network diagram and runbook |
| 8 | Apr 14–21 | Practice Tests (2 sessions); weak-area review; **proof** | Publish triage script and guide |
| 9 | Apr 26–May 3 | Security+ Security Operations lessons: monitoring, logs, SIEM | Parse Windows event logs for failed sign-ins |
| 10 | May 5–12 | XDR course (2 sessions); IR/vuln-management lessons; **proof** | One-page incident write-up from the log script output |
| 11 | May 17–24 | SQL Month of Lunches lessons 1–12 (4 per session) | Query the job-search data with SQLite |
| 12 | May 26–Jun 2 | Lessons 13–24; **proof**: 10 saved queries over real job data | Turn the queries into a weekly report script |
| 13 | Jun 7–14 | ITIL 4 Foundation Exam Prep (3 sessions): incident/problem/change, SLAs | Review: update skills inventory and Skills → Demand |

## Proofs

- **Google Workspace:** admin runbook covering user lifecycle, groups and SSO, written in a trial tenant.
- **APIs:** a Postman collection plus the webhook receiver; explains REST, JSON, OAuth flows in plain terms.
- **Networking:** triage script and home-lab diagram; Network+ practice score of at least 80%. Booking the exam is optional and stays parked under the "no new commitments" rule.
- **Security ops:** event-log script plus a one-page incident write-up (detection → triage → containment → lessons). Pairs with the SC-900 result.
- **SQL:** 10 saved queries (joins, `GROUP BY`, subqueries) over job-search data.
- **ITSM:** ITIL 4 vocabulary for interviews: the service value chain, and incident vs. problem vs. change.

Never use employer data in any lab: practice tenants and personal data only.

## Done when

Each track's proof exists, its row in Skills → Demand is marked Have it or added to the base CV, and `skills_to_develop` in [../skills/skills-inventory.yml](../skills/skills-inventory.yml) is updated. Rerun Skills Gaps after block 13 and re-rank.
