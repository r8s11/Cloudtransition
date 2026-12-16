# Job skill demand and interview prep — design

_Status: approved by Roosevelt · [implementation plan](../plans/2026-11-21-job-skill-demand.md)_

## Intent

Roosevelt wants each job he reads to inform what he learns next. Give him two independent answers: what to prepare for a specific role, and which learning gaps recur across the postings he actually reads. Keep the existing skills inventory and résumé authoritative for different things: personal proficiency and résumé claims, respectively.

## Goals and boundaries

- Add a separate local **Skill Gaps** run after Job Reader publishes a posting and before CV tailoring in the workflow. It starts automatically for new reads, can be run again from the dashboard, and never gates tailoring.
- On Skills, separate **Role prep** from **Demand across postings**. Link findings to the role, source requirement, and matching inventory entry or learning target when one exists. Provide a readable workspace report from the same analysis.
- Include all valid published readings, including earlier readings and roles later applied to, rejected, or withdrawn. Unread leads and failed reads do not count. The denominator is postings read, not the job market.
- A posting is demand evidence. A recorded interview question or explicit feedback can inform role prep, but application status and generic rejection cannot diagnose a gap. Interview occurrences do not increase posting counts.
- No separate model run, Jev request, new agent, automatic résumé claim, proficiency edit, learning task creation, or tracker status change. Preserve the existing CV Adapter input and truth boundary. Editing the base résumé from the dashboard is a separate design.

## Approaches

1. **Local matching, selected.** Reuse Job Reader's existing extraction. Resolve skill names, compare recorded evidence, and rank in local code. Unclear results remain reviewable. This keeps the workflow automatic without a second model call or sending the skills inventory to a provider.
2. **Jev-assisted matching, not selected.** Use typed semantic judgments for ambiguous requirements or equivalent wording. Better coverage for tricky phrasing is possible, but adds external disclosure, approval, budget, and a second dependency. Deterministic ranking would still be local.

## Inputs, matching, and evidence

- Read published `workspace/agents/job-reader/outputs/<job id>.json`, not staging or browser state. Reuse the existing job ID. Validate legacy readings on load; report skipped invalid files separately rather than counting them. Keep one reading per job ID. Also collapse the same source URL under multiple IDs, ignoring fragments; prefer the newest published reading. Do not guess whether cross-posted roles on different URLs are identical.
- **Proposed implementation detail:** keep required/preferred source strings intact. In the same Job Reader run, add optional structured mentions with a literal skill or technology name, a source section and item index, and whether it is a direct ask, one of several alternatives, or context only. Validate the source reference and literal against the requirement before using a mention. Invalid or absent mentions use the legacy local path; they never invalidate an otherwise valid reading. No additional data goes to Job Reader.
- Normalize names case-insensitively and merge explicit aliases only. Seed the local alias list with the inventory and common technologies in existing readings. For legacy compound phrases, recognize known names at token boundaries, keeping separate technologies separate. Do not treat examples, alternatives, or mentions whose placement is unclear as hard requirements. Unrecognized text stays under **Needs review** with the original requirement; the code does not coin a skill name from arbitrary prose. Newly read explicit technologies can be tracked under their literal normalized names even when they are not in the inventory.
- Match `skills/skills-inventory.yml` technical and soft skills, certifications, and `skills_to_develop` entries. Use the current structured base CV's explicit skill items and certifications as résumé evidence, not as a proficiency score. Treat base CV items marked in progress as learning evidence, not proven experience. A broad skill does not prove a specific one; a certification does not prove hands-on administration. Keep both source references when inventory and CV disagree.

| Signal | Role prep label |
| --- | --- |
| Inventory tracks this skill as a learning target or records it as in progress | **Learn or improve**; show the existing target, not a new proficiency judgment |
| Requirement states a proficiency or hands-on expectation that the recorded level or evidence does not establish | **Practice or verify**; quote the requirement and show the recorded level or evidence. Compare only explicit levels or evidence; treat an unclear threshold as unverified, not failed. |
| Inventory records the skill, but the base CV does not show it | **Document evidence**; suggest finding a real example, never inserting a claim |
| Neither source records the skill | **Not recorded**; confirm whether it is a learning gap or an inventory gap |
| Recorded evidence supports the ask without an unresolved gap | **Evidence found**; point to what to review before the interview |
| Skill name, relationship, or coverage cannot be resolved reliably | **Needs review**; preserve the source without guessing |

Where labels overlap, show the learning or practice action first and keep the résumé evidence note underneath. Missing or unreadable baseline data is **Evidence unavailable**, not an empty skill inventory. No analysis changes `skills-inventory.yml`, `resume/master.md`, or base CV output.

## Role prep and demand

- **Role prep** uses the selected role. Default to an active interview or assessment if one exists, otherwise let Roosevelt pick from read roles. The Interviews application step links to the same role by job ID. Show direct required items first, then preferred and alternatives. Show recorded interview questions or explicit feedback as separate practice prompts only when they name a recognized skill unambiguously, even if the posting omitted that skill. Keep ambiguous free text in the interview record. Do not mine email or infer causes from rejection status. A role without a reading says so and points to the existing Read posting action.
- **Demand across postings** ranks potential learning gaps by required posting count, then preferred-only count, then skill name. Count a skill at most once per posting in its strongest bucket: direct required, preferred, or alternative. Alternatives have their own count and do not increase required or preferred totals. Role stage, interview notes, and repeated reads of the same posting never change the weight. Show the total distinct readings and source roles behind each count. Skills with only a résumé evidence issue are not promoted as learning gaps. Unrecorded skills are clearly marked unverified. Show how many readings contain unresolved requirements; do not present partial extraction as complete.
- Keep both sections separate from the existing Skills inventory. Reuse existing dashboard components. Show empty, unavailable, and partial coverage states without changing other tabs. Layout and breakpoint details are the builder's call within the existing design system.

## Local job and workspace output

- Use one local analysis shared by the Skills view and the report writer. Project the Skills view from current sources when it loads, so corrections to the inventory or interview notes do not require rereading a posting. Do not launch providers from a view.
- Job Reader publishes independently and queues the local **Skill Gaps** run. The dashboard's Skills tab also has a **Run Skill Gaps** action that uses the same job to refresh from the current inputs. The run never refetches postings, changes the selected role, or starts CV Adapter. Show its own running, succeeded, and failed states. Run one refresh at a time; if new input arrives during a refresh, coalesce requests into one fresh pass after it.
- Skill Gaps reads published requirements, the inventory, and recorded résumé evidence. Neither model receives the gap output: Job Reader sees only the posting as job input, and CV Adapter still receives only the published reading and base CV as evidence. Show the advisory result beside the existing Read and Tailor states in Interviews. A failed gap run does not mark the reading failed or block tailoring.
- On success, atomically replace `skills/job-skill-demand.generated.md`. Keep the last good report if refresh fails. Include generation time, coverage, ranked gaps, and source references. Keep the generated report out of Git and shared indexes. Do not duplicate résumé text or private interview notes in it. Supply one local refresh command for workspace-only use.

## Acceptance

1. Two valid postings requiring the same aliased tool contribute two required hits, even if one is closed or is reread. Preferred or alternative mentions and unrelated interview notes cannot inflate that count.
2. A compound requirement separates its tools. “Meraki or equivalent” is not a hard Meraki requirement. An unknown literal technology in a new reading appears as **Not recorded**, without editing the inventory.
3. The same skill can be urgent in role prep and uncommon overall. A generic rejection contributes no prep finding. A question about a named skill appears only under its role.
4. A missing inventory, an invalid reading, and a refresh write failure have distinct visible outcomes. Tailoring remains available when it was already available before the new stage.
5. An inventory correction changes the dashboard on reload. The **Run Skill Gaps** action and the workspace refresh command update the readable report from current data without refetching a posting. A dashboard rerun has its own visible outcome and cannot start a provider call or modify any input file.
6. A new read published during a refresh is included in the next pass. A manual rerun during a refresh cannot overwrite a newer report with stale results.
7. Verify with local fixtures and a browser on desktop and narrow widths. No live job scan, Gmail read, or model request is needed.
