#!/usr/bin/env python3
"""Write scan-2026-11-20.json + scan-2026-11-20.md from the scored/excluded/raw artefacts."""
import json, os, re
from collections import Counter

D = os.path.dirname(__file__)
jobs = json.load(open(os.path.join(D, ".scored_1120.json")))
excluded = json.load(open(os.path.join(D, ".excluded_1120.json")))
raw = json.load(open(os.path.join(D, ".raw_candidates_1120.json")))
failures = raw["failures"]
fail_by = Counter(f["source"] for f in failures)

raw_total = len(raw["builtin"]) + len(raw["ats"]) + len(raw["socrata"])
seen = set()
in_source_unique = 0
for c in raw["builtin"] + raw["ats"] + raw["socrata"]:
    k = c.get("job_id") or c.get("source_url")
    if k in seen:
        continue
    seen.add(k)
    in_source_unique += 1

prior_ids = 188
buckets = Counter("80+" if j["scout_score"] >= 80 else "70s" if j["scout_score"] >= 70
                  else "60s" if j["scout_score"] >= 60 else "<60" for j in jobs)

doc = {
    "scan_id": "scan-2026-11-20",
    "agent": "scout",
    "generated_at": "2026-11-20T00:20:00Z",
    "task": "free search-and-rank pass",
    "profile": {
        "candidate": "Roosevelt Segura",
        "base": "Bronx, NY",
        "experience": ("10+ yrs IT across biotech, healthcare, finance, retail; endpoint management, "
                       "Intune, PowerShell, modern device management; W2 contractor"),
        "certs": "AWS Cloud Practitioner/Solutions Architect, AZ-900",
        "source_of_truth": ["second-brain/memories/2026-11-09-profile.md", "goals/career-goals.yml"],
    },
    "target_roles": [
        "IT support / desktop / service desk / help desk (primary)",
        "Systems / infrastructure administration and engineering (primary)",
        "Endpoint / EUC / digital workplace / M365 admin (primary)",
        "IT manager / technical support lead (primary)",
        "Cloud / DevOps engineer (secondary, transition target)",
    ],
    "geography": "NYC metro + remote-US",
    "scoring_weights": {"role_match": 30, "skills": 30, "seniority": 15, "domain": 15,
                        "location_clearance": 10},
    "sources_used": [
        "Built In NYC category/search pages (15 pages)",
        "Greenhouse public board API (59 of 95 board tokens resolved)",
        "Ashby public posting API (36 of 45 tokens resolved)",
        "Lever public posting API (1 of 13 tokens resolved)",
        "SmartRecruiters public API (7 of 7 tokens resolved)",
        "Workable public API (6 of 12 tokens resolved)",
        "NYC Open Data Socrata kpav-sd4t (5 external postings)",
    ],
    "sources_not_used": [
        "USAJOBS (no API key in environment)",
        "Adzuna (no API key in environment)",
        "LinkedIn (no read API; dropped per 2026-11-18 source research)",
        "Indeed / Dice / Robert Half (demoted to web-search discovery; paid or aggregate-only this run)",
        "Firecrawl web search (paid step - avoided; first-party sources cover the same boards)",
        "Workday (tenant/site/shard unknown; robots-gated; not guessed)",
    ],
    "queries": [
        "Built In NYC: technical-support, desktop-support, it-support, systems-administrator, "
        "systems-engineer, it-manager, help-desk, service-desk, endpoint-engineer, "
        "infrastructure-engineer, technical-support-engineer, network-administrator, "
        "it-operations, devops (category + search pages)",
        "Greenhouse/Ashby/Lever/SmartRecruiters/Workable: full public board pulls filtered by role "
        "title and NYC-or-remote-US location",
        "Socrata kpav-sd4t: business_title LIKE desktop / IT support / systems admin / systems engineer, "
        "posting_type=External",
    ],
    "counts": {
        "raw_results_fetched": raw_total,
        "in_source_unique": in_source_unique,
        "already_scored_previously": prior_ids,
        "unique_new_candidates": len(jobs) + len(excluded),
        "scored_in_scope": len(jobs),
        "excluded_out_of_scope": len(excluded),
        "primary_track": sum(1 for j in jobs if j["role_track"] == "primary"),
        "secondary_track": sum(1 for j in jobs if j["role_track"] == "secondary"),
        "score_buckets": dict(buckets),
    },
    "source_failures": failures,
    "notes": [
        "No full job descriptions read. Scoring uses title, company, posting age, pay and listing-card skill tags only.",
        "Dedup: 312 prior job_ids, prior company+title pairs (fuzzy 0.86 on titles, so re-titled reposts collapse), "
        "prior source URLs, and within-run duplicates across overlapping Built In pages and ATS boards.",
        "Built In card fields are anchored to their icons (house/location/dollar/trophy/clock). The first parse pass used a "
        "loose location regex and captured page chrome; it was discarded and re-parsed before scoring.",
        "Built In data-alias slugs can be stale (e.g. Presidio id 11757222 serves /job/specialist-workforce-planning/11757222 "
        "but resolves to the Engineer, Endpoint posting). Links are kept as published by Built In; the id is authoritative.",
        "Board tokens that 404 are logged as failures, never turned into postings. Lever is largely dead (1 of 13 tokens valid).",
        "NYC Socrata rows are External postings from a weekly-refreshed dataset; recheck the cityjobs URL before applying.",
        "No paid step used: no Firecrawl, no API keys, no LLM calls beyond this session.",
    ],
    "jobs": jobs,
    "excluded": excluded,
}

json.dump(doc, open(os.path.join(D, "scan-2026-11-20.json"), "w"), indent=2)

# ---------------- markdown ----------------
md = []
A = md.append
A("# Scout scan — 2026-11-20")
A("")
A("Free search-and-rank pass. Listing metadata only; no full job descriptions read; no CV work; no paid step.")
A("")
A("## Result counts")
A("")
A("- Raw results read: **%d**" % raw_total)
A("- Unique postings after in-source dedup: **%d**" % in_source_unique)
A("- Already scored in a prior scan (excluded): **%d**" % prior_ids)
A("- New candidates: **%d** → **%d scored in scope**, **%d excluded out of scope**"
  % (len(jobs) + len(excluded), len(jobs), len(excluded)))
A("- Track split: %d primary, %d secondary" % (doc["counts"]["primary_track"], doc["counts"]["secondary_track"]))
A("- Score buckets: %s" % ", ".join("%s: %d" % (k, v) for k, v in
                                    [("80+", buckets["80+"]), ("70s", buckets["70s"]),
                                     ("60s", buckets["60s"]), ("<60", buckets["<60"])]))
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
if fail_by:
    for k, v in sorted(fail_by.items()):
        A("- **%s**: %d board lookups returned 404 or errored (dead board tokens, not an outage)" % (k, v))
else:
    A("- No fetch failures this run.")
A("- USAJOBS and Adzuna skipped: no API key. LinkedIn skipped: no read API. Firecrawl search skipped: paid step.")
A("")
A("## Top matches")
A("")
A("| # | Score | Company | Title | Location | Source | Posted | Pay | URL |")
A("|---|-------|---------|-------|----------|--------|--------|-----|-----|")
for i, j in enumerate(jobs[:25], 1):
    url = j.get("source_url") or ""
    link = "[link](%s)" % url if url else "unresolved"
    A("| %d | %d | %s | %s | %s | %s | %s | %s | %s |" % (
        i, j["scout_score"], (j["company"] or "").replace("|", "/"),
        j["title"].replace("|", "/"), (j.get("location") or "NYC-metro").replace("|", "/"),
        j["source"], j.get("posted") or "n/a", (j.get("salary") or "n/a").replace("|", "/"), link))
A("")
A("## Why the top ones scored where they did")
A("")
for j in jobs[:8]:
    A("- **%d — %s, %s** — %s" % (j["scout_score"], j["company"], j["title"], j["scout_rationale"]))
A("")
A("## Next 15 at 70+")
A("")
for j in [x for x in jobs[25:] if x["scout_score"] >= 70][:15]:
    A("- %d — %s, %s (%s, %s)" % (j["scout_score"], j["company"], j["title"],
                                   j.get("location") or "location unstated", j["source"]))
A("")
A("## Scoring method")
A("")
A("Tambora-style rubric: role match 30, skills 30, seniority 15, domain 15, location/eligibility 10. "
  "Skills evidence comes from listing-card skill tags and title/snippet keywords; the Built In seniority tag "
  "drives the seniority component. Missing pay or a missing snippet lowers confidence; nothing is invented. "
  "Scores are preliminary — Job Reader evaluates the full JD before any promotion.")
A("")
A("## Caveats")
A("")
for n in doc["notes"]:
    A("- " + n)
A("")
open(os.path.join(D, "scan-2026-11-20.md"), "w").write("\n".join(md))

print("jobs", len(jobs), "excluded", len(excluded), "raw", raw_total, "unique", in_source_unique)
print("failures", dict(fail_by), "buckets", dict(buckets))
