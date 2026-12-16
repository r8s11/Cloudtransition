"""Session 33: night-gig rows stay out of Today's IT flow and the IT counts."""

import sys
from datetime import date
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from core import config  # noqa: E402
from core.interview_view import it_only  # noqa: E402
from routes import pages  # noqa: E402

TODAY = date.today().isoformat()
TRACKER = f"""active_applications:
  - company: "Gig Bar"
    role: "Barback"
    track: gig
    status: new_lead
    priority: high
  - company: "Night Club"
    role: "Host"
    track: gig
    status: waiting
    timeline:
      - date: "{TODAY}"
        stage: "applied"
"""


def test_gig_rows_never_reach_today(tmp_path, monkeypatch):
    jobs = tmp_path / "job-applications.yml"
    jobs.write_text(TRACKER)
    monkeypatch.setattr(config, "JOBS_FILE", jobs)

    ctx = pages.build_context()
    plan = ctx["now_plan"]
    shown = [plan["now"], *plan["then"]]
    assert not any(item.get("kind") == "apply" for item in shown)
    assert not any(item.get("title") in ("Gig Bar", "Night Club") for item in shown)
    assert plan["counts"]["today"] == 0  # the gig application does not raise the IT count
    assert ctx["outreach"]["today"] == 0
    assert ctx["practice"] is None
    # Interviews still lists the gigs in their own group.
    assert {r["company"] for r in ctx["interview_gigs"]} == {"Gig Bar", "Night Club"}


def test_it_only_keeps_untracked_and_it_rows():
    data = {"active_applications": [{"company": "A"}, {"company": "B", "track": "IT"}, {"company": "C", "track": " Gig "}]}
    assert [a["company"] for a in it_only(data)["active_applications"]] == ["A", "B"]
