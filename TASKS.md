# Tasks

_Last updated: 2026-11-18 (Ross ended 2026-10-30; job search reopened full-time; Playbook/Bogatyr/MD-102 paused)_

> Phase: **job search — apply, earn, build.** Operational view: [DASHBOARD.md](DASHBOARD.md). Rhythm: [routine.md](routine.md).

## Inbox

- [ ] Look for Mta app and add things to do thing to see places to sit and work
- [ ] NYC MTA check in
- [ ] Create Lucy's profile, organize her profile <!-- calendar: {"id":"fc6a7e0a3f718940a4ca7f1c6e4bc1fa2c980fc8df66b9208c7d2125871eb24b","start":"2026-11-26T13:30","end":"2026-11-26T14:30","timezone":"America/New_York"} -->
- [ ] Create LFM school profile <!-- calendar: {"id":"edb7847d5166144cc7000f0c609d4aa5327614a91218e0a55398b7e62468f9df","date":"2026-11-26"} -->
- [ ] Great next teacher profile Gray Solas Wednesdays and Thursday profile venue profile as well and Lucy's um Atolia's Thursday's profile
- [x] When I save things in my task and I run the triage on the task, I want to make sure that this has been compared or analyze and contrast with learning programs and things related to learning programs. So make sure that if it becomes a priority, if it's part of those things
- [ ] Read assign component sections for the entities profile pages making sure that I can get all in a canvas, but there is gonna be Google Stitch or some other app
- [ ] Create cron job for quad to authenticate and show its balance
- [ ] Things that the profile pages are gonna have in common are venue locatiom component if they need, Instructors for events, workshop schools. Schools for venues and teachers and so on
- [ ] DJ the sub-profile will be the classic MySpace DJ layout
- [ ] I will need to figure out to make a mini player where DJK showcase less than a minute songs on it
- [ ] DJs will call the music in there they favorites they will play um at socials. Add some wording to say something like for right now
- [ ] I want a map that I can sort by day of the week so I can see where to go even before I Know the name of it or what’s going on so I’m create a map that can let me see the locations and I consider them by style day of the week. They usually have something. Obviously, this is gonna be connected to the
- [ ] Create image extraction extension for Chrome
- [ ] During onboarding on Salsa Segura, you can prompt the registering user where they're from for the city, and this will, if it's not existent, it will generate a new city for people to look at in the map

## Active

### 🚨 SECURITY — `pstools` secrets exposure (found 2026-08-10, OUTRANKS EVERYTHING)

`~/work/pstools` is tracked + pushed to `github.com/r8s11/pstools`. An unauth fetch returns 404 — that proves only "not publicly readable", **not** Private (equally consistent with deleted/renamed/transferred). A former employer's AD structure and a default password are on GitHub and in git history. Detail: [freelance/monetization-plan.md](freelance/monetization-plan.md).

- [x] **Authenticated check**: `gh repo view r8s11/pstools --json visibility,collaborators,forks` — confirm real visibility, collaborators, and any forks. The 404 is not evidence
- [x] Decide the disclosure question: is `Peakstarter1!` (`Newaduser.ps1:172`) still a live password pattern at that employer? If yes, notify them — **highest-priority action regardless of repo visibility**
- [x] Rotate the credential / confirm it's dead. Purge can't recall existing clones, forks, or caches, so rotation is required either way
- [x] Mark `pstools` as private source material — **never** push to Gitea, never use as product input
- [x] Optional cleanup: `git filter-repo` + force-push + remote GC *can* purge reachable history — but treat it as defense-in-depth after rotation, not as the fix
- [x] Any product version = rewritten from scratch in a clean repo, tokenized (cleaner provenance than trusting a scrub)

### 🔴 Job search (full-time, 10 applications/week)

Tracker: [interviews/job-applications.yml](interviews/job-applications.yml). Leads: [interviews/job-leads-2026-11.md](interviews/job-leads-2026-11.md), [interviews/job-leads-2026-10.md](interviews/job-leads-2026-10.md). Forms: [job-autofill](job-autofill/README.md).

- [x] Turn LinkedIn "Open to Work" back on (it was switched off at the July close-out)
- [ ] Work the `new_lead` rows in the tracker: 2 applications a day, tailored résumé for the top leads, standard `resume/2026-10/` variant otherwise
- [x] Log every application, screen and rejection in the tracker the same day
- [x] Every booked screen gets written prep in `interviews/` before the call
- [ ] Refresh the leads file when fewer than 10 `new_lead` rows remain

### Evening gig income

- [ ] Review NYC Craigslist [barback jobs](https://newyork.craigslist.org/search/fbh?query=barback), [host and server jobs](https://newyork.craigslist.org/search/fbh?query=host%7Cbusser%7C%22food%20runner%22%7C%22server%20assistant%22), [event gigs](https://newyork.craigslist.org/search/evg), and [part-time evening jobs](https://newyork.craigslist.org/search/jjj?query=evening&employment_type=2) in the browser. Check shift end, commute, pay, and employer before replying.
- [ ] This week: pick 5 evening-compatible gigs; send 3 responses yourself, then log replies and paid shifts. Favor evening AV/IT support or event staffing when pay and hours are comparable.

### AWS recertification

- [ ] Resume the enrolled [Cloud Quest recertification](https://skillbuilder.aws/certification/recertification) and record the remaining assignments.
- [ ] Finish Cloud Quest and confirm renewal by Dec 12; AWS lists Dec 23, 2026 as the expiry. Check the new date in the [AWS Certification Account](https://cp.certmetrics.com/amazon).
- [ ] Update the skills inventory and résumé only after the new expiry is visible.

Scheduled sessions (Cloud Quest is 13 assignments, ~13 h; Mon/Wed/Fri 1:00–2:30 pm). If renewal isn't confirmed by Dec 12, the SC-900 slots below go to AWS until it is — the Dec 23 expiry wins.

- [ ] AWS Cloud Quest recert session 1/8 (90 min): next assignment; log progress <!-- calendar: {"id":"fd5ad1e6e5834a79ab7979e0951dfc52","start":"2026-11-25T13:00","end":"2026-11-25T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 2/8 (90 min): next assignment; log progress <!-- calendar: {"id":"e08c725c7184454b8bcda832f2561e96","start":"2026-11-27T13:00","end":"2026-11-27T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 3/8 (90 min): next assignment; log progress <!-- calendar: {"id":"617387689abf4ea3a333333b166c8497","start":"2026-11-30T13:00","end":"2026-11-30T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 4/8 (90 min): next assignment; log progress <!-- calendar: {"id":"0ef1893626644e828d8fae923976ec9d","start":"2026-12-02T13:00","end":"2026-12-02T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 5/8 (90 min): next assignment; log progress <!-- calendar: {"id":"19786141114b48de8fee7b7fe83ccbd5","start":"2026-12-04T13:00","end":"2026-12-04T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 6/8 (90 min): next assignment; log progress <!-- calendar: {"id":"0c750516ddc74702970879b38ca7437c","start":"2026-12-07T13:00","end":"2026-12-07T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 7/8 (90 min): next assignment; log progress <!-- calendar: {"id":"53df9ba404144958aa77e49f89ed58e6","start":"2026-12-09T13:00","end":"2026-12-09T14:30","timezone":"America/New_York"} -->
- [ ] AWS Cloud Quest recert session 8/8 (90 min): next assignment; log progress <!-- calendar: {"id":"6c62c6a9af684b108f2661f509658213","start":"2026-12-11T13:00","end":"2026-12-11T14:30","timezone":"America/New_York"} -->
- [ ] Verify AWS Cloud Practitioner renewal and new expiry in the AWS Certification Account <!-- calendar: {"id":"bd09752d6fd64fc78293782d4b19d290","start":"2026-12-12T11:15","end":"2026-12-12T11:30","timezone":"America/New_York"} -->

### Job-search skills

- [ ] After AWS renewal is on track, take the free [SC-900 practice assessment](https://learn.microsoft.com/en-us/credentials/certifications/security-compliance-and-identity-fundamentals/). Use 2–4 focused study blocks for missed topics before deciding whether to book the 45-minute exam.
- [ ] Build a small Entra/Intune troubleshooting case study using a practice tenant. Document symptom, diagnosis, fix, and rollback; never use employer data. Starts January, after the SC-900 decision.

Scheduled SC-900 sessions (only once AWS renewal is confirmed; domains and resources in [plans/sc900-study-plan.md](plans/sc900-study-plan.md)):

- [ ] SC-900 free practice assessment: note weakest domains <!-- calendar: {"id":"4a92d080d8f247f1ac088158d90bdc20","start":"2026-12-14T13:00","end":"2026-12-14T14:00","timezone":"America/New_York"} -->
- [ ] SC-900 study block 1: weakest domain (Microsoft Learn module) <!-- calendar: {"id":"954d4f3bac19466c9e40d0ce43c34eec","start":"2026-12-16T13:00","end":"2026-12-16T14:00","timezone":"America/New_York"} -->
- [ ] SC-900 study block 2: second-weakest domain <!-- calendar: {"id":"2b56c46f848744a8837fcfb37f2383f2","start":"2026-12-18T13:00","end":"2026-12-18T14:00","timezone":"America/New_York"} -->
- [ ] SC-900 practice retake: book the exam or park it <!-- calendar: {"id":"0dbcf92a674541d3821d5c62b6b5ae1d","start":"2026-12-21T13:00","end":"2026-12-21T13:30","timezone":"America/New_York"} -->

Scheduled skill sessions after SC-900 (Mon/Wed/Fri 1:00–2:30 pm; targets from `skills_to_develop` in [skills/skills-inventory.yml](skills/skills-inventory.yml): PowerShell Dec 31, macOS Jan 31, Google Workspace Feb 28). Entra (Feb 28), Intune (Mar 31) and AD (Apr 30) are not scheduled yet:

- [ ] PowerShell practice: Month of Lunches chapters + script for the Saturday build <!-- calendar: {"id":"88ff7a3fd6dc414ba2ce0be6f02e64b9","start":"2026-12-28T13:00","end":"2026-12-28T14:30","timezone":"America/New_York"} -->
- [ ] PowerShell practice + checkpoint: update proficiency in skills inventory (target Dec 31) <!-- calendar: {"id":"769f25a1c5574b8babfb8b76e0c7fdaf","start":"2026-12-30T13:00","end":"2026-12-30T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 1/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"9c1dcbf1d8854211947ae3039c1e50b4","start":"2027-01-04T13:00","end":"2027-01-04T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 2/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"c7fb7f2b306e428394f7506d084919c2","start":"2027-01-06T13:00","end":"2027-01-06T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 3/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"e67668e4c7c64da3b53786929e5596e5","start":"2027-01-08T13:00","end":"2027-01-08T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 4/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"fd3fc5e1157f4136890b8c9c2317baf7","start":"2027-01-11T13:00","end":"2027-01-11T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 5/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"114dfb8fda5e4d5487c4bdc2b2dcf9a8","start":"2027-01-13T13:00","end":"2027-01-13T14:30","timezone":"America/New_York"} -->
- [ ] Entra/Intune case study 6/6: practice tenant, symptom → fix → rollback <!-- calendar: {"id":"74e460cc41f141be852fe89bc4fdb7ac","start":"2027-01-15T13:00","end":"2027-01-15T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 1/6 <!-- calendar: {"id":"615e197a964543239827093dc35ed99f","start":"2027-01-18T13:00","end":"2027-01-18T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 2/6 <!-- calendar: {"id":"da2b3da271cf468eb72570096633f352","start":"2027-01-20T13:00","end":"2027-01-20T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 3/6 <!-- calendar: {"id":"d4433c959fb54e7eb3ac35787672d27e","start":"2027-01-22T13:00","end":"2027-01-22T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 4/6 <!-- calendar: {"id":"2d52eb408c9f40bbaf2cda2757475eb0","start":"2027-01-25T13:00","end":"2027-01-25T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 5/6 <!-- calendar: {"id":"b406c25ca736472592b33e9db10b2d21","start":"2027-01-27T13:00","end":"2027-01-27T14:30","timezone":"America/New_York"} -->
- [ ] macOS deployment / Jamf 100 6/6: checkpoint, update skills inventory <!-- calendar: {"id":"01bcc000434a493e816193bd56394737","start":"2027-01-29T13:00","end":"2027-01-29T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 1/6: Skills Boost path + free trial tenant <!-- calendar: {"id":"3381e2d0ee884d91b6fc0b9a1ce524b5","start":"2027-02-01T13:00","end":"2027-02-01T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 2/6: Skills Boost path + free trial tenant <!-- calendar: {"id":"2461e6605137465b855c3ec6cb484fc9","start":"2027-02-03T13:00","end":"2027-02-03T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 3/6: Skills Boost path + free trial tenant <!-- calendar: {"id":"28995f9261904a4d95c6900da6d87f09","start":"2027-02-05T13:00","end":"2027-02-05T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 4/6: Skills Boost path + free trial tenant <!-- calendar: {"id":"1bb6c536d0d44f59bb7bdd9d2569d92b","start":"2027-02-08T13:00","end":"2027-02-08T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 5/6: Skills Boost path + free trial tenant <!-- calendar: {"id":"9941ca7e5f0d4212a5bd6306e53b1656","start":"2027-02-10T13:00","end":"2027-02-10T14:30","timezone":"America/New_York"} -->
- [ ] Google Workspace admin 6/6: Skills Boost path + free trial tenant: checkpoint, update skills inventory <!-- calendar: {"id":"35c1c174720d4a34bd5a604e45f9e570","start":"2027-02-12T13:00","end":"2027-02-12T14:30","timezone":"America/New_York"} -->
- [ ] Improve ATS on resume writing. Check for make sure it works and it passes through.After the resume is written and before make the submission

### 🔴 $3,000 income sprint (locked 2026-08-10, target: 2–4 weeks — TOP PRIORITY)

Full plan + rate sheet: [freelance/profiles-2026-08.md](freelance/profiles-2026-08.md). Runs on the existing weekend "Money" slot + evenings ([routine.md](routine.md)) — parallel to Ross, not instead of it. **Define the target before tracking it:** $3,000 *received* ≈ $3,000 billed direct / $3,333 via Upwork. $3,000 *spendable after 25–30% tax reserve* ≈ **$4,000–4,800 billed**. (The earlier "$3,600–4,200" figure was wrong — it nets ~$2,350–2,740.) Count **cash received and its date**, not invoices sent.

- [ ] Publish Upwork profile ($45–50/hr to start) + submit 8–10 proposals today
- [ ] Start TaskRabbit account/background check today (multi-day lead time — don't let it be the bottleneck)
- [ ] Post local flat-rate offer ($50–75) on Nextdoor/FB groups/personal socials
- [ ] Message 5 friends/former colleagues asking for freelance IT referrals
- [ ] Apply to 1–2 gig-delivery apps as a contingency (not guaranteed): background check takes 1–7 business days, and NYC access is capped/zoned post minimum-pay-standard — apply now, don't expect week-1 shifts
- [ ] Register with 1–2 NYC IT staffing agencies (ONIT, TEKsystems) for short-term/weekend desktop-support work — also runs its own hiring timeline, not instant
- [ ] Track running total in [freelance/profiles-2026-08.md](freelance/profiles-2026-08.md)

### Status catch-up (this week, ~30 min)

- [ ] Confirm move status: done / delayed / date — then update DASHBOARD.md
- [ ] If moved: address pass — resumes ([resume/CLAUDE.md](resume/CLAUDE.md)), LinkedIn, bank, USPS
- [x] Pick the Bogatyr replacement language: **French** (locked 2026-08-10; Arabic dropped, Russian archived 2026-07-15)

### Financial stabilization (2026-11-24 reports)

Full plan: [docs/plans/2026-11-24-financial-stabilization.md](docs/plans/2026-11-24-financial-stabilization.md); business side: [SalsaSegura maintenance mode](docs/plans/2026-11-24-salsasegura-maintenance-mode.md). Run in the Sunday Money slot until cleared; sources: [finance/reports/](finance/reports/).

- [ ] Nov 27: Cash App Borrow retry $301.77 and Capital One minimum $107 — pay or negotiate before the retry
- [ ] Verify NY unemployment claim, weekly certifications and payment status
- [ ] Dec 1: confirm roommate rent share ($3,860.09 household), dispute the $320.09 microwave fee, Con Edison $149.97
- [ ] Verify GEICO coverage after the Nov 6 cancellation warning
- [ ] Enter verified balances/minimums in the Money tab (inventory below)

Scheduled money blocks (from the stabilization plan's deadlines; Sunday review at noon because Sunday evenings are dance events):

- [ ] Money calls before Nov 27: Capital One hardship line, Cash App Borrow live balance, GEICO coverage <!-- calendar: {"id":"2abce061b8534fa0a8604366208b98b6","start":"2026-11-25T15:00","end":"2026-11-25T16:00","timezone":"America/New_York"} -->
- [ ] Due today: Capital One minimum $107 + Cash App Borrow retry $301.77 (pay or negotiate) <!-- calendar: {"id":"b197283f6d2440fe972ae607f7b72cb0","start":"2026-11-27T09:00","end":"2026-11-27T09:15","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"41194ec2961e4837bdf17cbc144ce19a","start":"2026-11-29T12:00","end":"2026-11-29T12:30","timezone":"America/New_York"} -->
- [ ] Before Dec 1: roommate rent share in writing, dispute $320.09 microwave fee, Con Edison, NY unemployment claim check <!-- calendar: {"id":"f9ef7cbaf1314055ad387f2e47b29b9c","start":"2026-11-30T15:00","end":"2026-11-30T16:00","timezone":"America/New_York"} -->
- [ ] Due today: rent share + Con Edison $149.97 <!-- calendar: {"id":"8967026f3d4740deb13d9cb8dc4b0f6f","start":"2026-12-01T09:00","end":"2026-12-01T09:15","timezone":"America/New_York"} -->
- [ ] Cancel subscriptions with each provider (Grammarly, Disney+, Apple Music, ChangeDetection.io, Instagram Plus); decide ChatGPT Plus; Optimum status <!-- calendar: {"id":"4c6a0a5af0554427aa70f06dc8f6e4be","start":"2026-12-02T15:00","end":"2026-12-02T16:00","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"817bc5dbfec345eba9ee5d069a75d990","start":"2026-12-06T12:00","end":"2026-12-06T12:30","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"1a0fec748ce14311baea3caa782a9089","start":"2026-12-13T12:00","end":"2026-12-13T12:30","timezone":"America/New_York"} -->
- [ ] Optimum bill due: confirm service and arrears <!-- calendar: {"id":"340a7e4077524d59a2296f66b9057aa4","start":"2026-12-15T09:00","end":"2026-12-15T09:15","timezone":"America/New_York"} -->
- [ ] Due today: Capital One second card minimum $144 <!-- calendar: {"id":"0e3199797647440f83421845aed2d49f","start":"2026-12-17T09:00","end":"2026-12-17T09:15","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"6be90fe986aa45dbacc7ce701b5968e8","start":"2026-12-20T12:00","end":"2026-12-20T12:30","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"546d6a1842a64070a7dac2531f3ceb2c","start":"2026-12-27T12:00","end":"2026-12-27T12:30","timezone":"America/New_York"} -->
- [ ] Due today: rent share + Con Edison <!-- calendar: {"id":"ffd56fb8b86547c19363012d1c692847","start":"2027-01-01T09:00","end":"2027-01-01T09:15","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"f557823af6ee48de8f13133a32c9defb","start":"2027-01-03T12:00","end":"2027-01-03T12:30","timezone":"America/New_York"} -->
- [ ] Decide AppleCare keep/cancel (coverage deadline Jan 10) <!-- calendar: {"id":"18acea9c50034471a8a925cc47a7f7f0","start":"2027-01-07T15:00","end":"2027-01-07T15:15","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"5021af7b3aa54e918f948b6fae268147","start":"2027-01-10T12:00","end":"2027-01-10T12:30","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"ed1921409a1d452db2dc909ac4b1d3f2","start":"2027-01-17T12:00","end":"2027-01-17T12:30","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"e5536d11a90340eb9537da50c4cf8256","start":"2027-01-24T12:00","end":"2027-01-24T12:30","timezone":"America/New_York"} -->
- [ ] Sunday Money review: stabilization checklist, debts in Money tab, unemployment certification, cash received <!-- calendar: {"id":"666371ba45f04e6e99c8b6e906ce49c6","start":"2027-01-31T12:00","end":"2027-01-31T12:30","timezone":"America/New_York"} -->

### Debt plan (overdue — contract ended 2026-10-30; income unverified since)

- [ ] List all debts: balance, APR, minimum payment
- [ ] Pick a method (avalanche = highest APR first, snowball = smallest balance first) and set the monthly number
- [ ] Automate minimums + the extra payment

### IT Mgmt Playbook (paused until an offer — was project block Week A)

- [x] **First git commit** — stale flag; repo actually has 9 commits, last 2026-07-27
- [ ] **Commit pending work-in-progress** in `IT Mgmt /`: modified `.gitignore` (now excludes the private folder — fixed 2026-08-10), `00-meta/BLUEPRINT.md`, `00-meta/TOKENS.md`, `10-day1-takeover/10.3-risk-register.md`, `MANIFEST.md`; untracked `20-hardware-lifecycle/20.8–20.10`, `60-people-lifecycle/60.4`, `70-change-incident/70.4–70.5`, `80-continuity-ops/`
- [ ] **Push to Gitea** — then verify `Employer-IT-Playbook-Private/` (107 files, ~73k words) is absent from the pushed tree. It was untracked by luck only until the gitignore fix
- [ ] Per MANIFEST, the build order's first pass is essentially done (DRAFT/REVIEW across the board, 80.1 is FINAL) — pick modules to mature DRAFT→REVIEW→FINAL, not new drafts
- [ ] Feed real Ross refresh patterns into 20.x hardware-lifecycle modules — **vendor-neutral + tokenized, no employer specifics**. `pstools` is the cautionary case: employer domain/OU/password went into a repo and is now permanently in git history. Write generic from the start; never paste-then-scrub

### Monetization — playbook → income (plan: [freelance/monetization-plan.md](freelance/monetization-plan.md))

**Publishing gate — automated portion is BUILT and GREEN as of 2026-08-10:**

- [x] **Confidentiality screen built** — `IT Mgmt/tools/validate.py` (stdlib, check sets A–D). Set D is the publishing gate: name columns, emails, directory DNs, credential patterns, private IPs, UNC paths, + employer denylist. Scans **raw markdown including code fences** (that's where the `pstools` secrets hid)
- [x] **Pre-commit hook wired** — `tools/hooks/pre-commit`, validates the **staged snapshot** via `git checkout-index` (not the worktree — staging a secret then cleaning the worktree copy would otherwise commit it). Fails closed if the denylist env var is unset. Activate in a fresh clone: `git config core.hooksPath tools/hooks`
- [x] **V3 fixed** — `10.2` Name column → anonymized `Ref` (`S-01`); also fixed the broken `10.1-people-process.md` link
- [x] **Denylist created** at `~/.config/playbook-exclusions.txt` (outside the repo, never committed). **Add `export PLAYBOOK_EXCLUSION_LIST=~/.config/playbook-exclusions.txt` to your shell rc** — without it the hook blocks every commit
- [x] Confidentiality gate **GREEN**: 0 blockers across 53 files
- [ ] **Human read-through** of each module slated for publication — automation catches patterns, not judgment. Still required, still the real gate
- [ ] Verify export pipeline excludes `Employer-IT-Playbook-Private/` at export time (gitignored now, but re-check when the static export is built)
- [ ] ⚠️ Keep describing the playbook as **"vendor-neutral by design"** — the automated screen raises confidence but doesn't make it "certified anonymized"

**Structural backlog — CLEARED 2026-08-10 (123 findings → 5):**

- [x] `SOP ID:` → `ID:` sweep across 22 SOP files + V4 effective-date fix + missing keys added (BLUEPRINT Steps 9–10)
- [x] Declared `[Prior_Employer]` + `[Migration_Batch_ID]`; converted 12 per-record values to `<angle>` fill-ins (Steps 6–8); `30.4` format is now `SOP-<domain>-<###>`
- [x] MANIFEST row added for `00-meta/AGENT-CONTRACT.md` (00.6); TAXONOMY keys capitalized (Step 11)
- [x] `### Cap Exceptions` table added to STYLE-GUIDE + machine-read by C5 (Step 5) — only the pre-authorized 20.7/1600 is listed
- [ ] **Your call: 5 word-cap warnings** — 70.4 (956w), 70.5 (964w), 80.1 (808w), 80.2 (844w), 80.4 (1155w) against the 800 cap. Trim, or add rows to the Cap Exceptions table. Left visible rather than silently excepted
- [ ] Once those are decided: flip the hook to `--gate all` and add CI

**Lane A — services (fast, the only lane that pays inside the sprint) → full plan: [freelance/lane-a-services.md](freelance/lane-a-services.md):**

- [ ] Add the P1/P2 service line to the Upwork profile — **fixed-scope packages, never hourly** (hourly punishes you for the playbook's speed advantage)
- [x] **P1/P2 proposal templates + 5 warm-network messages written** → [freelance/lane-a-templates.md](freelance/lane-a-templates.md) (also: 15-min discovery-call script with package routing, and a per-engagement confidentiality checklist)
- [ ] Send the 5 warm-network messages — highest-conversion channel and currently empty ([networking/contacts.yml](networking/contacts.yml) has zero contacts). Log each with a date; follow up **once** after 5–7 days
- [ ] Search Upwork for "IT documentation", "SOP", "IT policy", "asset management", "offboarding process" — process work, not helpdesk
- [ ] Approach 2–3 MSPs about subcontracted documentation work (no platform fee, repeat business)
- [ ] Per-client repo + denylist entry on day 1 of any engagement — client data never touches the playbook repo

Packages: **P1** Day-1 Takeover Audit $1,500–2,500 (~1wk, the wedge) · **P2** IT Ops Documentation Buildout **$3,500–5,000** (2–3wk) · **P3** Fractional IT Ops $1,000–2,000/mo (earn from P1/P2, don't pitch cold). ⚠️ **A $3,000 P2 does not clear the sprint** — via Upwork it returns $2,700, ~$1,890–2,025 after tax reserve. Single-engagement clearance needs **$4,000+ billed direct**. Track **cash received + date**, not billings.

**Lane B — publish chinola.app/playbook (lead-gen, $0 direct) — STARTING:**

- [ ] Gate must be green first
- [ ] Pick 2–3 sample modules (candidates: 30.1 universal SOP template, 10.1 discovery audit, 80.1 backup-restore — the only FINAL one)
- [ ] Static export to chinola.app/playbook (subpath, not subdomain); Lane A call-to-action on each page

**Lane C — digital product (slow, after Lane B):**

- [ ] Gumroad/Lemon Squeezy pack ($49–149) or Leanpub/KDP ebook — sequence after Lane B so packaging follows real demand signal, not guesswork

### Bogatyr (paused until an offer — was project block Week B)

- [ ] ⚠️ **`bogatyr-build-guide/` not found on disk** — the "Phase 1 tutorial built" claim (below, Done log) can't be verified. Confirm whether it's lost, uncommitted elsewhere, or was never actually built before doing anything else in this lane.
- [ ] Swap the Russian track in the Phase 1 guide + `_context` for **French** — blocked on confirming/rebuilding the missing `bogatyr-build-guide/` dir above
- [ ] Then: Phase 2 tutorial (SRS flashcard drill), same tutorial format

### SalsaSegura.com (Saturday project block)

- [x] Source repo located: [`../Salsa`](../Salsa)
- [ ] Each Saturday: pick one task from [../Salsa/docs/TODO.md](../Salsa/docs/TODO.md) or [docs/ROADMAP.md](../Salsa/docs/ROADMAP.md) and ship it

### DevOps block — automation builds (weekly)

- [ ] Seed the candidate list: pull 3 manual steps from the job search or home lab that could be scripted
- [ ] Build #1: pick the smallest one → Python or PowerShell tool + tutorial-format guide

Scheduled Saturday blocks (12:00–1:00 pm, after Food Shopping):

- [ ] DevOps automation build: pick 3 manual steps, start build #1 <!-- calendar: {"id":"616507e436d94be3847c3b4cceedc6b0","start":"2026-11-28T12:00","end":"2026-11-28T13:00","timezone":"America/New_York"} -->
- [ ] DevOps automation build #1: finish tool + tutorial guide <!-- calendar: {"id":"ec0c4176e1784e5ab9f9c7087bbbc2f2","start":"2026-12-05T12:00","end":"2026-12-05T13:00","timezone":"America/New_York"} -->
- [ ] DevOps automation build #2: pick and start <!-- calendar: {"id":"cf3ac3d3ff0344559e816013b7ec373a","start":"2026-12-12T12:00","end":"2026-12-12T13:00","timezone":"America/New_York"} -->
- [ ] DevOps automation build #2: finish tool + tutorial guide <!-- calendar: {"id":"16b291bec5a64a6dae4e2fe8eecb78a4","start":"2026-12-19T12:00","end":"2026-12-19T13:00","timezone":"America/New_York"} -->

### Dance directory profiles (people, schools, venues)

Profile pages for teachers, schools, venues and the components they share.

### DJ profile pages and mini player

DJ sub-profiles, short-song player, and the favorites wording for socials.

### Dance venue map by day of week

Find somewhere to go by style and weekday before knowing its name.

### NYC MTA app, check-in and work spots

MTA app research, check-in, and places to sit and work.

### Personal cron jobs and account checks

Scheduled authentication and balance checks for personal accounts.

---

## Recurring (weekly, light)

- [ ] Sunday review: applications vs 10, screens booked, freelance cash received, debt check
- [ ] Saturday project block: SalsaSegura.com
- [ ] Saturday DevOps automation block

---

## Waiting On

- [ ] Replies on submitted applications — chase per the tracker's next-action dates

---

## Someday

- [ ] **MD-102 exam** — paused while job searching; revisit after an offer
- [ ] AZ-104 exam — Fri + Saturday slots Feb 1 – Jul 31, 2027; exam by 2027-07-31, then AZ-401 (AZ-204 retired, AZ-400 retires 2027-02-01). Plan: [plans/az104-study-plan.md](plans/az104-study-plan.md); goal ST-03 in [goals/career-goals.yml](goals/career-goals.yml)
- [ ] SC-900 — pre-employment plan kept in [plans/sc900-study-plan.md](plans/sc900-study-plan.md); revisit only if a security lane opens
- [ ] CUNY fall 2027 transfer — use the [enrollment plan](College%20Planning/cuny-enrollment-plan.md) to check eligibility and gather records; decide on enrollment after reviewing credit, cost and workload.
- [ ] Renew or let lapse: AWS CCP (decide closer to expiration)
- [ ] Side projects (WODCard, SalsaTD) — SalsaSegura.com is now the Saturday project block
- [ ] Publish IT Mgmt Playbook online via chinola.app/playbook — static export from tools/preview/ (see claude/docsaros-frontend-preview-0c60c8), subpath not subdomain
- [ ] Open source contribution (one small PR)

---

## Done

- [x] **Ross contract ended 2026-10-30** — job search reopened full-time; routine reworked 2026-11-18
- [x] **Job-search close-out complete** — withdrawals sent to all 5 interviews, LinkedIn "Open to Work" off, tracker closed (confirmed 2026-07-15)
- [x] **Refocus locked (2026-07-15):** two lanes (IT mgmt pays / DevOps journey), alternating project blocks, automation-build DevOps block, Russian archived
- [x] IT Mgmt Playbook scaffolded — grown well past initial ~10 modules; MANIFEST now covers the full build order at DRAFT/REVIEW/FINAL (2026-07-09 → 07-27, 9 commits)
- [x] **Job landed — full-time contractor at Ross, computer refresh project (Jun 2026)** 🎉
- [x] Job search ran 2026-04 → 2026-06: ~35 IT apps, 5 interviews reached, offer accepted
- [x] Bogatyr build plan locked (2026-05-23); Phase 1 tutorial claimed built — ⚠️ **unverified: no `bogatyr-build-guide/` exists on disk as of 2026-08-10**
- [x] Resume folder organized; 7 variants + dated batches (2026-06-09)
- [x] LinkedIn: headline, summary, certs, keywords

---

## Closed out — SNHU (discontinued 2026-05-24)

Not attending. Materials kept in [College Planning/](College%20Planning/) for a possible future return. ENG-190 was completed through Module 3 before withdrawal.

## Deprecated (kept as reference; do not act on)

- Ross-era routine (work log, A/B Playbook/Bogatyr weeks) — replaced 2026-11-18 by the job-search routine in [routine.md](routine.md)
- AZ-104 weekly keep-alive block — replaced 2026-07-15 by the automation-build DevOps block
- Russian language track — archived 2026-07-15 ([plans/archive/](plans/archive/)); Bogatyr's language module swaps to **French** (locked 2026-08-10)
- SNHU year plan ([plans/year-plan-2026-2027.md](plans/year-plan-2026-2027.md)) — superseded
