# Agent workspace

An isolated workspace for Forge, its job-pipeline specialists, and Personal Growth Mentor. Each writing agent is confined to its own area.

| Agent | Outputs | Memory |
| --- | --- | --- |
| Forge | `workspace/agents/forge/outputs/` | `workspace/agents/forge/memory/` |
| Scout | `workspace/agents/scout/outputs/` | `workspace/agents/scout/memory/` |
| Job Reader | `workspace/agents/job-reader/outputs/` | `workspace/agents/job-reader/memory/` |
| CV Adapter | `workspace/agents/cv-adapter/outputs/` | `workspace/agents/cv-adapter/memory/` |
| [Gmail Reader (dashboard review)](../../.opencode/agents/gmail-application-review.md) | `workspace/agents/gmail-reader/outputs/` (dashboard only) | — |
| Personal Growth Mentor | — | `workspace/agents/personal-growth-mentor/memory/` |

Personal Growth Mentor is independent of the Forge job-hunting pipeline. Mentor answers stay in the dashboard run output; durable notes stay in its memory directory.

Memory is on disk so it survives separate conversations and system restarts. Each `memory/` holds:

- `index.md` — the agent's current summary, read at the start of every task.
- `log.jsonl` — append-only event log, one JSON object per line.

Agents are defined in `.opencode/agents/`. Role boundaries: Forge orchestrates; Scout searches and ranks; Job Reader reads one full job description; CV Adapter builds and tailors CVs.

Interviews keeps daytime IT and night gigs separate. Use Batch runs for selected IT Read/Tailor steps; finished CVs are available from the tracker row. Email updates searches the local read-only Gmail archive, stages only scoped excerpts for the consented model, and deletes the staging folder after the run. Apply records the confirmed status and source link; Dismiss changes no tracker field.
