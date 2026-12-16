---
version: 1
slug: "templates-pages-money-html"
primary_target: "templates/pages/money.html"
related_targets: []
---

# Money tab — surface brief

Scope: `templates/pages/money.html` (tab inside Command Center). Mode: Operate. Extension of an established world: no new tokens, no DESIGN.md change.

Audience/job: Roosevelt, Sunday money fold (~30 min). Open the tab and know how far the plan is from balancing, what is still unverified, and confirm items one by one.
Source: `finance/tracker.yml` (migrated 2026-11-24 from `finance/budget.xlsx`, now archive). Every amount is a DRAFT from the Sept 2026 sheet; no logged actuals exist.
Write: one action, Verify / Undo on a plan row, bill or debt; writes `verified: YYYY-MM-DD` or null on that one line.
Constraints: never imply a figure is real when it is draft; never show a $0 actual as spending; no account identifiers.

## Direction contract

THESIS: The tab owns one fact: planned outflows run past planned income. It refuses the finance-app default of KPI tiles plus donut.
OWN-WORLD: Command Center unchanged: square glass panels, ember corner brackets, mono tabular money, Alarm Coral only for the shortfall, hatching for draft (unverified) amounts, solid for verified.
STORY: See the gap, see which sections cause it, verify rows until the plan is real, then read debts, bills, history and audit as supporting evidence.
FIRST VIEWPORT: Header readout (income, outflows, gap, verified n/N, month). Focal span-8 panel: one horizontal ledger rule at true scale, outflow sections stacked left to right, an "Income ends" mark at $2,700, the run past it labelled Shortfall −$1,928; section rows beneath with planned $, share, verified count, expandable to item rows with Verify. Wing span-4: income status + tax rule, weekly check note.
FORM: perimeter HUD, focal + wing + docks (Debts, Bills, History, Audit).
SIGNATURE: the ledger rule where hatching recedes into solid as items are verified.

seed: none (pinned)
