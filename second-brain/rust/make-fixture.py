#!/usr/bin/env python3
"""Build the sandboxed workspace the second-brain cases are recorded against.

Creates a small fictional workspace under a fresh directory, each file named after the
behavior it pins (scan exclusions, router map, memories, supersedes, linked project, ...),
plus the real catalogue/postings copied read-only into a second directory for the
compatibility cases.

Usage:  python3 second-brain/rust/make-fixture.py [DEST]
Writes the fixture under DEST (default: a fresh mktemp directory) and prints its path.
Nothing outside DEST is touched.
"""
from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent   # second-brain/
BRAIN = SRC / "brain.py"


def write(root: Path, rel: str, text: str) -> None:
    p = root / rel
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(text, encoding="utf-8")


def build(dest: Path) -> Path:
    ws = dest / "ws"
    if ws.exists():
        shutil.rmtree(ws)
    ws.mkdir(parents=True)

    # The brain itself is part of the workspace: the script, its README and its data.
    (ws / "second-brain").mkdir()
    shutil.copy2(BRAIN, ws / "second-brain" / "brain.py")
    write(ws, "second-brain/README.md", "# Second Brain\n\n> Deterministic retrieval over the workspace.\n\n"
          "The brain indexes curated markdown sources. It is a router target for questions about memories.\n")
    write(ws, "second-brain/linked-projects.json",
          '{"Salsa": {"path": "../salsa", "include": ["docs"]}, "_comment": "underscore keys are skipped"}\n')
    write(dest, "salsa/docs/guide.md",
          "# Salsa Guide\n\n> Steps for the salsa project.\n\nThe salsa engine warms tortillas at ninety degrees.\n")

    # Routers: area and one-line description come from these tables.
    write(ws, "OPERATIONS.md", "# Operations Index\n\n| File | What |\n| --- | --- |\n"
          "| `TASKS.md` | Active task list across all realms |\n| `MONEY.md` | Budget and debt tracking |\n")
    write(ws, "MONEY.md", "# Money Index\n\n| File | What |\n| --- | --- |\n"
          "| `finance/tracker.yml` | Accounts and balances |\n")
    write(ws, "CODE.md", "# Code Index\n\n| File | What |\n| --- | --- |\n"
          "| `projects/salsa/README.md` | The salsa project |\n")

    # Ordinary sources, long enough not to be thin prose.
    write(ws, "TASKS.md", "# Tasks\n\n> Phase: employed.\n\n## Active\n\n### Debt plan\n\n"
          "- [ ] Pick a method (avalanche = highest APR first, snowball = smallest balance first)\n"
          "- [ ] Automate minimums\n\n## Inbox\n")
    write(ws, "projects/salsa/README.md", "# Salsa\n\n> A small hot-sauce project.\n\n"
          + "Salsa ferments peppers for two weeks before blending with vinegar and salt. "
          * 4 + "\n\n## Ingredients\n\n- peppers\n- vinegar\n")
    write(ws, "finance/tracker.yml", "accounts:\n  checking: 1200\n  savings: 5000\n"
          "debts:\n  card:\n    balance: 4000\n    apr: 0.22\n")

    # Excluded material: every rule in dir_exclusion / file_exclusion has a canary.
    write(ws, ".env", "API_TOKEN=supersecretvalue1\n")
    write(ws, "docs/.env", "x=1\n")
    write(ws, "node_modules/pkg/readme.md", "# Vendored\n\nvendoredcanary details\n")
    write(ws, "IT Mgmt/Employer-IT-Playbook-Private/notes.md", "# Private\n\nemployercanary content\n")
    write(ws, "CLAUDE.md", "# Instructions\n\ninstructioncanary rules\n")
    write(ws, "docs/CLAUDE.md", "# Instructions\n\ninstructioncanary rules\n")
    write(ws, "page_files/saved.md", "# Saved page\n\nsavedpagecanary\n")
    write(ws, "archive/old.md", "# Old\n\narchivecanary\n")
    write(ws, "notes/pem-notes.md", "# Keys\n\n-----BEGIN RSA PRIVATE KEY-----\nMIIEpQIBAAKCAQEA\n\n"
          "pemcanary\n")
    write(ws, "notes/credentials.md", "# Creds\n\ncredfilecanary\n")
    write(ws, "docs/work-log.md", "# Work log\n\nworklogcanary\n")
    write(ws, "empty.md", "")
    write(ws, "data.json", "{\"not\": \"a text source\"}\n")

    # A file carrying each hard-secret shape: redaction cases.
    write(ws, "notes/appendix-public.md",
          "# Appendix\n\n" + "\n".join([
              "AWS example " + "AKIA" + "ABCDEFGHIJKLMNOP" + " appears here in prose.",
              "GitHub example ghp_" + "A" * 36 + " appears here.",
              "OpenAI example sk-" + "a" * 24 + " appears here.",
              "A private block:\n-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEA\n",
              "Config line password = hunter2hunter2 with a value.",
              "Slack token xoxb-1234567890-abcdef appears here.",
          ]) + "\n")

    # Memories, including a superseded pair and an invalid-id header line.
    write(ws, "second-brain/memories/2026-11-09-nebulizer-settings.md",
          "# Nebulizer settings\n\n> Runs at 40 psi.\n\n_Saved: 2026-11-09T10:00:00Z_\n\n"
          "The nebulizer runs at 40 psi. Replace filters monthly.\n")
    write(ws, "second-brain/memories/2026-11-10-nebulizer-settings-update.md",
          "# Nebulizer settings update\n\n> Runs at 55 psi.\n\n_Saved: 2026-11-10T10:00:00Z_\n"
          "_Supersedes: 2026-11-09-nebulizer-settings_\n\nRaised to 55 psi after the service.\n")
    write(ws, "second-brain/memories/2026-11-11-debt-avalanche.md",
          "# Debt avalanche\n\n> Highest APR first.\n\n_Saved: 2026-11-11T10:00:00Z_\n"
          "_Supersedes: 2026-11-09-nebulizer-settings, not-a-valid-id_\n\n"
          "Pay the card before the loan because its APR is higher.\n")

    # A hand-written memory.md: index and remember must refuse to overwrite it.
    return ws


def build_foreign_memory_index(dest: Path) -> Path:
    ws = dest / "ws-foreign-index"
    if ws.exists():
        shutil.rmtree(ws)
    ws.mkdir(parents=True)
    (ws / "second-brain").mkdir()
    shutil.copy2(BRAIN, ws / "second-brain" / "brain.py")
    write(ws, "memory.md", "hand written, not generated\n")
    write(ws, "second-brain/memories/2026-11-09-x.md",
          "# X\n\n> Y.\n\n_Saved: 2026-11-09T10:00:00Z_\n\nZ.\n")
    return ws


def write_inputs(dest: Path) -> None:
    """The app cases: JSONL of {name, args}. Paths are relative to the sandbox cwd, which holds
    a copy of `rust/fixtures` (the `--fresh` path) for every case."""
    ws = "rust/fixtures/ws"
    cases = [
        # index
        {"name": "index", "args": ["--root", ws, "index"]},
        {"name": "index-empty-workspace", "args": ["--root", "rust/fixtures/ws-empty", "index"]},
        {"name": "index-refuses-foreign-memory-index",
         "args": ["--root", "rust/fixtures/ws-foreign-index", "index"]},
        {"name": "index-recovers-tmp", "args": ["--root", "rust/fixtures/ws-tmp", "index"]},
        {"name": "index-root-after-subcommand", "args": ["index", "--root", ws]},
        {"name": "index-unicode-root", "args": ["--root", "rust/fixtures/ws-üni👍 space", "index"]},
        # query
        {"name": "query-memory", "args": ["--root", ws, "query", "what pressure does the nebulizer run at"]},
        {"name": "query-source", "args": ["--root", ws, "query", "how long do salsa peppers ferment"]},
        {"name": "query-duration", "args": ["--root", ws, "query", "how long does the debt avalanche take"]},
        {"name": "query-no-match", "args": ["--root", ws, "query", "zebra quantum banana"]},
        {"name": "query-empty-question", "args": ["--root", ws, "query", ""]},
        {"name": "query-non-ascii", "args": ["--root", ws, "query", "İstanbul café 👍🏽 e\u0301"]},
        {"name": "query-dash-question", "args": ["--root", ws, "query", "--", "-x"]},
        {"name": "query-no-reindex-stale",
         "args": ["--root", "rust/fixtures/ws-stale", "query", "--no-reindex", "nebulizer"]},
        {"name": "query-heals-stale", "args": ["--root", "rust/fixtures/ws-stale", "query", "nebulizer"]},
        {"name": "query-no-postings",
         "args": ["--root", "rust/fixtures/ws-no-postings", "query", "--no-reindex", "nebulizer"]},
        {"name": "query-not-indexed",
         "args": ["--root", "rust/fixtures/ws-empty", "query", "--no-reindex", "nebulizer"]},
        {"name": "query-not-indexed-heals", "args": ["--root", "rust/fixtures/ws-empty", "query", "nebulizer"]},
        {"name": "query-real-catalogue",
         "args": ["--root", "rust/fixtures/ws-real", "query", "--no-reindex", "interview preparation"]},
        # remember (the success path is clock-dependent; covered at the unit level with a pinned clock)
        {"name": "remember-empty-title",
         "args": ["--root", ws, "remember", "--title", "", "--summary", "s", "--body", "b"]},
        {"name": "remember-bad-supersedes-id",
         "args": ["--root", ws, "remember", "--title", "t", "--summary", "s", "--body", "b",
                  "--supersedes", "not-a-valid-id"]},
        {"name": "remember-missing-supersedes",
         "args": ["--root", ws, "remember", "--title", "t", "--summary", "s", "--body", "b",
                  "--supersedes", "2026-01-01-nope"]},
        {"name": "remember-foreign-memory-index",
         "args": ["--root", "rust/fixtures/ws-foreign-index", "remember", "--title", "t",
                  "--summary", "s", "--body", "b"]},
        # check
        {"name": "check-clean", "args": ["--root", ws, "check"]},
        {"name": "check-stale", "args": ["--root", "rust/fixtures/ws-stale", "check"]},
        {"name": "check-no-postings", "args": ["--root", "rust/fixtures/ws-no-postings", "check"]},
        {"name": "check-foreign-memory-index",
         "args": ["--root", "rust/fixtures/ws-foreign-index", "check"]},
        {"name": "check-not-indexed", "args": ["--root", "rust/fixtures/ws-empty", "check"]},
        # benchmark
        {"name": "benchmark", "args": ["--root", ws, "benchmark", "--repeat", "1", "--baseline-files", "1"]},
        {"name": "benchmark-no-questions", "args": ["--root", "rust/fixtures/ws-empty", "benchmark"]},
        {"name": "benchmark-bad-questions",
         "args": ["--root", ws, "benchmark", "--questions", "rust/fixtures/ws/TASKS.md"]},
        {"name": "benchmark-not-indexed",
         "args": ["--root", "rust/fixtures/ws-empty", "benchmark", "--questions",
                  "rust/fixtures/ws/second-brain/benchmark-questions.json"]},
        {"name": "benchmark-bad-repeat", "args": ["--root", ws, "benchmark", "--repeat", "0"]},
        # global / parser
        {"name": "bad-root", "args": ["--root", "rust/fixtures/does-not-exist", "index"]},
        {"name": "unknown-command", "args": ["frobnicate"]},
        {"name": "query-missing-question", "args": ["--root", ws, "query"]},
    ]
    with (dest / "inputs.jsonl").open("w", encoding="utf-8") as fh:
        for case in cases:
            fh.write(json.dumps(case, ensure_ascii=False) + "\n")


def main() -> None:
    dest = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(tempfile.mkdtemp(prefix="brain-fixture-"))
    dest.mkdir(parents=True, exist_ok=True)
    ws = build(dest)
    write(ws, "second-brain/benchmark-questions.json",
          '{"questions": [\n'
          '  {"id": "nebulizer", "question": "what pressure does the nebulizer run at", "expect_any": ["55 psi"]},\n'
          '  {"id": "salsa", "question": "how long do salsa peppers ferment", "expect_any": ["two weeks"]}\n'
          ']}\n')
    subprocess.run([sys.executable, str(BRAIN), "--root", str(ws), "index"], check=True,
                   stdout=subprocess.DEVNULL)
    (ws / "second-brain" / ".lock").unlink(missing_ok=True)

    # Indexed, then a source changed underneath the catalogue: query sees drift.
    stale = dest / "ws-stale"
    if stale.exists():
        shutil.rmtree(stale)
    shutil.copytree(ws, stale)
    with (stale / "TASKS.md").open("a", encoding="utf-8") as fh:
        fh.write("\n## Changed after indexing\n\n- [ ] a new line the index has not seen\n")

    # Indexed, then the postings index is lost.
    no_postings = dest / "ws-no-postings"
    if no_postings.exists():
        shutil.rmtree(no_postings)
    shutil.copytree(ws, no_postings)
    (no_postings / "second-brain" / "postings.json").unlink()

    # Leftover atomic-write temp file: index must recover it.
    tmp = dest / "ws-tmp"
    if tmp.exists():
        shutil.rmtree(tmp)
    shutil.copytree(ws, tmp)
    (tmp / "second-brain" / ".brain-stale123.tmp").write_text("partial\n", encoding="utf-8")

    # Only the brain itself: no catalogue yet.
    empty = dest / "ws-empty"
    if empty.exists():
        shutil.rmtree(empty)
    (empty / "second-brain").mkdir(parents=True)
    shutil.copy2(BRAIN, empty / "second-brain" / "brain.py")

    # A non-ASCII, spaced workspace path: path handling cases.
    uni = dest / "ws-üni👍 space"
    if uni.exists():
        shutil.rmtree(uni)
    write(uni, "notes/café.md", "# Café\n\n> Un résumé.\n\nLe café est prêt à quinze heures.\n")
    write(uni, "second-brain/README.md", "# Second Brain\n\n> Index local.\n")

    # The real workspace's generated index, read-only, for compatibility cases.
    real = dest / "ws-real"
    if real.exists():
        shutil.rmtree(real)
    (real / "second-brain").mkdir(parents=True)
    for name in ("catalogue.md", "postings.json"):
        shutil.copy2(SRC / name, real / "second-brain" / name)

    build_foreign_memory_index(dest)
    write_inputs(dest)
    print(dest)


if __name__ == "__main__":
    main()
