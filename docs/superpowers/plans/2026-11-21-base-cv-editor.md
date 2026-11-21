# Base CV Editor Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A dashboard **Base CV** tab that edits `resume/master.md`, rebuilds the agent copy locally, and offers each change to the four ready-to-send résumés, which Roosevelt ticks, applies and re-exports.

**Architecture:** One master parser and line editor in `dashboard-app/core/master_resume.py` is shared by the dashboard and by `build_base_cv.py`. Variant proposals, checks and writes live in `core/resume_variants.py`; Word/PDF export in `core/resume_export.py`; the optional wording run in `core/cv_wording.py`. A new `routes/base_cv.py` exposes a stateless two-step save: save the master, then apply per résumé.

**Tech Stack:** Python 3, PyYAML, FastAPI, Jinja2, vanilla JavaScript, pytest, pandoc and headless Chrome (already used by `resume/build.sh`). No new dependency.

**Spec:** [Base CV editor design](../specs/2026-11-21-base-cv-editor-design.md), approved by Roosevelt.

## Global constraints

- `resume/master.md` stays the source of truth. Edits rewrite only the lines they own; the HTML comment header, unknown sections and blank lines are preserved byte-for-byte except `Last updated: YYYY-MM-DD`.
- Every master write uses `_FILE_WRITE_LOCK` + `_atomic_write` and requires the base SHA-256 the form loaded; a mismatch returns 409 and writes nothing.
- A ready-to-send résumé changes only on an explicit per-résumé apply request. Master-only roles and projects are never offered.
- Variant titles, employer lines and `N+`/`N%` metrics must appear in the master after every variant write, and master-only role/project names must not appear; a failed check writes nothing.
- No model call except an explicitly started **Suggest wording** run through the existing run endpoint and usage gate.
- Build in an isolated worktree from `main`. `main` has many uncommitted overlapping dashboard edits (`routes/runs.py`, `routes/pages.py`, `templates/index.html`, `core/config.py`); integrate with the `merge-feature-into-dirty-main` skill, never by committing those edits.
- Tests use temporary copies of `resume/` and `workspace/agents/cv-adapter/`; never the live files. Browser checks use a scratch server with provider routes blocked (`dashboard-audit-isolate-provider-routes`).
- 44px touch targets, escaped text, cache-busted `?v=` for changed assets. Commit each task with omp's selective `commit` namespace.

## File map

| Files | Responsibility |
| --- | --- |
| `dashboard-app/core/master_resume.py` | Parse master sections with line numbers; apply typed edits as line changes; validation; content hash |
| `workspace/agents/cv-adapter/scripts/build_base_cv.py` | Local rebuild using the shared parser; computed provenance; recomputed `evidence_gaps`; atomic output |
| `dashboard-app/core/resume_variants.py` | Find newest variant files; propose and apply per-résumé changes; consistency check |
| `dashboard-app/core/resume_export.py` | Export one variant to Word/PDF via temp files; PDF page count |
| `dashboard-app/core/cv_wording.py` | Stage facts; validate a staged suggestion against the facts |
| `dashboard-app/routes/base_cv.py`, `app.py` | Save, preview, apply, facts endpoints |
| `dashboard-app/core/config.py`, `routes/runs.py`, `.opencode/agents/cv-adapter.md` | `cv-base` becomes a local shell card; new `cv-wording` card with staging and post-run validation |
| `dashboard-app/templates/pages/base-cv.html`, `static/base-cv.js`, `static/base-cv.css`, `templates/index.html`, `routes/pages.py` | Tab, forms, preview, apply and export states |
| `dashboard-app/tests/test_master_resume.py`, `test_base_cv_rebuild.py`, `test_resume_variants.py`, `test_resume_export.py`, `test_base_cv_routes.py`, `test_cv_wording.py` | Behavior tests on temp fixtures |
| `dashboard-app/README.md`, `MONEY.md`, `resume/CLAUDE.md` | Router and workflow notes |

Shared fixture: `dashboard-app/tests/fixtures/base_cv/` holds a trimmed copy of the current `resume/master.md` (three roles including one master-only, the skills table with a `currently building:` tail, two certs, Military, Projects with one master-only) and two variants (`systems-infra` with `Cloud & Identity`, `it-support-tech` without a Scripting row). Tests copy it into `tmp_path` and patch `config.WORKSPACE` and the module paths.

---

## Task 1: Master parser and line editor

**Files:** Create `dashboard-app/core/master_resume.py`, `dashboard-app/tests/test_master_resume.py`, fixture files.

**Interfaces (produced):**

```python
class MasterEditError(ValueError): ...
class MasterConflict(MasterEditError): ...  # stale base hash

def content_hash(text: str) -> str                      # sha256 hex of UTF-8 text
def parse(text: str) -> dict                             # {"certifications": [...], "skills": [...], "roles": [...],
                                                         #  "military": {...}, "projects": [...], "errors": [...]}
def apply_edit(text: str, edit: dict, *, base_hash: str, today: date) -> tuple[str, dict]
    # returns (new_text, change); change is the normalized edit plus "before"/"after" values used by previews
```

Parsed shapes (all with `line` = 1-based line):

- skill row: `{"category", "items": [str], "building": [str], "line", "tail": "currently building"|None}`; `Languages` row is a normal row.
- role: `{"key": "<title>|<employer>|<start>", "title", "employer", "location", "start", "end", "master_only": bool, "note": str|None, "heading_line", "employer_line", "bullets": [{"text", "bold": bool, "line"}]}`.
- certification: `{"name", "issuer", "date", "line"}`; project: `{"name", "text", "master_only", "line"}`.
- Unparseable lines inside a known section go into `errors` as `{"line", "section", "text"}` and mark that section read-only (`apply_edit` refuses edits there).

Edit types (closed set, validated): `skill_add {category, item, building}`, `skill_remove {category, item}`, `skill_move {category, item, to_building}`, `skill_rename {category, item, new}`, `skill_row_add {category}`, `role_add {title, employer, location, start, end, master_only}`, `role_edit {key, title?, employer?, location?, start?, end?}`, `bullet_add {role_key, text, bold, position?}`, `bullet_edit {role_key, index, old_text, text, bold}`, `cert_add {name, issuer, date}`, `cert_edit {index, old_name, name, issuer, date}`, `project_add {name, text, master_only}`, `project_edit {index, old_name, name, text}`.

- [ ] **Red:** tests for: parse of fixture (counts, the building tail, master-only flags from `_(master only … )_` notes, Jounce note preserved); unknown line in Experience reported in `errors` and editing that section raises; `skill_move` Docker out of building rewrites exactly one line (`JavaScript, …, Bash, Docker; currently building: Python, …`) and nothing else (compare all other lines); `skill_add` to a row without a tail appends to items; building tail emptied removes `; currently building:` entirely; `bullet_add` at end and at position 0 (bold renders `- **text**`); `bullet_edit` with wrong `old_text` raises; `role_add` lands in date order with blank-line spacing matching neighbors and `_(master only — omitted from variants)_` when flagged; date validation rejects `2026-11`, `Foo 2026`, start after end; pipe in a skill item rejected; stale `base_hash` raises `MasterConflict` and returns no text; `Last updated:` set to `today`; other bytes identical (assert via `difflib` that only the expected line numbers changed).
- [ ] Run `cd dashboard-app && venv/bin/python -m pytest tests/test_master_resume.py -q`; expect import error.
- [ ] **Green:** implement the parser by section bounds (`## Certifications`, `## Technical Skills`, `## Professional Experience`, `## Military Service`, `## Projects`) keeping `lines = text.splitlines(keepends=True)` so line endings survive. Reuse the regexes from `build_base_cv.py` (`^\*\*(.+?)\*\*\s+—\s+(.*)$`, the cert regex, `split_items` with parentheses) by moving them here. Dates accept `Mon YYYY`, `YYYY`, `Present`. Each edit builds its new line(s), replaces by index, then re-parses the result and compares the parsed value to the intended one; any mismatch raises instead of returning text.

```python
def apply_edit(text, edit, *, base_hash, today):
    if content_hash(text) != base_hash:
        raise MasterConflict("master.md changed since you opened it; reload to see the latest version")
    doc = parse(text)
    handler = _HANDLERS.get(edit.get("type"))
    if handler is None:
        raise MasterEditError("unknown edit type")
    lines = text.splitlines(keepends=True)
    change = handler(doc, lines, edit)          # mutates lines, returns normalized change
    _set_last_updated(lines, today)
    new_text = "".join(lines)
    _verify(parse(new_text), change)            # parsed result must show exactly the intended change
    return new_text, change
```

- [ ] Rerun the test file; commit `feat: parse and edit master résumé lines`.

## Task 2: Local base CV rebuild

**Files:** Modify `workspace/agents/cv-adapter/scripts/build_base_cv.py`, `dashboard-app/core/config.py` (`cv-base` card). Create `dashboard-app/tests/test_base_cv_rebuild.py`.

**Interfaces:** `build_base_cv.build(master_text: str, built_at: datetime) -> dict` (pure); `main(out_path)` reads the master, calls `build`, writes with temp file + `os.replace`. Consumes `core.master_resume.parse` via `sys.path.insert(0, str(ROOT / "dashboard-app"))`.

- [ ] **Red:** with the fixture master: `build` output has `built_at` equal to the passed time, `source.sha256` equal to `content_hash(master)`, no `build_note`, contact parsed from the line containing the master's email (any `@`), role ids from the existing map plus `slug(employer)` for a new employer (no `KeyError`), bullet ids sequential, `source_lines` equal to the parser's line numbers. `evidence_gaps`: an entry whose `search_terms` appear in the master (case-insensitive word match) is dropped; others are kept with their text; the civil-service rule appears under `constraints.civil_service_title`. Same input twice gives identical JSON apart from `built_at`. Write failure (read-only output dir) leaves the previous file byte-identical and exits non-zero. Skill Gaps still reads the result: `core.skill_gaps._load_base_cv()` returns it when the hash matches (reuse the existing loader in the test).
- [ ] Run `venv/bin/python -m pytest tests/test_base_cv_rebuild.py -q`; expect failures.
- [ ] **Green:** replace the inline parsing in `main` with `master_resume.parse`; keep output field names unchanged so CV Adapter and Skill Gaps keep working. Add `search_terms` to every absent/partial gap entry (e.g. `ai_tools: ["Claude", "ChatGPT", "Codex", "OpenCode", "Copilot"]`, `powershell: ["PowerShell"]`, `mfa: ["MFA", "multi-factor", "multifactor"]`, `sccm_configmgr: ["SCCM", "Configuration Manager", "ConfigMgr", "MECM"]`, `lexmark: ["Lexmark"]`, `large_wan: ["WAN"]`, `least_privilege: ["least privilege"]`, `software_packaging: ["MSI", "PSADT", "packaging"]`, `runbooks_kb_articles: ["runbook", "knowledge base", "KB article"]`, `influencing_negotiation: ["negotiat", "influenc"]`); drop `present` entries (they assert facts the parser already exposes). Move `civil_service_title` to `constraints`. Compute every `source_lines` from the parse.
- [ ] Change the `cv-base` card to a local shell runner: `"kind": "shell", "argv": [sys.executable, "workspace/agents/cv-adapter/scripts/build_base_cv.py", "workspace/agents/cv-adapter/outputs/base-cv.json"]`, blurb "Rebuild the agent copy from resume/master.md locally. No model." Remove its prompt, providers, permissions and `options`. Update `test_interview_agents.py` cases that parametrize `cv-base` as an agent card (they now assert the card is local; delete the agent-specific assertions for it).
- [ ] Rerun the new test plus `tests/test_interview_agents.py tests/test_skill_gaps.py tests/test_run_engine.py`; commit `feat: rebuild base CV locally from the shared parser`.

## Task 3: Per-résumé proposals, apply and checks

**Files:** Create `dashboard-app/core/resume_variants.py`, `dashboard-app/tests/test_resume_variants.py`.

**Interfaces:**

```python
VARIANTS = ("it-support-tech", "service-desk", "systems-infra", "devops-cloud")
def newest_variant(resume_dir: Path, variant: str) -> Path | None   # highest resume-YYYY-MM-<v>.md
def propose(variant_text: str, change: dict, master: dict) -> dict
    # {"status": "applicable"|"not_matched"|"not_offered", "reason": str,
    #  "target": {...}, "rows": [row names for skills], "before": [str], "after": [str]}
def apply(variant_text: str, change: dict, master: dict, choice: dict, *, variant_hash: str) -> str
def check(variant_text: str, master_text: str) -> list[str]   # problems; empty == ok
```

Rules:

- Skills (`skill_*`): candidate rows are the variant's `| **X** |` rows. Default target = row with the most items shared with the master row of the change; tie → first; none → the row containing the item; none → `{"new_row": master category}`. `choice` may set `row` to any existing row name or `"__new__"`. Adds append before the building tail; moves follow Task 1's line rules; new rows insert before `| **Languages** |` or at table end.
- `role_add`: not offered if `master_only`; otherwise insert in date order among the variant's roles.
- `role_edit`: offered only if the variant has a role with the old title + employer; replaces heading/employer lines (Jounce variant end date exception stays: never touch `Jul 2022` display end for Jounce).
- `bullet_add`: offered only if the variant contains the role (match on title + employer); appends to that role.
- `bullet_edit`: within the variant's role, pick the bullet with the highest `difflib.SequenceMatcher(None, a, b).ratio()` against `old_text` (bold markers stripped, case-folded); ratio < 0.55 → `not_matched`. `choice` must echo the matched bullet's current text; apply replaces that one line, keeping the variant's bold choice unless the master change set `bold`.
- `cert_*`: certifications list; `project_*`: only in variants that have `## Projects`; same closest-match rule for edits.
- Master-only roles/projects: `not_offered`.
- `check`: every `### ` title + `**Employer**` line in the variant exists verbatim in the master (Jounce end-date exception allowed); every `\d+\+` and `\d+%` token exists in the master; no master-only employer or project name appears.
- Every `apply` re-parses, re-proposes against the current text and raises if the stored `before` no longer matches (stale preview) or `check` fails.

- [ ] **Red:** fixture-based tests: Docker move → systems-infra target `Scripting & Dev Tools` changes, it-support-tech proposes new row `Scripting & Dev Tools`; choosing another existing row works; reworded bullet matched at ratio ≥ 0.55 and replaced only on apply; unrelated bullet `not_matched`; Two Sigma bullet `not_offered` everywhere; new master-only role `not_offered`; check catches an invented metric and a leaked master-only employer; stale `before` raises; untouched variant text identical.
- [ ] Run `venv/bin/python -m pytest tests/test_resume_variants.py -q`; then implement; rerun; commit `feat: propose and apply master changes per résumé`.

## Task 4: Export and page count

**Files:** Create `dashboard-app/core/resume_export.py`, `dashboard-app/tests/test_resume_export.py`.

**Interfaces:** `export(md_text: str, stem: str, out_dir: Path) -> dict` → `{"ok", "docx", "pdf", "pages": int|None, "error": str|None}` (renders the given text, so a proposed résumé can be measured before it is written); `pdf_pages(data: bytes) -> int`.

- [ ] **Red:** `pdf_pages` counts `/Type /Page` objects and ignores `/Type /Pages` (fixture bytes with 2 and 3 pages). `export` with `subprocess.run` patched: writes go to `*.tmp` names in the month folder and are `os.replace`d only after both succeed; a failing pandoc call leaves existing `.docx`/`.pdf` untouched and returns the stderr tail; missing Chrome path returns a named error. One integration test runs the real pipeline on a fixture variant when `shutil.which("pandoc")` and Chrome exist (skipped otherwise) and asserts `pages >= 1`.
- [ ] **Green:** mirror `resume/build.sh` `export_md` exactly (same pandoc args, `reference.docx`, `print.css`, `role-meta.lua`, `cwd=resume/`), writing `<stem>.docx`/`<stem>.pdf` into `out_dir` via temp names. Real exports use `out_dir = resume/<YYYY-MM from the filename>/` and `stem = resume-YYYY-MM-<variant>`; page checks use a temp directory that is deleted afterwards. Chrome path `config.CHROME_PATH` if present else the build.sh path. Timeout 120 s.
- [ ] Rerun; commit `feat: export one résumé with page count`.

## Task 5: Save, preview and apply endpoints

**Files:** Create `dashboard-app/routes/base_cv.py`, `dashboard-app/tests/test_base_cv_routes.py`. Modify `dashboard-app/app.py` (include router), `dashboard-app/core/config.py` (`RESUME_DIR = WORKSPACE / "resume"`, `MASTER_RESUME = RESUME_DIR / "master.md"`).

**Endpoints (all writes require `X-Requested-With: XMLHttpRequest`):**

- `GET /api/base-cv` → `{"hash", "doc", "errors"}`.
- `POST /api/base-cv/save {base_hash, edit}` → step 1: `apply_edit` under the lock, atomic write, then run the rebuild (`build_base_cv.main` in-process on the configured output path). Response `{"ok", "hash", "doc", "change", "rebuild": {"ok", "error"}, "previews": {variant: propose(...) + "file", "variant_hash"}}`. 409 on stale hash, 400 on invalid edit; rebuild failure still returns `ok` with `rebuild.ok = false`.
- `POST /api/base-cv/apply {variant, change, choice, variant_hash, confirm_pages: bool}` → step 2 for one résumé. Compute the applied text from the current files (no write). Run `check` (422, nothing written). Export the proposed text into a temp directory to count pages, outside the file lock. If pages > 2 and not `confirm_pages`, return `{"needs_confirmation": true, "pages"}` and write nothing. Otherwise take the lock, re-verify `variant_hash`, write the Markdown atomically, release, then export for real into the month folder. 409 on stale `variant_hash`. Export failure after the write returns `{"ok": true, "export": {"ok": false, "error"}}` with old exports untouched.
- `POST /api/base-cv/export {variant}` → re-export the current file only (the **Retry export** button).

- [ ] **Red:** TestClient tests on the fixture workspace: save Docker move → master line changed, `base-cv.json` rebuilt with the new hash, previews for four variants with expected statuses; stale hash 409 leaves master bytes; missing CSRF 403; apply systems-infra writes only that file and calls a patched `resume_export.export`; patched 3-page export returns `needs_confirmation` and leaves the variant bytes, the same request with `confirm_pages: true` writes; failed check 422 writes nothing; stale `variant_hash` 409; export failure after write keeps old `.pdf`; Two Sigma bullet save returns all previews `not_offered`.
- [ ] Implement; rerun; commit `feat: save master edits and apply per résumé`.

## Task 6: Optional wording run

**Files:** Create `dashboard-app/core/cv_wording.py`, `dashboard-app/tests/test_cv_wording.py`. Modify `dashboard-app/core/config.py` (card `cv-wording`), `dashboard-app/routes/runs.py` (staging + post-run), `dashboard-app/routes/base_cv.py` (`POST /api/base-cv/facts`, `GET /api/base-cv/wording/{run_id}`), `.opencode/agents/cv-adapter.md` (one line: may write a wording suggestion to its staging folder from staged facts only).

**Interfaces:**

```python
def stage_facts(facts: dict) -> str          # validates {role_key, did, tools: [str], numbers: [str], outcome}; writes
                                             # workspace/agents/cv-adapter/staging/facts-<token>.json; returns token (32 hex)
def validate(suggestion_path: Path, facts: dict) -> tuple[str | None, str | None]   # (bullet, reason)
```

- Card: `"cv-wording": {"label": "Suggest bullet wording", "kind": "opencode-agent", "agent": "cv-adapter", "input_label": "Facts token", "input_pattern": r"^[a-f0-9]{32}$", "post_run": "cv-wording", "providers": ["opencode", "claude"], "options": True, "prompt": "... Read workspace/agents/cv-adapter/staging/facts-{input}.json. Write one résumé bullet to {staging}/suggestion.json as {\"bullet\": \"...\"}. Use only the facts given; add no number, tool, product, employer or result. Do not write memory or any other file."}`. Not shown in Run tab grids; launched from the Base CV form through `/api/skills/run`.
- `runs.py`: add `"cv-wording": "cv-adapter"` to the staging map; after a successful run, `cv_wording.validate(staging/suggestion.json, facts)`, store `{"bullet"|"reason"}` at `workspace/agents/cv-adapter/outputs/wording-<run_id>.json`, delete the facts file and staging folder.
- Validation rejects: missing/invalid JSON, empty or > 400 chars, any number not in `facts.numbers` (regex `\d[\d,.]*\+?%?`), any alias-list skill (Skill Gaps `ALIASES` names) not in `facts.tools` or `facts.did`, any capitalized multi-letter token (`\b[A-Z][A-Za-z0-9.+#-]{1,}\b`, sentence-initial word excluded) absent from the facts text, and any employer name from the master not equal to the role's employer.
- [ ] **Red:** tests for each rejection, an accepted suggestion, facts schema validation (oversize, wrong types), run-spec staging path, post-run writes the result and removes staging, failed run leaves no result.
- [ ] Implement; rerun with `tests/test_agents_runner.py tests/test_run_engine.py`; commit `feat: optional fact-bound bullet wording`.

## Task 7: Base CV tab, verification and docs

**Files:** Create `dashboard-app/templates/pages/base-cv.html`, `dashboard-app/static/base-cv.js`, `dashboard-app/static/base-cv.css`. Modify `templates/index.html` (nav `("base-cv", "Base CV")` in Career after Interviews, include, assets), `routes/pages.py` (context `base_cv = {"hash", "doc", "errors"}` loaded once), `dashboard-app/README.md`, `MONEY.md`, `resume/CLAUDE.md`.

- [ ] **Red:** TestClient: `/` renders `#page-base-cv` with the fixture roles and skills, a parse error banner for a damaged section, and no write controls in that section; `tests/test_shortcuts.py`/nav tests still pass (all four groups fit at 1280 per README recipe — verify with `scripts/screenshot.sh`).
- [ ] **Green UI:** existing card and form components only. Sections: Certifications, Skills (each row: items as removable chips, building tail chips with **Mark learned**, add-item input with **Currently building** checkbox, **Add row**), Work history (role cards with bullets; **Edit**, **Add bullet** with position, **Add role** with master-only checkbox), Projects, Military (read-only). Each form submits one typed edit to `/api/base-cv/save` with the loaded hash; on 409 show "Master changed — reload" and keep the form values. After save: rebuild status line, then a **Résumé updates** panel per variant: status, chosen row select (skills), before/after lines, tick, **Apply ticked** (one request per ticked variant, sequential), per-variant result (applied with page count, page confirmation, or failure with **Retry**). `beforeunload` warns while ticked previews are unapplied. Bullet forms have **Suggest wording** (facts fields → `/api/base-cv/facts` → `/api/skills/run` with the selected model → poll `/api/skills/runs` → `GET /api/base-cv/wording/{run_id}` → fill the text field or show the rejection reason).
- [ ] Page check UI: a `needs_confirmation` response shows "3 pages — Apply anyway or untick" for that résumé with an **Apply anyway** button (re-sends with `confirm_pages: true`); export failure after a write shows the error and **Retry export**.
- [ ] Docs: README Base CV section (flow, two steps, no model except Suggest wording, files touched); `MONEY.md` row for the tab; `resume/CLAUDE.md` note that dashboard edits follow the same master-first rule and ticked-variant sync.
- [ ] **Verify:** `cd dashboard-app && venv/bin/python -m pytest tests/ -q`; `node --check static/base-cv.js`. Scratch server on temp copies of `resume/` and `workspace/agents/cv-adapter/` with provider routes blocked except a fixture-stubbed wording result: at 1280 and 390, mark Docker learned, see four previews, change a row, apply two résumés, see page counts, trigger a stale-hash 409 by editing the temp master in between, apply a bad edit that fails `check`, and fill a stubbed wording suggestion and a stubbed rejection. Confirm the live `resume/` files are unchanged (`git status --short resume/`). Commit `feat: Base CV tab`.

## Spec coverage

| Design requirement | Task |
| --- | --- |
| Edit skills, roles, bullets, certs, projects; master-first, line-only writes, stale refusal | 1, 5, 7 |
| Local rebuild replaces model card; email fix; evidence_gaps kept and recomputed; constraints | 2 |
| Per-résumé preview, row choice, new row, closest-bullet replacement, master-only excluded, check | 3, 5, 7 |
| Two-step save with per-résumé retry and unapplied warning | 5, 7 |
| Export ticked only; two-page flag; failure keeps old exports | 4, 5, 7 |
| Optional fact-bound wording with local rejection | 6, 7 |
| Desktop and 390px checks on isolated copies | 7 |
