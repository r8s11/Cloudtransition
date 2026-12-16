# Ticket: Combine the dedup floor into one machine state

Status: open
Type: grilling (HITL)
Blocked by:

## Question

Context from resolved ticket 04: confirmation emails are already searchable KB threads with subject/URL/date metadata, but no classifier, structured applied record, or dedup bridge exists. Its proposed path is a conservative offline classifier → staged company-key proposals → human confirmation → merge by normalized company name. Decide how that path meets the single-machine-state design below.

Original question: How do seen-listings and applied-companies combine into a single dedup state (Roosevelt, 2026-11-18: "we need to combine those somehow") without breaking workspace isolation? Recommendation to grill: one machine file `workspace/agents/scout/memory/dedup-state.json` owned by Scout, holding every seen listing id plus applied-company keys; Forge keeps the human-readable `applied-companies.md` in its own memory and hands additions to Scout in each dispatch brief; Gmail-derived applied records merge in once ticket 04 lands. Challenge: single-writer conflicts, what happens on a missed day, and whether the hand-kept list survives as source of truth.
