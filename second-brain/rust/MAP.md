# Port map: second-brain

Goal: rewrite `second-brain/brain.py` as a pure Rust CLI, keeping the Python original only
as reference. Done when every unit passes `gate`, `rust-anything obligations second-brain
--check` lists nothing, and `app lift` has passed. The original lives in `second-brain/`;
the port lives in `second-brain/rust/`.

Source: `second-brain/brain.py` (1,864 analyzed lines, standard library only), tests in
`second-brain/tests/test_brain.py` (38 passing).

## Decisions

ADR index in [DECISIONS.md](DECISIONS.md):

- ADR-001 port all five subcommands
- ADR-002 equivalence bar
- ADR-003 on-disk compatibility
- ADR-004 crates
- ADR-005 targets
- ADR-006 cutover
- ADR-007 root discovery

## Units

| Unit | State | Gate | Replay |
| --- | --- | --- | --- |
| `brain.py` | open | - | - |

Waves: one wave, one unit.

## Open questions

- Exact float formatting of JSON numbers (Python `json.dumps` vs `serde_json`).
- Python `re` semantics for `\w`, `\b` and case-insensitive matching vs the Rust engines.
- Whether any hash-iteration order reaches the JSON output.

## Out of scope

- `second-brain/tests/` stays Python as reference.
- Anything outside `second-brain/`.
