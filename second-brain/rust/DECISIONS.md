# Decisions

Source of truth for the second-brain port. Numbered in order, never renumbered; a changed
decision gets a new ADR that supersedes the old one.

## ADR-001: Port all five subcommands

Status: accepted (2026-12-04)

Context: `brain.py` is a CLI with five subcommands (`index`, `query`, `remember`, `check`,
`benchmark`) and a global `--root` accepted before or after the subcommand.

Decision: Port all five subcommands and both `--root` positions. `benchmark` keeps its
output shape even though its timing numbers vary between runs.

Consequences: The obligation families cover every subcommand and flag; benchmark timing
values are recorded as noise.

## ADR-002: Equivalence bar

Status: accepted (2026-12-04)

Context: every command prints exactly one pretty-printed JSON object on stdout and exits
with 0 (ok), 1 (problems), 2 (invalid), 3 (stale) or 4 (locked). `elapsed_ms` and
benchmark timings change on every run.

Decision: The Rust output must be byte-identical JSON after normalizing volatile fields
(`elapsed_ms`, benchmark timings). Exit codes must match exactly. Argument-parser usage
errors only need the same exit code (2), not the same usage text.

Consequences: JSON key order, indentation and float formatting are part of the contract;
they need targeted research and cases.

## ADR-003: On-disk compatibility

Status: accepted (2026-12-04)

Context: `catalogue.md` (390KB) and `postings.json` (6MB) already exist in the workspace,
and both the Python and the Rust version may run against the same directory during the
port.

Decision: `catalogue.md`, `postings.json`, the memory index and memory files stay
byte-identical to what Python writes. The Rust port reads and writes the existing files.

Consequences: The real workspace files are the strongest compatibility proof; the port
must be verified against them read-only, and against sandbox copies for writes.

## ADR-004: Crates

Status: accepted (2026-12-04)

Context: `brain.py` is standard-library-only Python.

Decision: Use `clap`, `serde_json` (preserving insertion order), `regex` plus
`fancy-regex` for the two lookaround patterns, `sha2`, `unicode-normalization`, `fs2`
(flock), `tempfile`, `chrono` and `thiserror`. No async runtime.

Consequences: Any further crate needs research against primary sources first.

## ADR-005: Targets

Status: accepted (2026-12-04)

Context: the lock uses `flock`; the workspace lives on macOS.

Decision: macOS Apple Silicon is the runtime target; Linux is compile-checked. Latest
stable Rust, plain `cargo build --release`.

Consequences: Unix-only APIs are acceptable; Windows is out of scope.

## ADR-006: Cutover

Status: accepted (2026-12-04)

Context: `brain.py` is referenced by workspace documentation and by the dashboard's
`BRAIN_CLI`.

Decision: Keep `brain.py` untouched as reference. Build the Rust binary beside it,
compare both on the real workspace, and switch callers only when the user says so.

Consequences: Both versions coexist until cutover; shared files must stay compatible
(ADR-003).

## ADR-007: Root discovery

Status: accepted (2026-12-04)

Context: `default_root()` returns the nearest ancestor of the working directory holding
`second-brain/brain.py`, else the parent of the script's folder.

Decision: Keep the same observable rule in Rust; the fallback resolves the workspace from
the binary's location instead of `__file__`.

Consequences: The CLI behaves the same from any working directory.
