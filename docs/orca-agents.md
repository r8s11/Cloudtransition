# Orca bots → dashboard agents

The Orca bots Forge, Scout, Job Reader and CV Adapter are the same OpenCode agents the dashboard runs. Do not call `opencode run --agent …` directly from a bot and do not copy the agent files.

## One source of truth

| What | Where |
| --- | --- |
| Definitions | `~/.config/opencode/agents/{forge,scout,job-reader,cv-adapter}.md`. The workspace `.opencode/agents/<id>.md` (untracked, main checkout) is byte-identical; the dashboard hashes it and refuses to launch if OpenCode resolves different instructions (`_verify_opencode_agent`, `dashboard-app/routes/runs.py`). |
| Run gates | `SKILL_RUNNERS` in `dashboard-app/core/config.py`: card id, prompt, input pattern, OpenCode-only provider |
| Runner | `POST /api/skills/run` → `_resolve_run` → `_execute_run` in `dashboard-app/routes/runs.py` |
| Memory and outputs | `workspace/agents/<id>/memory/{index.md,log.jsonl}` and `workspace/agents/<id>/outputs/` |
| Run record | Run tab and `GET /api/skills/runs` (in memory until a server restart), `runs.log`, `dashboard-app/runs/<run id>.txt` |

## Entry point

```sh
DASH="/Volumes/SANDISK USB/work/Cloudtransition/dashboard-app"
"$DASH/venv/bin/python" "$DASH/scripts/agent_run.py" <agent> [args] [--wait]
```

`scripts/agent_run.py` runs nothing itself. It reads the dashboard's OpenCode catalogue and keeps only free models (id ending `-free` or `:free`). The live catalogue can also list `openai/*` models billed to the ChatGPT account; the script never selects them. It then picks `--model` if that is free, else the first free model, and posts the card id and input to `POST /api/skills/run` on `127.0.0.1:8000` with the CSRF header. The dashboard then applies every gate it applies to a button press. The command prints the run id and returns. Add `--wait` to poll every 10 s until the run ends; the command then exits 1 if the run failed. If the dashboard is down or refuses, the command prints the reason and exits non-zero, and nothing runs.

**Model choice.** The catalogue now puts native OpenCode free models before OpenCode Go. `opencode-go/beam-free` failed with `ECONNREFUSED` on this Mac; it remains selectable. To override the CLI default, pass a listed free ID with `--model`, for example `opencode/deepseek-v4.1-flash-free`. Dashboard picks are saved per runner in the browser and do not change CLI defaults.

Raw HTTP equivalent (for example `<model>` = `opencode/deepseek-v4.1-flash-free`, from `GET /api/skills/catalog` → `provider_models.opencode`):

```sh
curl -s -X POST http://127.0.0.1:8000/api/skills/run \
  -H 'X-Requested-With: XMLHttpRequest' -H 'Content-Type: application/json' \
  -d '{"skill":"scout-scan","model":"opencode:<model>"}'
```

## Per agent

| Agent | Command | Card | Input | Results land in | Unattended? |
| --- | --- | --- | --- | --- | --- |
| Scout | `agent_run.py scout --model opencode/deepseek-v4.1-flash-free` | `scout-scan` | none | `workspace/agents/scout/outputs/scan-<today>.{json,md}`; Scout updates its own `memory/index.md` and `log.jsonl` | Yes. Free search-and-rank, reads no full postings |
| Job Reader | `agent_run.py job-reader <job-id> <url>` | `job-reader` | job id (`^[a-z0-9][a-z0-9-]{0,79}$`) and one http(s) URL | The agent writes only `staging/<run id>/`. The dashboard validates it, publishes `workspace/agents/job-reader/outputs/<job id>.json` atomically, appends `jd_read` or `jd_read_failed` to `memory/log.jsonl`, and deletes the staging folder | **No.** Only for one job Roosevelt picked |
| CV Adapter (base) | `agent_run.py cv-adapter base` | `cv-base` | none | `workspace/agents/cv-adapter/outputs/base-cv.json`, memory event | **No.** Rebuilds the base CV that every tailoring depends on. Run only when `resume/master.md` changed |
| CV Adapter (tailor) | `agent_run.py cv-adapter tailor <job-id>` | `cv-tailor` | job id; needs `base-cv.json` and that job's Job Reader output | `workspace/agents/cv-adapter/outputs/tailored-<job id>.{json,md}`, memory event | **No.** Only for one job Roosevelt picked |
| Forge | `agent_run.py forge` refuses | `forge-review` | none | Read-only review in dashboard run output; requires confirmation before sharing tracker data | **No.** Dashboard only; does not start other agents |
| Gmail Reader | Dashboard only | `email-check` | none | Pending proposals in Interviews → Email updates, never direct tracker writes | **No.** Confirm the selected model before sharing excerpts |

In the Cloudtransition workspace, Forge can delegate a requested Gmail lookup to the existing `gmail-reader` subagent. It does not send or modify mail. For a tracker status change, Forge provides a link opening the proposed company, role, and status in Today. Only **Save status** commits the reviewed change, and a concurrent status change invalidates it.

## Gates

- **Job id required.** Job Reader and CV tailoring refuse without a job id at three levels. The wrapper's argument parser exits 2 before any call. The server returns 400 "… is required" or "Not a valid …" and starts nothing. Job Reader's OpenCode rules allow edits only under its `staging/` folder.
- **Cost.** The wrapper accepts only free OpenCode IDs. Dashboard model pickers can also offer ChatGPT or Claude on cards where their permissions fit; subscription-backed models pass the account usage gate before launch. Job Reader and tailoring stay user-initiated.
- **One run per agent.** A second run for the same agent, or for the same card, gets 409 while one is running. `cv-base` and `cv-tailor` share the agent and cannot overlap.
- **Definition check.** Every run hashes `.opencode/agents/<id>.md` and compares it with OpenCode's resolved agent before launch. A mismatch fails the run and launches nothing.

## Writing application status

Bots never edit `interviews/job-applications.yml` directly. They write through the dashboard's tracker endpoints, which edit only the lines they own, re-parse the file as a guard, and write atomically under the file lock. The dashboard must be running at `127.0.0.1:8000` (`routes/interviews.py`, editor in `core/interview_editor.py`).

Every write endpoint needs:

- Header `X-Requested-With: XMLHttpRequest` (else 403 `Missing CSRF header`).
- JSON body with `company` and `role`. They must exactly match one entry's `company` and `role` in `interviews/job-applications.yml`; no match → 400 `application not found in the tracker`; duplicates → 400 `application is ambiguous`. Blank → 400 `Company and role are required`.
- Success: `200 {"ok": true, "row": {...}, "counts": {...}}`, where `row` is the rebuilt tracker row. Errors: `{"error": "..."}` with 400 (invalid value), 403, 404 (tracker file missing), or 500 (write failed).

Endpoints:

- `POST /api/interviews/field` `{company, role, field, value}`: `field` is `status`, `priority`, `location` or `salary_range`. `status` must be one of `new_lead, applied, screening, assessment, interviewing, onsite, offer, waiting, rejected, withdrawn`; `priority` one of `high, medium, low`. Other fields → 400 `that field cannot be edited here`.
- `POST /api/interviews/timeline` `{company, role, date, stage, notes?}`: appends a dated signal; `date` is `YYYY-MM-DD`.
- `POST /api/interviews/text` `{company, role, field, text}`: `field` is `interview_notes`, `interview_questions` or `interview_preparation` (hand-written `notes:` is not touched). Unknown field → 400 `Unknown field`.
- `POST /api/interviews/next-step` `{company, role, task, date?}`: replaces the first next action.
- `POST /api/interviews/applied` `{company, role}`: only from `new_lead`; sets `applied` timeline entry (today), status `waiting`, follow-up next step a week out.
- `POST /api/interviews/create` `{company, role, status?=new_lead, priority?=medium, location?, salary_range?, job_url?, next_step?, date?}`: adds a missing row; duplicate → 400 `that application is already in the tracker`. Create only when Roosevelt asked or the row is genuinely missing.

```sh
curl -s -X POST http://127.0.0.1:8000/api/interviews/field \
-H 'X-Requested-With: XMLHttpRequest' -H 'Content-Type: application/json' \
-d '{"company":"Acme","role":"IT Analyst","field":"status","value":"waiting"}'
```

Rule: agents never edit `job-applications.yml` by hand, never bypass these endpoints, and never create or change rows the owner did not ask for.

## Never run unattended

- `job-reader` and `cv-adapter tailor`: only after Roosevelt names the job.
- `cv-adapter base`: only after `resume/master.md` changed and Roosevelt asked.
- Never call `opencode run --agent <id>` directly. That skips staging, publishing, the memory writer and the run record.
- Never write `workspace/agents/*/memory/` from another machine. The Mac is the single writer; see `dashboard-app/docs/agent-registry.md`.

## Verified

2026-11-19:

- `agent_run.py job-reader` with no arguments exited 2 and made no call.
- With a bad URL, the dashboard returned 400 and recorded no run.
- `--model openai/gpt-6-sol` was refused before any run started.
- `agent_run.py scout --model opencode/deepseek-v4.1-flash-free --wait` ran `79de17e696c646ca9152526683c8b34a`. The definition check was `matched`, it exited 0 after 478 s, and it appeared in `/api/skills/runs` and on the Run tab.
- Two earlier attempts on `opencode-go/*` models failed with `ECONNREFUSED` from that provider.

`dashboard-app/tests/test_agent_run.py` covers the mapping, both refusals and the account-model refusal without a model call.
