#!/usr/bin/env python3
"""Finalize scan-2026-11-19 after the 23:2x refresh pass.
- keeps all 119 jobs from the 14:15 pass
- repairs Built In per-job URLs (/job/<slug>/<id>)
- adds newly discovered listings from the refresh sweep
- records the refresh pass counts honestly
"""
import json, os, re
from collections import Counter

D = os.path.dirname(__file__)
doc = json.load(open(os.path.join(D, "scan-2026-11-19.json")))
scored_new = json.load(open(os.path.join(D, ".scored_refresh.json")))
excluded_new = json.load(open(os.path.join(D, ".excluded_refresh.json")))
raw = json.load(open(os.path.join(D, ".raw_candidates.json")))
urlmap = json.load(open(os.path.join(D, ".builtin_urlmap.json")))["urlmap"]
urlmap.update(json.load(open(os.path.join(D, ".builtin_urlmap_extra.json"))))

# ---- 1. repair Built In URLs on the existing pass ----
fixed = unresolved = 0
for j in doc["jobs"]:
    if j.get("source") == "Built In NYC":
        jid = str(j.get("external_id") or "")
        if jid in urlmap:
            if j.get("source_url") != urlmap[jid]:
                j["source_url"] = urlmap[jid]
                fixed += 1
        else:
            j["source_url"] = None
            j["verified_open"] = False
            j["verification"] = ("Built In card seen on 2026-11-19 14:15 category sweep, but the per-job slug "
                                 "was not resolvable on the 23:30 re-sweep - verify before applying")
            unresolved += 1

# ---- 2. score/import the refresh pass ----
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
    return re.sub(r"\s+", " ", s).strip()[:320]

def rationale(j):
    b = j["score_breakdown"]
    t = j["title"]
    blob = (t + " " + (j.get("snippet") or "")).lower()
    sk = [n for p, n in SKILL_PATTERNS if re.search(p, blob, re.I)][:5]
    parts = ["title maps directly to a primary support/sysadmin/endpoint target track"
             if j["role_track"] == "primary"
             else "DevOps/cloud title fits the secondary transition track; cloud work is fundamentals-level"]
    parts.append("listing card shows " + "/".join(sk) if sk else "stack detail not in listing snippet")
    if j.get("posted"):
        parts.append("posted " + str(j["posted"]).lower())
    parts.append("pay " + str(j["salary"]) if j.get("salary") else "no pay shown")
    loc = (j.get("location") or "").strip()
    parts.append("location " + (loc if loc else "NYC-metro by category page"))
    if re.search(r"senior|sr\.?|lead|staff|principal", t, re.I):
        parts.append("senior title is a stretch from contractor level")
    return ("; ".join(parts)) + "."

existing_ids = {j.get("job_id") for j in doc["jobs"]}
existing_ct = {(j.get("company", "") + " | " + j.get("title", "")).lower() for j in doc["jobs"]}

OUT_OF_SCOPE_NEW = {
    "builtin-12349596": "Aberdeen Proving Ground, MD - outside NYC metro; defense SATCOM role",
    "builtin-12359566": "defense SATCOM role, no location shown; outside Scout's target track/geography",
    "builtin-12360249": "federal-contractor systems engineering (likely cleared, site unstated); outside NYC confidence",
}
added = 0
for j in scored_new:
    if j["job_id"] in OUT_OF_SCOPE_NEW:
        excluded_new.append({"job_id": j["job_id"], "title": j["title"],
                             "company": j.get("company"), "reason": OUT_OF_SCOPE_NEW[j["job_id"]]})
        continue
    if j["job_id"] in existing_ids or (j.get("company", "") + " | " + j["title"]).lower() in existing_ct:
        continue
    j["snippet"] = clean_text(j.get("snippet"))
    j["scout_rationale"] = rationale(j)
    j["scoring_basis"] = ("Scout preliminary score from listing metadata/card snippets only (Tambora rubric 30/30/15/15/10); "
                          "full JD not read - Job Reader to evaluate.")
    j["discovered_at"] = "2026-11-19T23:30:00Z"
    j["discovered_by"] = "scout"
    j["stage"] = "BACKLOG"
    j["verified_open"] = True
    j["verification"] = "Listed on Built In NYC category page fetched 2026-11-19 23:30 refresh"
    j["submitted_externally"] = False
    j.pop("needs_review", None)
    if j.get("source") == "Built In NYC" and str(j.get("external_id")) in urlmap:
        j["source_url"] = urlmap[str(j["external_id"])]
    doc["jobs"].append(j)
    existing_ids.add(j["job_id"])
    added += 1

doc["jobs"].sort(key=lambda x: (-x["scout_score"], x.get("company", "")))

# de-dup excluded list on job_id
seen, ex = set(), []
for e in doc["excluded"] + excluded_new:
    if e.get("job_id") in seen:
        continue
    seen.add(e.get("job_id"))
    ex.append(e)
doc["excluded"] = ex

# ---- 3. counts / notes ----
doc["generated_at"] = "2026-11-19T23:35:00Z"
doc["passes"] = [
    {"pass": "initial", "at": "2026-11-19T14:15:00Z", "raw_results": 371, "unique_new": 219,
     "scored": 119, "excluded": 99},
    {"pass": "refresh", "at": "2026-11-19T23:30:00Z",
     "raw_results": len(raw["builtin"]) + len(raw["ats"]) + len(raw["socrata"]),
     "unique_new": len(scored_new) + len(excluded_new), "scored": added,
     "excluded": len(excluded_new)},
]
doc["counts"] = {
    "raw_results_fetched": doc["passes"][0]["raw_results"] + doc["passes"][1]["raw_results"],
    "raw_results_note": "sum of both passes; the refresh re-reads the same board pages, so this overstates distinct postings",
    "unique_new_after_dedup": doc["passes"][0]["unique_new"] + doc["passes"][1]["unique_new"],
    "scored_in_scope": len(doc["jobs"]),
    "excluded_out_of_scope": len(doc["excluded"]),
    "primary_track": sum(1 for j in doc["jobs"] if j["role_track"] == "primary"),
    "secondary_track": sum(1 for j in doc["jobs"] if j["role_track"] == "secondary"),
    "dedup_prior_job_ids": 190,
}
doc["sources_used"][-1] = "Web search (9 queries, discovery only; per-job URLs HTTP-validated) - initial pass only"
doc["notes"] = [
    "No full job descriptions read. Scoring uses title, company, posting age, pay and listing-card skill tags from category pages/APIs.",
    "Two passes today: initial sweep at 14:15 and a refresh at 23:30 that added %d listings and re-checked the boards." % added,
    "Built In per-job URL defect fixed: the 14:15 pass wrote /job/<id>, which returns 404. All Built In links now use the "
    "canonical /job/<slug>/<id> form recovered from card hrefs; %d of %d resolved, %d remain unresolved and are marked verified_open=false."
    % (len(urlmap), len([j for j in doc["jobs"] if j.get("source") == "Built In NYC"]), unresolved),
    "Dedup against 190 prior-scored job_ids, prior company/title keys, and confirmed applied-to/promoted companies.",
    "Greenhouse/Ashby/Lever/SmartRecruiters/Workable board tokens that returned 404 are logged as failures, not invented postings. "
    "The same 50 tokens failed in both passes - dead board slugs, not an outage.",
    "NYC Socrata rows are External postings from a weekly-refreshed dataset; recheck the cityjobs URL before applying.",
    "Firecrawl web search was used in the initial pass only; the refresh used first-party sources to avoid re-billing a paid step.",
]
doc["refresh"] = {"added_job_ids": [j["job_id"] for j in scored_new if j["job_id"] in {x["job_id"] for x in doc["jobs"]}],
                  "added_count": added,
                  "builtin_urls_repaired": fixed,
                  "builtin_urls_unresolved": unresolved}

json.dump(doc, open(os.path.join(D, "scan-2026-11-19.json"), "w"), indent=2)

# ---------------- markdown ----------------
md = []
A = md.append
A("# Scout scan - 2026-11-19")
A("")
A("Free search-and-rank pass, run twice today: initial sweep 14:15, refresh 23:30. Listing metadata only; "
  "no full job descriptions read; no CV work; no paid step in the refresh.")
A("")
A("## Result counts")
A("")
A("- Scored in scope: **%d** (%d primary, %d secondary)" % (len(doc["jobs"]), doc["counts"]["primary_track"], doc["counts"]["secondary_track"]))
A("- Unique new listings after dedup: **%d** (%d initial + %d refresh)" % (
    doc["counts"]["unique_new_after_dedup"], doc["passes"][0]["unique_new"], doc["passes"][1]["unique_new"]))
A("- Excluded as out of scope: **%d**" % len(doc["excluded"]))
A("- Raw results read across both passes: **%d** (re-reads the same board pages in the refresh, so not distinct postings)" % doc["counts"]["raw_results_fetched"])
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
  "%d of %d resolved from card hrefs, %d unresolved and flagged `verified_open: false`." % (len(urlmap), len([j for j in doc['jobs'] if j.get('source')=='Built In NYC']), unresolved))
A("- USAJOBS and Adzuna skipped: no API key in the environment. LinkedIn skipped: no read API. Firecrawl search used in the initial pass only.")
A("")
A("## Top matches")
A("")
A("| # | Score | Company | Title | Location | Source | Posted | Pay | URL |")
A("|---|-------|---------|-------|----------|--------|--------|-----|-----|")
for i, j in enumerate(doc["jobs"][:25], 1):
    url = j.get("source_url") or ""
    link = "[link](%s)" % url if url else "unresolved"
    A("| %d | %d | %s | %s | %s | %s | %s | %s | %s |" % (
        i, j["scout_score"], j["company"].replace("|", "/"), j["title"].replace("|", "/"),
        (j.get("location") or "NYC-metro").replace("|", "/"), j["source"],
        j.get("posted") or "n/a", (j.get("salary") or "n/a").replace("|", "/"), link))
A("")
A("## New in the 23:30 refresh")
A("")
for j in doc["jobs"]:
    if j.get("discovered_at") == "2026-11-19T23:30:00Z":
        A("- **%d** - %s, %s (%s, posted %s, %s)" % (j["scout_score"], j["company"], j["title"],
          j.get("location") or "NYC-metro", j.get("posted") or "n/a", j.get("salary") or "no pay shown"))
A("")
A("## Next 10 at 70+")
A("")
for j in [x for x in doc["jobs"][25:] if x["scout_score"] >= 70][:10]:
    A("- %d - %s, %s (%s, %s)" % (j["scout_score"], j["company"], j["title"], j.get("location") or "NYC-metro", j["source"]))
A("")
A("## Scoring method")
A("")
A("Tambora-style rubric: role match 30, skills 30, seniority 15, domain 15, location/eligibility 10. "
  "Skills evidence comes from listing-card skill tags and title/snippet keywords; missing pay or a missing "
  "snippet lowers confidence but nothing is invented. Scores are preliminary: Job Reader evaluates the full JD "
  "before any promotion.")
A("")
A("## Caveats")
A("")
for n in doc["notes"]:
    A("- " + n)
A("")

open(os.path.join(D, "scan-2026-11-19.md"), "w").write("\n".join(md))
print("jobs", len(doc["jobs"]), "added", added, "excluded", len(doc["excluded"]),
      "urls fixed", fixed, "unresolved", unresolved)
print(dict(Counter("80+" if j["scout_score"] >= 80 else "70s" if j["scout_score"] >= 70 else "60s" if j["scout_score"] >= 60 else "<60" for j in doc["jobs"])))
