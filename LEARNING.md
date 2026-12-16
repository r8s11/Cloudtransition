# Learning Index

Degree track, study plans, certifications, books, and the skills inventory.

## Study & Certification Plans

`plans/` holds active roadmaps. See `plans/CLAUDE.md` for conventions and the current master plan (job-search phase); dated study sessions live in [`TASKS.md`](TASKS.md). `plans/archive/` holds superseded plans.

| File | Track |
| --- | --- |
| `plans/year-plan-2026-2027.md` | SNHU-era year plan (superseded; reference) |
| `plans/weekly-goals.md` | Feb 2026 20 hr/week weekly tracker (superseded by `goals/career-goals.yml`; reference) |
| `plans/az104-study-plan.md` | Azure AZ-104 certification, Feb–Jul 2027 (prerequisite for AZ-401) |
| `plans/skill-gaps-learning-plan.md` | Feb–Jun 2027 plan for missing in-demand skills (Workspace, APIs, networking, security ops, SQL, ITIL) with O'Reilly resources |
| `plans/sc900-study-plan.md` | Microsoft SC-900 certification |
| `plans/devops-learning-plan.md` | DevOps track |
| `plans/regeneron-cloud-devops-roadmap_2.md` | Cloud/DevOps roadmap |
| `plans/react_plan.md`, `plans/sql_plan.md` | React and SQL tracks |
| `plans/books-reading-plan.md` | Reading schedule |

## Courses

| Path | Track |
| --- | --- |
| [`MISSION.md`](MISSION.md), [`RESOURCES.md`](RESOURCES.md), [`lessons/`](lessons/), [`reference/`](reference/), [`assets/`](assets/) | Personal Pydantic AI agents: Gmail search, smart-home control, NYC domain specialist, testing, and safe composition. Phone access: dashboard `/learn/pydantic-ai/`; the dashboard Education tab lists every lesson, read live from `lessons/*.html` |
| [`lessons/0000-python-for-this-course.html`](lessons/0000-python-for-this-course.html) | Python primer for the course: which Python runs your code (`uv run python` in `lessons/personal-agent/`, not the Mac's `python3`), then type hints, dataclasses, `Literal`, Pydantic models, decorators, errors, `with`, `async`. Each lesson's "Python in this lesson" box links back to it |
| [`lessons/personal-agent/`](lessons/personal-agent/) | The course's runnable project: Python 3.11 and pydantic-ai, managed by `uv`. Put scratch examples here |

## Skills, Books, Degree

| Path | What |
| --- | --- |
| `skills/skills-inventory.yml` | Skill levels and years — drives the dashboard Skills tab |
| `skills/job-skill-demand.generated.md` | Local report from **Skills → Run Skill Gaps** or `dashboard-app/venv/bin/python dashboard-app/scripts/skill_gaps.py`; refreshed after each published reading |
| [Job skill demand design](docs/superpowers/specs/2026-11-21-job-skill-demand-design.md) · [Implementation plan](docs/superpowers/plans/2026-11-21-job-skill-demand.md) | Role prep and ranked learning gaps from postings read |
| `Books/books-data.yml` | Reading list with status and category |
| `Books/oreilly-reading-list.md` | O'Reilly queue |
| [CUNY enrollment plan](College%20Planning/cuny-enrollment-plan.md) | Fall 2027 transfer target: campus options, transfer review, aid and registration |
| `College Planning/education-data.yml` | Historical SNHU snapshot; drives the dashboard Education tab until a verified CUNY audit replaces it |

`College Planning/` also holds personal academic records and saved course pages. Routed at folder level only; do not enumerate or quote its contents.

## Reference Material

| Path | What |
| --- | --- |
| `Azure/`, `DevOps/`, `SQL/`, `FastAPI/` | Per-topic notes, each with a README. `Azure/README.md` is the retired AZ-204 plan (reference) |
| `resources/cheat-sheets/`, `resources/guides/` | Cheat sheets and guides |
| `resources/templates/`, `resources/architecture-diagrams/` | Reusable templates and diagrams |
| `andrej-karpathy-skills/` | ML/AI skill examples |

## Related

- Learning code → [CODE.md](CODE.md) · Certifications as career assets → [MONEY.md](MONEY.md) · Cert path and dates → [`goals/career-goals.yml`](goals/career-goals.yml)
