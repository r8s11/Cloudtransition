# Job Skill Demand Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Run local Skill Gaps after a published posting or on demand, showing role prep, ranked demand, and a matching workspace report.

**Architecture:** Job Reader adds optional literal skill mentions to its existing publication contract. A pure local analyzer compares saved readings with current workspace evidence. The existing dashboard runner launches a fixed Python command for that same analysis; read-only views use the core directly.

**Tech Stack:** Python, PyYAML, FastAPI, Jinja2, vanilla JavaScript, pytest. No new dependency, provider, or listener.

**Spec:** [Job skill demand and interview prep](../specs/2026-11-21-job-skill-demand-design.md), approved by Roosevelt, including a separately rerunnable local job.

## Global constraints

- Published JSON is the only posting input. No model context crosses the Skill Gaps boundary. Do not refetch postings or start CV Adapter on refresh.
- Read existing postings, including closed roles. Do not count status, interviews, duplicate postings, or unread leads as new demand.
- Distinguish evidence unavailable from not recorded. Never change proficiency, tracker status, résumé, or existing CV inputs and gates.
- Use existing dashboard components, same-origin writes, 44px touch targets, and cache-busted changed assets. Escape all upstream text. Only validated `http`/`https` source URLs may become external links.
- Scope verification to touched paths plus the dashboard's documented release checks. Use a scratch server and synthetic sources for UI testing; no live provider, Gmail, or production restart.
- Use omp's selective `commit` namespace for each completed task. Do not stage unrelated work. Paths below are repo-relative. Test commands run from the repo root.

## File map

| Files | Responsibility |
| --- | --- |
| `.opencode/agents/job-reader.md`, `dashboard-app/core/config.py`, `dashboard-app/core/agents.py` | Add bounded optional, source-indexed mentions to Reader; normalize at publication and read time |
| `dashboard-app/core/skill_gaps.py`, `dashboard-app/core/skill_gap_aliases.py` | Local source validation, identity, matching, evidence decisions, aggregate and role prep |
| `dashboard-app/scripts/skill_gaps.py` | CLI and fixed shell runner command; serialized, atomic Markdown report |
| `dashboard-app/routes/runs.py`, `dashboard-app/templates/pages/run.html` | Register automatic/manual runs, coalesce overlap, preserve independent run state |
| `dashboard-app/routes/pages.py`, `dashboard-app/templates/pages/skills.html`, `dashboard-app/templates/_skill_gaps.html`, `dashboard-app/static/skill-gaps.js`, `dashboard-app/static/skills.css` | Two sections, role selection, shared runner, component refresh |
| `dashboard-app/templates/pages/interviews.html`, `dashboard-app/templates/index.html` | Link advisory step by job ID, load scoped assets |
| `.gitignore`, `second-brain/brain.py`, `visual-second-brain/refresh-index.py`, `dashboard-app/README.md`, `LEARNING.md` | Keep report and lock out of Git and generated report out of shared indexes; document refresh |
| `dashboard-app/tests/test_skill_gaps*.py`, existing Reader/runner and Interviews suites | Source, ranking, report and UI contract fixtures; protect unchanged CV behavior |

## Task 1: Publish bounded mentions without changing existing readers

**Files:** `.opencode/agents/job-reader.md`, `dashboard-app/core/config.py:461-485`, `dashboard-app/core/agents.py:662-763`, `dashboard-app/tests/test_agents_runner.py`.

**Interfaces:** `literal_skill_in(name: str, text: str) -> bool` and `normalize_skill_mentions(data: dict) -> list[dict]` in `core/agents.py`. Input and sanitized rows contain `name: str`, `section: Literal['required_skills', 'preferred_skills']`, `index: int`, and `kind: Literal['direct', 'alternative', 'context']`. No skill-task context in this payload.

- [ ] **Red:** Extend staged Reader tests: one valid literal, one fabricated literal, one invalid index, one boolean index, one invalid `kind`, and one absent or malformed mentions list. Keep the source arrays verbatim and require publication to succeed without the invalid optional rows. Include a `Meraki or equivalent` row; the prompt contract must not make Meraki a mandatory product.
- [ ] Run `cd dashboard-app && venv/bin/python -m pytest tests/test_agents_runner.py -q -k 'reading or skill_mention'`. Expect the new sanitized-output cases to fail before the implementation.
- [ ] **Green:** Have the resolved prompt request `skill_mentions` in addition to the four existing arrays. Ask for separate named technologies in compound requirements, literal text from the array entry, zero-based index, and `context` for illustrations/logistics. `alternative` includes “or equivalent” and “several of”; keep the original phrase. Guard the optional field in the existing publication path, strip invalid entries rather than rejecting the valid reading, and keep position references tied to the original arrays. Use the same helper for historical reads. Match casefolded, whitespace-normalized literal text with boundaries, not substring containment. Apply the same token joiners for names as for legacy matching (`+`, `#`, `.`, `-`, `_`). Preserve real `C++`, `C#`, `.NET`; do not match `SQL` inside `NoSQL`.

```python
if not isinstance(entry, dict):
    continue
section, index, kind, name = (entry.get(k) for k in ("section", "index", "kind", "name"))
if not isinstance(section, str) or section not in ("required_skills", "preferred_skills"):
    continue
if not isinstance(kind, str) or kind not in ("direct", "alternative", "context"):
    continue
items = data.get(section)
if not isinstance(items, list) or type(index) is not int or not 0 <= index < len(items) or not isinstance(items[index], str):
    continue
if not isinstance(name, str) or not 1 <= len(name.strip()) <= 96 or not literal_skill_in(name, items[index]):
    continue
clean.append({"name": name.strip(), "section": section, "index": index, "kind": kind})
```

Read only the first 240 mention rows (use a bounded iterator). Require the containing reading's existing maximum size. Leave `READING_FIELDS`, `_stage_job_reading`, CV Adapter prompts and inputs, and Job Reader permission lists unchanged. If prompting or validation cannot identify placement, omit the mention instead of guessing. Use valid rows per source; a source with no valid rows goes through legacy matching.
- [ ] Rerun the focused Reader suite plus `tests/test_job_reader_permissions.py` without launching a Reader job. Commit `feat: attach source-linked skills to job readings`.

## Task 2: Match local evidence and rank distinct postings

**Files:** `dashboard-app/core/skill_gaps.py`, `dashboard-app/core/skill_gap_aliases.py`, `dashboard-app/tests/test_skill_gaps.py`.

**Interface:** `analyze(*, readings_dir: Path, inventory: dict | None, base_cv: dict | None, jobs: dict | None) -> dict`. Return `roles` keyed by job ID (`company`, `title`, `source_url`, `requirements`, `interview_prompts`, `has_reading`), `ranking` (list of `skill`, `required`, `preferred`, `alternative`, `source_roles`, `unverified`), and `coverage` (`readings`, `invalid`, `unresolved`, `inventory_available`, `base_cv_available`, `readings_available`). Each requirement contains original `text`, `index`, `section`, `kind`, `skill`, `label`, and source references identifying the inventory section/name or CV source lines, not copied résumé text. Return `role_aliases` (duplicate URL job ID → retained job ID) and `default_job_id`. Status fields and default selection use tracker rows, not inferred interview outcomes. `load_current() -> dict` owns safe file loading for the CLI. `load_current(*, inventory=..., jobs=...)` accepts explicitly passed snapshots from `build_context` without rereading them; use a sentinel to distinguish omitted from `None`.

- [ ] **Red:** Write minimal valid posting and inventory factories in `tests/test_skill_gaps.py`. Set fixtures with `tmp_path`; not live files. Add cases for aliases, preserved literal unknowns, technology lists, alternatives, ties, invalid file accounting, fragment dedup and newest timestamp, a closed role, an unread role, and a note about a skill missing from the posting. Include missing inventory vs empty-but-valid data, unsupported hands-on expectations, and inventory/CV disagreements. Exact core assertions:

```python
result = analyze(readings_dir=out, inventory=inventory, base_cv=base, jobs=tracker)
assert result["coverage"]["readings"] == 2
assert result["coverage"]["invalid"] == 1
intune, = [row for row in result["ranking"] if row["skill"] == "Intune"]
assert (intune["required"], intune["preferred"], intune["alternative"]) == (2, 0, 0)
meraki, = [row for row in result["ranking"] if row["skill"] == "Meraki"]
assert meraki["required"] == 0 and meraki["alternative"] == 1
assert result["role_aliases"]["duplicate-role"] == "retained-role"
assert result["roles"]["unread-role"]["has_reading"] is False
assert result["roles"]["rejected-role"]["interview_prompts"] == []
```

Run `dashboard-app/venv/bin/python -m pytest dashboard-app/tests/test_skill_gaps.py -q`. Expect missing analyzer or a behavioral assertion failure.
- [ ] **Green:** Load only plain bounded `*.json` published files; skip traversal/resolved paths outside the outputs directory, bad slug/filename, missing/unsafe URL, non-object, or invalid required contract. Count each skipped file. A missing output directory is a first-run empty state; an unreadable existing directory is unavailable. Reuse Reader's contract validation without allocating sections for display. For duplicate URLs use `urlsplit`/`urlunsplit`, lowercase scheme and hostname, remove only fragments, keep query, and reject credentials and invalid ports. Use UTC-comparable parsed provenance timestamps with job ID as stable tie-break; missing date sorts last. A duplicate keeps its tracker identity and notes, but uses the retained reading; counts use the retained ID only.
- [ ] Seed explicit mappings with `Azure AD`/`Azure Active Directory`/`Microsoft Entra ID` → `Entra ID`, `MS Intune`/`Microsoft Intune` → `Intune`, `Office 365`/`M365`/`Microsoft 365` → `Microsoft 365`. Do not merge on-prem `Active Directory` or general `Azure` into `Entra ID`. Add named technologies verified in existing readings with unambiguous names; ignore ambiguous short forms unless the literal context disambiguates (e.g. bare `365`). Inventory/CV names qualify as additional exact literals. Resolve longer terms before overlapping short terms; separate non-overlapping products. For legacy sources only count named direct asks or clearly equivalent/alternative mentions. A phrase with an unresolved alternative or example must not become hard demand. Use explicit markers in context around the candidates, retain every unresolved clause, and test “several of”, “or equivalent”, “e.g.” and “such as”; do not infer from responsibilities or invent names. A structured literal may introduce a new name; keep uncertainty instead of treating it as absent knowledge.
- [ ] Apply the spec's label table in precedence order: unavailable baseline prevents absence claims; then explicit learning target/in-progress; unmet *explicit* level or hands-on evidence gets **Practice or verify**; inventory-only evidence gets **Document evidence**; neither gets **Not recorded**; supported gets **Evidence found**. Ambiguous strings and thresholds get **Needs review**. Keep learning and résumé evidence notes independently. Base CV lookup uses `skills[].items`, `skills[].in_progress`, `certifications[].name`, and explicit supporting experience lines when available. Do not equate a cert with hands-on. A missing/malformed YAML or JSON gets an unavailable flag, not `{}`; if base CV carries `source.sha256`, do not use a mismatched master as current proof. Preserve existing Skills inventory view even when the advisory inputs are incomplete.
- [ ] Count unambiguous mentions at the strongest kind in each retained posting (`direct required > preferred > alternative`); context never counts. Only potential learning gaps get ranked, not résumé-only issues. Use unique job IDs per `(skill_key, bucket)`, and order by `(-required, -preferred, skill.casefold())`. Count all valid retained postings in the denominator, including those without recognized skills. Display unresolved reading count after validation.

```python
strength = {"required": 3, "preferred": 2, "alternative": 1}
key = (posting_id, canonical_skill_key)
if key not in strongest or strength[bucket] > strength[strongest[key]]:
    strongest[key] = bucket
```

- [ ] Build role selection from read jobs plus tracked roles, including closed and without a read; select the first active interview or assessment using existing status ordering, then sorted read roles. Keep each tracked role's `interview_questions` and explicit skill-naming feedback lines as role-local prompts; a bare rejection or logistical note adds nothing. Match prompt text only to clear local names and display the original line to let Roosevelt judge it. Never contribute that result to aggregate counts. Do not print notes or contact details in errors or the report.
- [ ] Rerun `test_skill_gaps.py`; commit `feat: rank job skill gaps from local evidence`.

## Task 3: Publish the report and expose independent runs

**Files:** `dashboard-app/core/skill_gaps.py`, `dashboard-app/scripts/skill_gaps.py`, `dashboard-app/core/config.py`, `dashboard-app/routes/runs.py`, `dashboard-app/templates/pages/run.html`, `.gitignore`, `second-brain/brain.py`, `visual-second-brain/refresh-index.py`, `dashboard-app/tests/test_skill_gaps_run.py`.

**Interfaces:** `render_report(analysis: dict, generated_at: datetime) -> str` and `refresh_report(output: Path) -> dict` in `core/skill_gaps.py`; fixed shell runner ID `skill-gaps`; same POST `/api/skills/run` body `{"skill":"skill-gaps"}` and GET `/api/skills/runs` polling as other local tools. CLI `dashboard-app/venv/bin/python dashboard-app/scripts/skill_gaps.py` from repo root. Run status is separate from Job Reader, with existing `running`, `done`, `failed` values. Only the in-process coalescer needs to know whether a fresh pass is owed.

- [ ] **Red:** Write temporary-root tests for CLI/report output with two ranked rows and counts, report escaping, exclusions, unavailable input/writer failure leaving last good bytes, no alteration of sources, and CLI exit status. Mock the launch executor for route tests. Use fixture synchronization events (not sleeps) to finish a second Reader publish during a local refresh, then assert exactly one fresh pass; simulate both input changes and a manual rerun. Assert a failed gap run cannot alter Reader result or tailor eligibility, invalid publication does not request a gap run, manual POST rejects model/effort override and missing CSRF, and only fixed local argv is dispatched. Verify existing busy-agent behavior remains 409. Test two starts in one clock second to confirm the newest Skill Gaps run wins polling.
- [ ] Run `dashboard-app/venv/bin/python -m pytest dashboard-app/tests/test_skill_gaps_run.py -q`; expect missing route or reporter behavior.
- [ ] **Green:** CLI imports `core` using the existing scripts' dashboard root setup, uses `config` paths at call time, and no network or model client. Take a process-wide advisory `fcntl.flock` on `skills/.job-skill-demand.lock` **before** snapshot/read/write so a simultaneous CLI cannot publish stale data. Release via the file context; never unlink the lock file. `refresh_report` loads sources inside the lock, calls `render_report` and `_atomic_write`, and raises a safe error for unreadable core inputs that would replace meaningful data with an empty report. Partial coverage can produce a report where the remaining evidence supports it; distinguish that from fatal I/O. Use explicit HTML escaping or Markdown literal escaping for all external values and percent-encode link delimiters after URL validation. Don't write résumé or private tracker excerpts to report or run output. CLI exit 0 prints generation/count summary, exit 1 prints a safe diagnostic to stderr and preserves output.

```python
with lock_path.open("a", encoding="utf-8") as lock:
    fcntl.flock(lock, fcntl.LOCK_EX)
    analysis = load_current()
    coverage = analysis["coverage"]
    if not coverage["readings_available"] or not (
        coverage["inventory_available"] or coverage["base_cv_available"]
    ) or (coverage["invalid"] and not coverage["readings"]):
        raise ValueError("Skill Gaps report not updated: source data unavailable.")
    _atomic_write(output, render_report(analysis, datetime.now(timezone.utc)))
return analysis
```

- [ ] Add `"skill-gaps": {"label": "Run Skill Gaps", "blurb": "Refresh role prep and demand from saved inputs.", "icon": "▤", "kind": "shell", "argv": [sys.executable, "dashboard-app/scripts/skill_gaps.py"]}`. Register it in Run → Local tools, not the Interviews agent model pickers. Reuse the existing log/output record schema. Extract the reserve/log/trim/start block of `api_skill_run` into shared internal helpers; all existing caller validation stays where it is. The fixed auto path builds the same shell spec from config, not request data, and enqueues only after `_finish_job_reading` has atomically published. Invoke it after the publication lock is released. Do not nest `_FILE_WRITE_LOCK` and `_RUNS_LOCK`. If Skill Gaps cannot be reserved/logged, surface its sanitized error independently in Reader output without changing Reader status or blocking CV, and allow manual retry.
- [ ] Under `_RUNS_LOCK`, a busy `skill-gaps` request sets one pending bit and returns the current run with `coalesced: true` to the manual caller. For ordinary runners return unchanged 409. At Skill Gaps completion, log terminal status and consume the pending marker and reserve the successor before releasing the lock, then start its worker outside the lock. Do not lose the pending marker on a normal failed command; reserve one fresh pass if input arrived. If worker/log I/O fails, clear the active slot, record the failure where possible, and do not retry infinitely. Sort same-second in-memory run events with newest insertion first. Continue to use the existing Run polling/Output dialog; no second job registry.

```python
# In the lock, after completing the active local run and clearing its slot:
if entry["skill"] == "skill-gaps" and _skill_gaps_pending:
    _skill_gaps_pending = False
    successor = _reserve_fixed_skill_gaps_locked()
# Launch successor outside the lock, if reserved.
```

- [ ] Add exact ignore entries `/skills/job-skill-demand.generated.md` and `/skills/.job-skill-demand.lock`, and exact generated-report path exclusions in the Visual Second Brain and the curated Second Brain maps. Test neither index opens the report. Do not add a broad `skills/` exclusion or index job content to a new store.
- [ ] Rerun `test_skill_gaps_run.py`, plus `dashboard-app/venv/bin/python -m pytest dashboard-app/tests/test_agents_runner.py dashboard-app/tests/test_run_engine.py dashboard-app/tests/test_interview_agents.py -q`. Commit `feat: run skill gaps independently of CV tailoring`.

## Task 4: Render role prep and demand, then verify the workflow

**Files:** `dashboard-app/routes/pages.py`, `dashboard-app/templates/_skill_gaps.html`, `dashboard-app/templates/pages/skills.html`, `dashboard-app/templates/pages/interviews.html`, `dashboard-app/static/skill-gaps.js`, `dashboard-app/static/skills.css`, `dashboard-app/templates/index.html`, `dashboard-app/tests/test_skill_gaps_views.py`, `dashboard-app/README.md`, `LEARNING.md`.

**Interfaces:** `GET /skills/gaps?skill_job=<jid>` returns the cache-disabled analysis fragment, with selected role ID or default; `/?skill_job=<jid>#skills` opens the tab and same target. Use fixed `data-skill-gaps` container, `data-skill-gap-role` native select, and `data-run-grid data-skills="skill-gaps"` for controls outside the fragment. Show the last finished run from `_last_finished_run("skill-gaps")` after restart until the live controller sees a newer run. Keep existing inventory `build_skills_view` payload and render unchanged.

- [ ] **Red:** Use FastAPI `TestClient` with temporary source fixtures and cold-provider/catalogue guards. Assert a query for a closed role renders that named prep view, missing-reading text names the Read posting action, demand counts and sources are still present independently, and malformed/unknown role yields a visible selection fallback. Assert raw `<script>` in a posting renders inert and a non-HTTP URL creates no link. Verify the Skills warning state on malformed inventory input, and old Read/Tailor states, buttons and routes still work. Use DOM attributes and consumer-visible copy, not incidental style or source-string checks. Run `dashboard-app/venv/bin/python -m pytest dashboard-app/tests/test_skill_gaps_views.py -q`; expect missing fragment/markup.
- [ ] **Green:** Safely load the inventory once for page context and project gaps from current inputs. Use `select_gaps_role(analysis: dict, requested: str | None) -> dict` in `core/skill_gaps.py` for both routes: validate slug, look up the exact ID, otherwise return the default with an unknown-role notice when a user asked for one. Don't infer a filename from request input. Render two peer sections using existing cards, with the role selector and evidence actions on one side and demand/count/source disclosures on the other. Use existing badge levels only where supported; no fabricated proficiency percentages. For no reading link to `/#interviews` with existing Read posting guidance. Include safe source links and pointers to the existing inventory or learning target; keep plain references when the file viewer restricts access. Responsive layout stacks with prep before demand. Preserve the Skills inventory and checkpoint sections underneath.

```jinja
<div class="run-grid" data-run-grid data-skills="skill-gaps" aria-busy="true"></div>
<div data-skill-gaps>{% include "_skill_gaps.html" %}</div>
```

- [ ] Insert an advisory **Skill Gaps** row in the Interviews pipeline between Read and Tailor. Link to `/?skill_job={{ a.agent.job_id|urlencode }}#skills` when an available ID exists; no control changes to Tailor. Use the existing Interviews pipeline fragment, so the row works after Job Reader completes and for dynamically inserted entries without new selectors in deck state. Keep batch filtering unchanged. Check `static/interviews.js` pipeline refresh hook for index-dependent logic before insertion.
- [ ] Listen for role selection and `runner:finished` (a successful Job Reader publication or Skill Gaps run) in `static/skill-gaps.js`; request only `/skills/gaps` and leave the Run card and Skills inventory mounted. Keep selected job ID and keyboard focus; abort the previous request and guard against out-of-order responses. Failed fetch leaves the last visible analysis and announces an error. If Skills is hidden, mark the fragment dirty and refresh on its next activation (observe `#page-skills`'s `active` class so direct links and keyboard tab changes work). Last completed run and action state come from the shared runner, not fragment replacement. Update the static asset versions in `templates/index.html`.

```javascript
const url = new URL("/skills/gaps", location.origin);
if (jobId) url.searchParams.set("skill_job", jobId);
const response = await fetch(url, { signal: controller.signal });
if (!response.ok) throw new Error(`Skill Gaps HTTP ${response.status}`);
```

- [ ] Add report and CLI usage to `dashboard-app/README.md` and `LEARNING.md`. Include difference between selected-role interview prep, distinct-read demand, and skill evidence; explain stale report and no-model behavior. Do not create or edit Base CV UI in this plan.
- [ ] **Verify:** Rerun the targeted Skills/Reader/runner/Interviews tests; then `cd dashboard-app && venv/bin/python -m pytest tests/ -q` per project guide. Use a scratch dashboard server on loopback (not :8000) with temporary tracker, inventory, base CV, report and outputs; isolate provider routes and return fixture data. Browser at 1280px and 390px: select role by keyboard, show required and preferred counts, inspect source links, click the manual run, observe independent status and refreshed output, navigate via Interviews, simulate a report failure and confirm Last good remains and Tailor stays enabled. Save screenshots and run receipts from the scratch app without personal data; remove throwaway harness files. Run `trail check` before commits. Commit `feat: show role prep and skill demand in the dashboard`.

## Spec coverage and handoff

- Acceptance 1–3: Task 1 preserves extraction provenance; Task 2 covers buckets, duplicates, alternatives, unknowns and role-only prompts.
- Acceptance 4–6: Tasks 2–4 cover unavailable data, run isolation, atomic report, refresh on latest sources, coalescing and unchanged tailoring.
- Acceptance 7: Task 4 verifies the actual Skills and Interviews surfaces with isolated local data.
- Base CV editing has its own design and approval. Do not make Skill Gaps wait for it.
