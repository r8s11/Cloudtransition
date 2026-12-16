#!/usr/bin/env python3
"""Render scan-2026-11-19.md from scan-2026-11-19.json. Single writer for all passes."""
import json, os
from collections import Counter

def write_md(doc, D):
    jobs, counts = doc["jobs"], doc["counts"]
    new_at = doc.get("refresh", {}).get("added_at", "2026-11-19T23:30:00Z")
    unresolved = doc.get("refresh", {}).get("builtin_urls_unresolved", 0)
    md, A = [], None
    A = md.append
    A("# Scout scan - 2026-11-19")
    A("")
    A("Free search-and-rank pass, run twice today: initial sweep 14:15, refresh 23:30. Listing metadata only; "
      "no full job descriptions read; no CV work; no paid step in the refresh.")
    A("")
    A("## Result counts")
    A("")
    A("- Scored in scope: **%d** (%d primary, %d secondary)" % (len(jobs), counts["primary_track"], counts["secondary_track"]))
    A("- Unique new listings after dedup: **%d** (%d initial + %d refresh)" % (
        counts["unique_new_after_dedup"], doc["passes"][0]["unique_new"], doc["passes"][1]["unique_new"]))
    A("- Excluded as out of scope: **%d**" % counts["excluded_out_of_scope"])
    A("- Raw results read across both passes: **%d** (the refresh re-reads the same board pages, so this is not distinct postings)"
      % counts["raw_results_fetched"])
    A("- Dedup: 190 prior-scored job_ids + prior company/title keys + applied/promoted companies")
    A("")
    A("## Sources used")
    A("")
    for s in doc["sources_used"]:
        A("- " + s)
    A("")
    A("Not used: " + "; ".join(doc["sources_not_used"]) + ".")
    A("")
    A("## Source failures")
    A("")
    by = Counter(f["source"] for f in doc["source_failures"])
    for k, v in sorted(by.items()):
        A("- **%s**: %d board/URL lookups returned 404 or errored - dead or expired board tokens, identical in both passes. Not an outage." % (k, v))
    A("- Built In per-job URL pattern: the 14:15 pass emitted `/job/<id>` (404 on every link). Repaired to `/job/<slug>/<id>`; "
      "%d of %d resolved from card hrefs, %d unresolved and flagged `verified_open: false`."
      % (len([j for j in jobs if j.get("source") == "Built In NYC"]) - unresolved,
         len([j for j in jobs if j.get("source") == "Built In NYC"]), unresolved))
    A("- USAJOBS and Adzuna skipped: no API key in the environment. LinkedIn skipped: no read API. Firecrawl search used in the initial pass only.")
    A("")
    A("## Top matches")
    A("")
    A("| # | Score | Company | Title | Location | Source | Posted | Pay | URL |")
    A("|---|-------|---------|-------|----------|--------|--------|-----|-----|")
    for i, j in enumerate(jobs[:25], 1):
        url = j.get("source_url") or ""
        link = "[link](%s)" % url if url else "unresolved"
        A("| %d | %d | %s | %s | %s | %s | %s | %s | %s |" % (
            i, j["scout_score"], j["company"].replace("|", "/"), j["title"].replace("|", "/"),
            (j.get("location") or "NYC-metro").replace("|", "/"), j["source"],
            j.get("posted") or "n/a", (j.get("salary") or "n/a").replace("|", "/"), link))
    A("")
    A("## New in the 23:30 refresh")
    A("")
    added_any = False
    for j in jobs:
        if j.get("discovered_at") == new_at:
            added_any = True
            A("- **%d** - %s, %s (%s, posted %s, %s)" % (j["scout_score"], j["company"], j["title"],
              j.get("location") or "NYC-metro", j.get("posted") or "n/a", j.get("salary") or "no pay shown"))
    if not added_any:
        A("- None.")
    A("")
    A("## Next 10 at 70+")
    A("")
    for j in [x for x in jobs[25:] if x["scout_score"] >= 70][:10]:
        A("- %d - %s, %s (%s, %s)" % (j["scout_score"], j["company"], j["title"], j.get("location") or "NYC-metro", j["source"]))
    A("")
    A("## Scoring method")
    A("")
    A("Tambora-style rubric: role match 30, skills 30, seniority 15, domain 15, location/eligibility 10. "
      "Skills evidence comes from listing-card skill tags and title/snippet keywords; the Built In seniority tag "
      "(Junior / Entry level / Mid / Senior) is applied where the card carries one. Missing pay or a missing snippet "
      "lowers confidence but nothing is invented. Scores are preliminary: Job Reader evaluates the full JD before "
      "any promotion.")
    A("")
    A("## Caveats")
    A("")
    for n in doc["notes"]:
        A("- " + n)
    A("")
    path = os.path.join(D, "scan-2026-11-19.md")
    open(path, "w").write("\n".join(md))
    return path

if __name__ == "__main__":
    D = os.path.dirname(os.path.abspath(__file__))
    doc = json.load(open(os.path.join(D, "scan-2026-11-19.json")))
    print(write_md(doc, D))
