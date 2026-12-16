---
title: omp sessions need streaming reads and bounded tool results in the KB
author: R8S
date: 2026-12-04
branch: main
id: l-f90b77fe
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
- The KB `omp` connector (`connectors.py: ingest_omp`) hashes each session in 1 MiB chunks and parses line by line, instead of `read_stable`'s whole-file read. omp sessions reach 84 MB (1.4 GB total), so whole-file reads would spike memory.
- Each tool result is capped at 8,000 characters (`OMP_RESULT_LIMIT`); the 25-file sample was 90% tool output, so full results would have made the archive several times larger for little search value.
- Thinking, images and `custom_message` system notices are dropped; tool calls keep the same whitelisted fields as the Claude connector, and a result whose call touched a secret/excluded path is skipped.
## Tried and ruled out
- Reusing `parse_session`: omp uses `message`/`toolCall`/`toolResult` records with different field names, and `custom_message` notices would enter the index as untrusted text.
- Reading `~/.omp/agent/transcripts.db`: it holds only 11,602 messages and is not the full transcript.
## Watch out
- 349 of 1,124 files stored nothing (all-thinking or tool-only sessions); that is expected, not an error.
- The archive grew to 966 MB; `kb.sqlite` lives on the USB workspace.
