# Ticket: Pin and probe a free model for the pipeline agents

Status: open
Type: task
Blocked by:

## Question

Which free model (or free router) survives a real Forge-sized prompt without context overflow, and gets pinned in `.opencode/agents/{forge,scout,job-reader,cv-adapter}.md`? Candidates on opencode-go: `hy4-flash-free`, `longcat-2.5-free`, `iceman-contributor-free`, `beam-free`; router option `9router/mycombo`. Probe each with a representative Forge dispatch prompt (memory index + scan brief). Record observed context limits and failures. Pin the survivor. Free only — Roosevelt's constraint, 2026-11-18.
