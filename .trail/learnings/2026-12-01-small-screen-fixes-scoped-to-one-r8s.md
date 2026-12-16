---
title: Small-screen fixes scoped to one tab hide on other tabs and in Chrome
author: R8S
date: 2026-12-01
branch: main
id: l-681c7110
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
- Shell fixes in `dashboard-app/static/` must not carry a tab scope (`body:has(#page-<tab>.active)` or `#page-…`): the masthead and page shell render on every tab, so a tab-scoped rule fixes one tab and leaves the rest broken. Keep shell rules unscoped in `dashboard-app/static/style.css`; tab-only visuals stay in that tab's own sheet.

## Tried and ruled out
- Trusting headless-Chrome mobile emulation alone for width overflow: with the usage meter at its real one-row width (~352px), Chrome reported `scrollWidth - innerWidth` 0 on the agents tab while WebKit — the engine real iPhones run — showed the shell 21px past the viewport.

## Watch out
- A `@media (max-width: …)` shell fix inside a tab-scoped selector block looks correct on the tab you are editing. Measure one other tab at 320 in WebKit before believing it.
