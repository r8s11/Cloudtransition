---
title: "Interview editors ship inert in templates and materialize on first use, not fetched per selection"
author: R8S
date: 2026-11-29
branch: main
id: l-c7e79fd5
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
- Each application's editor on the Interviews tab is rendered server-side inside `<template data-iv-entry="company|role">` and moved into the live page the first time it is selected or updated, through `window.interviewEntries.get(key)` (synchronous). Read-only scans over every application use `window.interviewEntries.all()`, which also returns the inert roots. This keeps the live page to the one or two editors in use instead of every tracked application's forms.
## Tried and ruled out
- Fetching each editor from the server when it is selected: batch runs, email updates, Today's Mark applied, the pipeline refresh and the Interview mode notes all read or patch editors of applications that are not selected, so an async fetch would race all of them. A synchronous lookup keeps those paths simple.
## Watch out
- Code that looks for editors must not rely on `page.querySelectorAll("[data-interview]")` alone, because inert editors are invisible to it. Use `interviewEntries.get(key)` to act on one (it hydrates) or `interviewEntries.all()` to read.
- Hydration dispatches `interview:hydrated`; deck-interviews.js runs `prepareEntry` on it, and get() sets each select's `data-initial`.
- Workflow disclosures animate their height, so code that opens one and immediately scrolls to content inside it must open it with the `is-instant` class, or the scroll lands at the collapsed position.
## In the code:
- `dashboard-app/templates/pages/interviews.html` (`lazy_entry` macro), `dashboard-app/static/interviews.js` (`window.interviewEntries`, agent-fill handler), `dashboard-app/static/deck-interviews.js` (`entryFor`, `interview:hydrated`), `dashboard-app/static/batch-runs.js` (`entries()`), `dashboard-app/static/deck-interviews.css` (`.is-instant`, phone order).
