"""Refresh the local Skill Gaps report. No provider or network access."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import skill_gaps


def main() -> int:
    try:
        result = skill_gaps.refresh_report(skill_gaps.report_path())
    except OSError:
        print("Could not refresh the Skill Gaps report. Previous report kept; check workspace access.", file=sys.stderr)
        return 1
    except ValueError as error:
        print(error, file=sys.stderr)
        return 1
    coverage = result["coverage"]
    print(f"Refreshed Skill Gaps from {coverage['readings']} distinct saved postings.")
    print(f"Ranked {len(result['ranking'])} learning priorities; skipped {coverage['invalid']} invalid readings.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
