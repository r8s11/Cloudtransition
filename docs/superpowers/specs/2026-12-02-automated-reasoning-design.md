# Cloudtransition automated reasoning

## Intent and scope

OpenCode proposes; Z3 verifies modeled constraints; Roosevelt controls activation and any required approval. Start with the dashboard's Job Reader publish operation. Keep OpenCode, its permission rules, existing validation and run lifecycle. Build a local, deterministic foundation with no model calls or new service. The dashboard and capacity planner follow the pilot; neither can execute simulated decisions. Do not add a workspace-wide interceptor or claim protection for shell, network, manual CLI runs, deployments, or any action outside the modeled boundary.

## Current architecture and reuse

- `dashboard-app/routes/runs.py`: `/api/skills/run` validates cards and models; `_verify_opencode_agent` checks resolved OpenCode identity and permissions; `_finish_job_reading` validates staged output and owns the atomic publish and subsequent memory event. Existing runner tests cover these boundaries. Use the run ID for correlation, not raw command records as reasoning events.
- `dashboard-app/docs/agent-registry.md`: discovered, registered and loaded identities differ. Use trusted runner and resolved identity, never the model's self-description. Skill instructions are data, not permission grants. Preserve native OpenCode enforcement.
- Calendar and Email Updates have explicit reviewed actions, not a universal approval service. Dashboard CSRF checks are not operator authentication. Second Brain returns bounded citations, not verified semantic claims or approval authority.
- Reuse `TASKS.md`, `routine.md`, and the dashboard calendar snapshot for planning. Unknown durations, dependencies or calendar coverage must stay unknown rather than becoming free time.

## Approaches

1. Run Z3 in the dashboard worker. Minimal startup overhead, but a native crash can take the dashboard down.
2. Run Z3 in a short-lived local Python process. **Selected.** Adds a small typed JSON interface and process startup, but isolates crashes and permits a hard wall-clock deadline. No daemon or external service.

## Pilot design

Use a standalone Python reasoner, checked-in versioned policy definitions with stable constraint IDs, and a small dashboard adapter. Pass only bounded structured facts extracted by the runner, never job text, credentials, prompts, arbitrary expressions, or agent-supplied approvals. Bind the decision to the run, agent, policy version, requested job, destination and exact finalized payload digest. The publish adapter checks the same bytes it hands to the existing atomic writer; it never reopens staging after the decision.

The modeled rules require verified Job Reader identity, a valid run-scoped artifact, a matching requested job ID, and the runner-owned destination for that ID. Existing replacement behavior for that same job stays unchanged. The model does not prove that extracted prose accurately describes the posting. Separately test the finite model for a publish admitted with missing or conflicting identity, scope or destination facts; state its domains and assumptions. A counterexample is evidence about the model, not a production exploit or proof of runtime coverage.

Return `ALLOW`, `DENY`, `REQUIRES_APPROVAL`, or `INDETERMINATE` separately from `SAT`, `UNSAT`, `UNKNOWN`, or timeout. Explicit forbidden facts deny; missing required facts and incomplete solver results are indeterminate. SAT never grants permission by itself. Apply solver resource and time limits inside the process and an outer deadline, output bound and concurrency cap in the adapter. Map process unavailability or malformed results to indeterminate. The builder selects conservative numeric defaults and reports them with tests.

Shadow mode records would-decisions without changing the current publish outcome. Audit records contain run and decision IDs, mode, policy version, safe reason codes, constraint IDs, elapsed time and actual publish outcome; no job text, raw paths, credentials or prompts. Keep audit storage local and bounded. In future enforcement, no publish without `ALLOW` and a durable pre-write audit record; preserve existing output and keep failure visible. Enforcement is off by default and requires separate operator authorization. This pilot needs no new approval endpoint; `REQUIRES_APPROVAL` does not execute. Roll back to shadow or disable the integration while preserving existing controls and history.

## Later slices and completion

- Add a dashboard section using current patterns for health, policy versions, decisions, pending approval status where backed by a real workflow, conflicts, counterexamples, durations and bounded audit history. Simulation runs through a path with no executor or write capability.
- Add read-only capacity planning with fixed commitments and recovery as hard constraints, explicit preferences as soft constraints, dependencies and deadlines. Expose omissions, conflicts and incomplete inputs; never alter calendars, priorities or tasks silently.
- Extend to other agent actions only after inventorying every supported execution path and testing mediation at the actual action. Any future approval must bind to a specific actor, payload and policy version and cannot widen baseline permissions. Where shell or equivalent capabilities can bypass the tool layer, require isolation or leave the action unenforced.
- The implementation plan will add numbered sessions to `dashboard-app/docs/plans/phases.md`: boundary inventory, standalone solver, policy verification, shadow integration, dashboard/simulation, scheduling, and separately authorized enforcement. Each session names its checks and rollback boundary. Final handoff includes audit, security assessment, test evidence, counterexamples, developer guide, change inventory and limitations.
