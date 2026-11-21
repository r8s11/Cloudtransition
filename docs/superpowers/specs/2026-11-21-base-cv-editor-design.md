# Base CV editor — design

_Status: ready for Roosevelt's approval · approach 1 (form editor over `resume/master.md`) selected by Roosevelt_

## Intent

Roosevelt wants one place on the dashboard to see and change his work history, skills and certifications as he learns and works. One saved edit should update the master résumé, the structured copy the agents tailor from, and whichever of his four ready-to-send résumés he ticks. He stays the only source of claims: nothing becomes résumé experience unless he saved it.

## Decided in conversation

1. **Edit once, update both.** A saved edit changes `resume/master.md`, rebuilds `workspace/agents/cv-adapter/outputs/base-cv.json`, and offers the change to the ready-to-send résumés.
2. **Per-résumé preview and tick.** Each résumé shows exactly what would change. Only ticked résumés change; the rest stay byte-identical.
3. **A skill that fits no existing row gets a new row** in that résumé (if ticked).
4. **Re-export only ticked résumés** to Word and PDF.
5. **Flag any résumé that grows past two pages** before Roosevelt approves it.
6. **Master-only roles never reach a ready-to-send résumé** (Two Sigma, PSM Partners, Pillar, the Jounce date exception and the IT Management Playbook stay as the master header defines them).
7. **Failed save, rebuild or export is shown, never hidden**, and the edit being worked on is kept.
8. **Optional agent wording step for new work history.** Roosevelt enters the facts; an agent may suggest résumé-style bullet wording; Roosevelt approves before it saves. The agent may rephrase only what he entered: no new numbers, tools, results or employers.

## Goals

- A **Base CV** tab (Career group) showing certifications, the skills table, roles with bullets, military service and projects, read live from `resume/master.md`.
- Edit: add, change or remove a skill item, move a skills-table item between its “currently building” tail and the claimed items (the skills list, not experience bullets), add or edit a role, add or edit a bullet, add or edit a certification or project.
- Save writes only the lines that changed, then rebuilds the agent copy locally (no model call) and shows the per-résumé preview.

## Non-goals

- No automatic claims from Skill Gaps, Job Reader, CV Adapter or any agent. Suggestions never save on their own.
- No change to tailored per-posting résumés in `resume/tailored/`, to summaries, headlines or ATS keyword comments (summaries live in variants only, per the master header). Roosevelt edits those by hand.
- No monthly roll-forward of variants (new `YYYY-MM` copies, archive moves). The editor works on the newest existing file for each of the four variants.
- No change to `skills/skills-inventory.yml` (proficiency levels). Skill Gaps already reads both files.
- No LinkedIn or GitHub profile sync.

## Anti-goals

- A ready-to-send résumé changes without a tick, or a master-only role appears in one.
- A variant's title, employer, dates or metrics stop matching the master (master header rule).
- The wording step introduces a fact Roosevelt did not enter.
- A concurrent edit to `master.md` (by Roosevelt in an editor or by an agent) is silently overwritten.

## Approaches (picked: 1)

1. **Form editor over `master.md` — picked.** Parse the master's known sections, edit only changed lines, rebuild locally, preview per résumé. Keeps the Markdown files and the existing résumé rules; matches the dashboard's line-targeted tracker editor (`core/interview_editor.py`). Cost: the rebuild script needs cleanup first.
2. **Structured data source (YAML) generating all résumés.** More reliable propagation, but a large migration that must encode each résumé's row names, order and trimming, and changes the hand-edited workflow.
3. **Plain text editor with diff preview.** Smallest, but no reliable row fitting and an easy way to break the agent copy.

## How it works

### Reading and saving the master

- Parse the sections `build_base_cv.py` already understands: Certifications, Technical Skills table (rows with `currently building:` tails), Professional Experience roles (`### title`, `**Employer** — location | start – end`, bullets with `**bold**` emphasis), Military Service, Projects. Anything the parser cannot read is shown as an error with its line, and that section is read-only until fixed by hand.
- Each save sends the master's content hash it was based on. If the file changed since, the save is refused with a visible conflict and the unsaved edit stays in the form (same idea as `expected_status` in the tracker editor).
- Writes go through the existing `_FILE_WRITE_LOCK` + `_atomic_write`. Only the changed lines change; the HTML comment header, `Last updated` line and all other text are preserved, except that `Last updated` is set to the save date.
- Validation at save: dates in the master's existing `Mon YYYY` / `YYYY` forms, start not after end, no empty bullets or items, no pipe characters inside table cells, role headings unique by title + employer + dates.
- A new role chooses its position by start date and whether it is master-only.

### Rebuilding the agent copy

- `build_base_cv.py` becomes a deterministic local rebuild: real build time instead of the hardcoded `built_at`, no stale `build_note`, source line numbers computed from the current file rather than fixed lists, and a contact-line match on the master's actual email pattern (the script still looks for an old address and would fail today).
- **My call:** keep `evidence_gaps`, because CV Adapter reads the whole base CV and existing tailored outputs cite it. Each “absent” entry gets the search terms it is about; the rebuild drops an entry once the master mentions any of them (today `ai_tools` is already stale). Rules that are not gaps, such as “the civil service title is not his title”, move into `constraints`. The `constraints` block keeps its rules with line references computed.
- **My call:** the **Build base CV** runner card switches from a CV Adapter model run to this local script (no model, $0), so there is one way to build the copy. CV Adapter's tailoring input does not change.
- Rebuild failure leaves the previous `base-cv.json` in place and shows why; the master save itself is not rolled back.
- **My call — save is two steps.** Step 1 saves the master and rebuilds the agent copy. Step 2 applies each ticked résumé separately. A résumé that fails its check or write stays listed as **Not applied** with the reason and a retry; the master and other résumés are not rolled back. Leaving the tab with unapplied résumés warns first.

### Ready-to-send résumé preview

- For each of `it-support-tech`, `service-desk`, `systems-infra`, `devops-cloud`, use the newest `resume/<variant>/resume-YYYY-MM-<variant>.md`.
- Skills: **my call** — choose the résumé row that contains the most items from the same master row; if none, the row containing the item. The preview names the chosen row and lets Roosevelt pick a different row or **New row** before ticking. No stored mapping table. Moving an item out of “currently building” moves it within its row; a new item is appended at the end of the claimed items (before any “currently building” tail).
- Work history: a new or edited bullet is offered only to résumés that already contain that role; a new role is offered to all four unless it is master-only, placed by start date. **My call:** a new bullet goes at the end of the role in the master unless Roosevelt moves it up or down in the form, and at the end of the role in each ticked résumé.
- **Edited bullets (Roosevelt's decision):** résumés often reword master bullets, so for each résumé that contains the role, show the résumé bullet in that role closest to the edited one (text similarity) beside the new master wording. Ticking replaces that one bullet with the new master wording; unticked keeps the résumé's wording. A role with no similar bullet shows **Not matched** and offers nothing. The metric check still runs after replacement.
- Certifications follow the same per-résumé tick.
- The preview shows each résumé's diff, a tick box (default unticked), and a note when nothing applies.
- After applying ticked changes, run the existing check: every variant title, employer line and `N+`/`N%` metric appears in the master; master-only roles are absent. A failed check blocks that résumé's write.

### Export and page count

- Export each ticked résumé with `resume/build.sh` logic for that single file (Word via pandoc, PDF via headless Chrome), into the month folder its source belongs to.
- Report the PDF page count. Over two pages is flagged before Roosevelt confirms the résumé write; he can untick it or apply anyway.
- Export failure keeps the updated Markdown and shows the error; the old exports are not deleted.

### Optional wording step

- Only for new or edited work-history bullets. Roosevelt fills the facts (what he did, tools, numbers, outcome) and may press **Suggest wording**.
- A CV Adapter run receives only those facts and writes one suggestion into a per-run staging folder, like Job Reader; no access to other files' contents is needed beyond its memory index.
- A local check rejects a suggestion that contains a number, tool name, employer or product not present in Roosevelt's facts (number match plus the Skill Gaps alias list and capitalized-term comparison). Rejections are shown with the reason; Roosevelt can edit his facts and retry, or write the bullet himself.
- Accepted wording lands in the form, not the file; it saves only when Roosevelt saves.
- The run uses the existing provider picker and usage gate; the tab works fully without it.

## Acceptance

1. Moving Docker from “currently building” to experience updates the master row and the rebuilt `base-cv.json`; the preview shows the change in DevOps and Systems and a proposed new Scripting row in IT Support Tech; only ticked résumés change and re-export.
2. A stale save (master changed since the form loaded) is refused and the form keeps the edit.
3. Adding a bullet to Two Sigma never offers a ready-to-send résumé.
4. A résumé update that fails the title/employer/metric check is not written.
5. An export over two pages is flagged before confirmation.
6. A wording suggestion with an added number or tool is rejected; an accepted suggestion only fills the form.
7. Rebuild failure leaves the previous `base-cv.json` and shows the error.
8. Desktop and 390px browser checks on an isolated copy of the résumé folder; no live model call except an explicitly started wording run.

## Left to the builder

- Exact form layout, within the dashboard's existing card, list–detail and form components.
- How the preview diff is rendered.
- Parser structure, as long as unknown content is never rewritten.
