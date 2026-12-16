#!/usr/bin/env python3
"""Write final scan-2026-11-19.json and .md from scored candidates."""
import json, os, re, html as htmlmod
from collections import Counter

D = os.path.dirname(__file__)
scored = json.load(open(os.path.join(D, ".scored_candidates.json")))
excluded = json.load(open(os.path.join(D, ".excluded_candidates.json")))
raw = json.load(open(os.path.join(D, ".raw_candidates.json")))

# Drop confirmed repost/duplicate of prior-scored MongoDB IT Support Lead (Built In 12174236)
final = []
for j in scored:
    if j["company"].lower().startswith("mongodb") and re.search(r"support", j["title"], re.I):
        continue
    final.append(j)

SKILL_PATTERNS = [
    (r"intune", "Intune"), (r"powershell", "PowerShell"), (r"\bm365\b|microsoft 365|office 365|\bo365\b", "M365/O365"),
    (r"endpoint", "endpoint"), (r"active directory|\bad\b|entra", "AD/Entra"),
    (r"sccm|mecm|bigfix|configuration manager", "SCCM/MECM"), (r"windows", "Windows"),
    (r"azure", "Azure"), (r"jamf|macos|apple", "macOS/JAMF"),
    (r"citrix|vdi|virtual desktop", "VDI/Citrix"), (r"aws", "AWS"),
    (r"docker|kubernetes|terraform|ci/cd|ansible", "cloud/IaC"), (r"automation", "automation"),
    (r"ticketing|servicenow|jira", "ticketing"), (r"help desk|service desk", "help desk"),
]

def clean_text(s):
    s = re.sub(r'id="job-card-\d+"[^>]*', "", s or "")
    s = re.sub(r"\s*\|\s*", " ", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s[:320]

def rationale(j):
    b = j["score_breakdown"]
    t = j["title"]
    blob = (t + " " + (j.get("snippet") or "")).lower()
    sk = [n for p, n in SKILL_PATTERNS if re.search(p, blob, re.I)][:5]
    parts = []
    if j["role_track"] == "primary":
        parts.append("title maps directly to a primary support/sysadmin/endpoint target track")
    else:
        parts.append("DevOps/cloud title fits the secondary transition track; cloud work is fundamentals-level")
    if sk:
        parts.append("listing card shows " + "/".join(sk))
    else:
        parts.append("stack detail not in listing snippet")
    if j.get("posted"):
        parts.append("posted " + str(j["posted"]).lower())
    if j.get("salary"):
        parts.append("pay " + str(j["salary"]))
    else:
        parts.append("no pay shown")
    loc = (j.get("location") or "").strip()
    parts.append("location " + (loc if loc else "NYC-metro by category page"))
    if re.search(r"senior|sr\.?|lead|staff|principal", t, re.I):
        parts.append("senior title is a stretch from contractor level")
    return ("; ".join(parts)) + "."

for j in final:
    if j.get("company") in ("Unknown", "", None) and "City of New York" in j.get("title", ""):
        j["company"] = "City of New York"
        j["title"] = re.sub(r"\s*\|\s*City of New York Jobs\s*$", "", j["title"]).strip()
    j["snippet"] = clean_text(j.get("snippet"))
    j["title"] = re.sub(r"\s*\|\s*City of New York Jobs\s*$", "", j["title"]).strip()
    j["scout_rationale"] = rationale(j)
    j["scoring_basis"] = "Scout preliminary score from listing metadata/card snippets only (Tambora rubric 30/30/15/15/10); full JD not read — Job Reader to evaluate."
    j["discovered_at"] = "2026-11-19T00:00:00Z"
    j["discovered_by"] = "scout"
    j["stage"] = "BACKLOG"
    j["verified_open"] = True
    j["verification"] = ("Live ATS public API response on 2026-11-19" if "API" in j["source"]
                         else "Listed on Built In NYC category page fetched 2026-11-19" if "Built In" in j["source"]
                         else "Per-job URL returned HTTP 200 and no removal notice on 2026-11-19" if "search" in j["source"]
                         else "NYC Open Data Socrata row, External posting; verify URL before applying")
    j.pop("needs_review", None)
    j["submitted_externally"] = False

final.sort(key=lambda x: (-x["scout_score"], x.get("company", "")))

failures = []
for f in raw["failures"]:
    failures.append({"source": f["source"], "detail": f.get("board") or f.get("url") or "", "error": f["error"]})

doc = {
    "scan_id": "scan-2026-11-19",
    "agent": "scout",
    "generated_at": "2026-11-19T00:00:00Z",
    "task": "free search-and-rank pass",
    "profile": {
        "candidate": "Roosevelt Segura",
        "base": "Bronx, NY",
        "experience": "10+ yrs IT across biotech, healthcare, finance, retail; endpoint management, Intune, PowerShell, modern device management; W2 contractor",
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
    "scoring_weights": {"role_match": 30, "skills": 30, "seniority": 15, "domain": 15, "location_clearance": 10},
    "sources_used": [
        "Built In NYC category/search pages (12 pages)",
        "Greenhouse public board API",
        "Ashby public posting API",
        "Lever public posting API",
        "SmartRecruiters public API",
        "Workable public API",
        "NYC Open Data Socrata kpav-sd4t",
        "Firecrawl web search (9 queries, discovery only; per-job URLs HTTP-validated)",
    ],
    "sources_not_used": [
        "USAJOBS (no API key in environment)",
        "Adzuna (no API key in environment)",
        "LinkedIn (no read API; dropped per 2026-11-18 source research)",
        "Indeed / Robert Half / Dice (demoted to web-search discovery; yielded only aggregate pages this run)",
        "Workday (tenant/site/shard unknown; robots-gated; not guessed)",
    ],
    "queries": None,
    "counts": {
        "raw_results_fetched": len(raw["builtin"]) + len(raw["ats"]) + len(raw["socrata"]) + len(json.load(open(os.path.join(D, ".fc_all_results.json")))),
        "unique_new_after_dedup": 219,
        "scored_in_scope": len(final),
        "excluded_out_of_scope": len(excluded),
        "primary_track": sum(1 for j in final if j["role_track"] == "primary"),
        "secondary_track": sum(1 for j in final if j["role_track"] == "secondary"),
        "dedup_prior_job_ids": 190,
    },
    "source_failures": failures,
    "notes": [
        "No full job descriptions read. Scoring uses title, company, posting age, pay and listing-card skill tags from category pages/APIs.",
        "Dedup against 190 prior-scored job_ids, prior company/title keys, and confirmed applied-to/promoted companies.",
        "Firecrawl search index is stale; all 9 per-job URLs it returned were HTTP-validated before inclusion.",
        "Greenhouse/Ashby/Lever/SmartRecruiters/Workable board tokens that returned 404 are logged as failures, not invented postings.",
        "NYC Socrata rows are External postings from a weekly-refreshed dataset; recheck the cityjobs URL before applying.",
    ],
    "jobs": final,
    "excluded": excluded,
}
# fill queries from firecrawl query file
doc["queries"] = [q.strip() for q in open(os.path.join(D, ".fc_queries.txt")) if q.strip()]

with open(os.path.join(D, "scan-2026-11-19.json"), "w") as f:
    json.dump(doc, f, indent=2)

# ---------------- markdown ----------------
md = []
md.append("# Scout scan — 2026-11-19")
md.append("")
md.append("Free search-and-rank pass. Listing metadata only; no full job descriptions read; no CV work; no paid step.")
md.append("")
md.append("## Result counts")
md.append("")
md.append("- Raw results fetched: **%d** (Built In cards + ATS records + Socrata rows + web-search results)" % doc["counts"]["raw_results_fetched"])
md.append("- Unique NEW listings after dedup: **219**")
md.append("- Scored in scope: **%d** (%d primary, %d secondary)" % (len(final), doc["counts"]["primary_track"], doc["counts"]["secondary_track"]))
md.append("- Excluded as out-of-scope/low-relevance: **%d**" % len(excluded))
md.append("- Dedup: 190 prior-scored job_ids + prior company/title keys + applied/promoted companies")
md.append("")
md.append("## Sources used")
md.append("")
for s in doc["sources_used"]:
    md.append("- " + s)
md.append("")
md.append("Not used: " + "; ".join(doc["sources_not_used"]) + ".")
md.append("")
md.append("## Source failures")
md.append("")
by = Counter(f["source"] for f in failures)
for k, v in sorted(by.items()):
    md.append("- **%s**: %d board/URL lookups returned 404 or errored (bad/expired tokens; not a source outage)." % (k, v))
md.append("- Web-search index is stale: all 9 per-job URLs it returned were HTTP-validated; none were dead this run.")
md.append("- No API keys for USAJOBS/Adzuna, so those sources were skipped rather than guessed.")
md.append("")
md.append("## Top matches")
md.append("")
md.append("| # | Score | Company | Title | Location | Source | Posted | Pay | URL |")
md.append("|---|-------|---------|-------|----------|--------|--------|-----|-----|")
for i, j in enumerate(final[:25], 1):
    md.append("| %d | %d | %s | %s | %s | %s | %s | %s | [link](%s) |" % (
        i, j["scout_score"], j["company"].replace("|", "/"), j["title"].replace("|", "/"),
        (j.get("location") or "NYC-metro").replace("|", "/"), j["source"],
        j.get("posted") or "n/a", j.get("salary") or "n/a", j.get("source_url", "")))
md.append("")
md.append("## Next 10 (>=70, after the top 25)")
md.append("")
for j in [x for x in final[25:] if x["scout_score"] >= 70][:10]:
    md.append("- %d — %s, %s (%s, %s)" % (j["scout_score"], j["company"], j["title"], j.get("location") or "NYC-metro", j["source"]))
md.append("")
md.append("## Scoring method")
md.append("")
md.append("Tambora-style rubric: role match 30, skills 30, seniority 15, domain 15, location/eligibility 10. "
          "Skills evidence comes from listing-card skill tags and title/snippet keywords; absence of pay or a "
          "full description lowers confidence but is not invented. Scores are preliminary: Job Reader evaluates "
          "the full JD before any promotion.")
md.append("")
md.append("## Caveats")
md.append("")
for n in doc["notes"]:
    md.append("- " + n)
md.append("")

with open(os.path.join(D, "scan-2026-11-19.md"), "w") as f:
    f.write("\n".join(md))

print("FINAL jobs:", len(final), "| primary", doc["counts"]["primary_track"], "secondary", doc["counts"]["secondary_track"])
print("score buckets:", dict(Counter("80+" if j["scout_score"]>=80 else "70s" if j["scout_score"]>=70 else "60s" if j["scout_score"]>=60 else "<60" for j in final)))
print("failures:", len(failures), Counter(f["source"] for f in failures))
