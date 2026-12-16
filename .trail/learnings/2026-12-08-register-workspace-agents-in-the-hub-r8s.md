---
title: "Register workspace agents in the hub, not skill subagents"
author: R8S
date: 2026-12-08
branch: main
id: l-6cdbd13b
scope: repo
status: active
src: agent
touches:
  - ".vscode/settings.json"
  - AGENTS.md
  - ARMS-Agentic-OS-Guide.pdf
  - Azure/README.md
  - Books/README.md
  - Books/books-data.yml
  - Books/oreilly-reading-list.md
  - CALENDAR-README.md
  - CODE.md
  - College Planning/README.md
---

## Decided
- The agentic-os hub (hub.agents in agentic-os/config/agentic-os.yaml) lists real workspace agents only — those with a workspace/agents/<slug>/ state folder — not every agent that has a definition file. Each entry: name, coordinator, memoryDir workspace/agents/<slug>/memory, outputDirs workspace/agents/<slug>/outputs, costClass free, and installed: true only when that state folder already exists (else false, like resume-tailor and organizational-psychologist).

## Tried and ruled out
- Adding every discovered-but-unregistered agent: that would register the impeccable-* skill subagents and the marketing LinkedIn creator. They have no workspace/agents state folder and don't fit the memoryDir/outputDirs schema.

## Watch out
- dashboard-app/core/agents.py _hub_view warns "does not exist" until you create the memory/output folders — expected for a new agent (resume-tailor shows the same). It also wants memoryDir to equal workspace/agents/<slug>/memory where <slug> is the hub key; specialized-chief-of-staff is the exception (its folder is chief-of-staff), so it always warns "not workspace/agents/specialized-chief-of-staff/memory".
In the code: agentic-os/config/agentic-os.yaml; dashboard-app/core/agents.py (load_hub, _hub_view, discover_agents)
