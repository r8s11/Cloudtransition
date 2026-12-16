---
title: "Solid dashboard surfaces use the --panel-* hex faces, because the deck surface tokens are translucent"
author: R8S
date: 2026-11-29
branch: main
id: l-1a23198e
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
- When a dashboard surface must be opaque (reduce-transparency, increase-contrast, or a panel nested inside a blurred card), use `--panel-hi` / `--panel` / `--panel-deep` from `dashboard-app/static/tokens.css`. `--deck-raised` resolves to `--glass-hi` (alpha 0.74), so "solid" rules written with it stay see-through.
- Nested glass is avoided: `#page-interviews .interview-entry` is a solid `--panel-hi` face inside the blurred `.deck .card`; heavy blur (`--glass-blur-hi`) is for large layers only (`.deck-list`, `.run-output-dialog`).
## Watch out
- `#page-interviews .iv-stats-card` is intentionally bare (`background: none; border: 0`) and its ID selector outranks the `.deck :is(.card, …)` accessibility rules; sample a `.card[data-interview-section]` when checking them.
- Headless checks: Chrome emulates `prefers-reduced-transparency` and `prefers-contrast` through CDP `Emulation.setEmulatedMedia`, but not `pointer`/`hover`; use a mobile viewport with `hasTouch` to get `pointer: coarse`. `page.goto` to the same URL with a different hash does not reload, so `evaluateOnNewDocument` hooks never run; go to `about:blank` first.
## In the code:
- `dashboard-app/static/tokens.css` (`--panel-hi`, `--glass-hi`, `--glass-blur-hi`), `dashboard-app/static/deck.css` (reduced-transparency and contrast blocks at the end), `dashboard-app/static/deck-interviews.css` (`.interview-entry`), `dashboard-app/static/run.css` (`.run-output-dialog`).
