"""Publish the November 21 metadata snapshot without changing earlier scans."""
import json
import re
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

D = Path(__file__).resolve().parent
M = D.parent / "memory"
SCAN = "scan-2026-11-21"
ts = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")
data = json.loads((D / ".raw-metadata-2026-11-21.json").read_text())
code = (D / ".merge_score_1120.py").read_text()
ns = {"re": re}
exec(code[code.index("PRIMARY ="):code.index("\nscored, excluded =")], ns)
exec(code[code.index("PRETTY ="):code.index("\nfor c in raw")], ns)
rank_code = (D / ".refresh_rank_1120.py").read_text()
scope = dict(re=re, urlsplit=urlsplit, ns=ns, ts=ts)
exec(rank_code[rank_code.index("def title_key"):rank_code.index("\npast =")], scope)
exec(rank_code[rank_code.index("def rank"):rank_code.index("\nfor job in distinct:")], scope)
ns["NEG"].extend([r"\betl\b", r"\bdata platform\b"])

def keys(job, kinds):
    return tuple(k for k in scope["keys"](job) if k[0] in kinds)

def accumulate(index, job, value, kinds):
    for key in keys(job, kinds):
        entries = index.setdefault(key, [])
        if value not in entries:
            entries.append(value)

def candidates(index, job, kinds):
    return [v for k in keys(job, kinds) for v in index.get(k, [])]

def location_key(value):
    value = re.sub(r"\b(?:nyc|new york city|manhattan)\b", "new york", value.casefold())
    return " ".join(re.findall(r"[a-z0-9]+", value))

def same_place(a, b):
    x, y = (location_key(r.get("location") or "") for r in (a, b))
    pinned = {"", "remote", "united states", "united states of america", "us", "usa"}
    return x not in pinned and y not in pinned and (
        x == y or (x in {"new york", "new york ny"} and y in {"new york", "new york ny"})
    )

identity = {"id", "url", "builtin"}
role = {"role"}
prior = {}
for p in sorted(D.glob("scan-2026-*.json")):
    if p.stem == SCAN:
        continue
    doc = json.loads(p.read_text())
    for job in doc.get("jobs", []):
        accumulate(prior, {**job, "source_url": job.get("source_url") or job.get("url")},
                   (p.stem, job["job_id"]), identity | role)
log = M / "log.jsonl"
for line in log.read_text().splitlines():
    ev = json.loads(line)
    if ev.get("type", ev.get("event")) == "score_outcome" and ev.get("job_id"):
        accumulate(prior, {**ev, "source_url": ev.get("url")},
                   (ev.get("scan_id"), ev["job_id"]), identity | role)

rows = data["builtin"] + data["ats"] + data["socrata"]
index, jobs = {}, []
for row in rows:
    row["company"] = ns["PRETTY"].get(row.get("board"), row["company"])
    hits = candidates(index, row, identity)
    if not hits:
        hits = list(dict.fromkeys(
            i for i in candidates(index, row, role)
            if all(occ["source"] != row["source"] for occ in jobs[i]["source_occurrences"])
            and same_place(row, jobs[i])
        ))
    occurrence = {k: row[k] for k in ("job_id", "source", "source_url")}
    if len(set(hits)) == 1:
        i = hits[0]
        merged = jobs[i]
        if occurrence not in merged["source_occurrences"]:
            merged["source_occurrences"].append(occurrence)
        for field in ("company", "location", "salary", "work_model", "seniority_hint", "source_url"):
            if not merged.get(field) and row.get(field):
                merged[field] = row[field]
    else:
        i = len(jobs)
        jobs.append({**row, "source_occurrences": [occurrence]})
    accumulate(index, row, i, identity | role)

for job in jobs:
    past = candidates(prior, job, identity)
    for occ in job["source_occurrences"]:
        past += candidates(prior, {**job, **occ}, identity)
    role_hits = candidates(prior, job, role)
    # Role-only matches flag possible reposts, not confirmed requisition repeats.
    job["prior_job_id"] = past[0][1] if past else None
    job["prior_scan"] = past[0][0] if past else None
    job["possible_prior_role"] = not past and bool(role_hits)
    job.update(scope["rank"](job))
    if re.search(r"\b\d+(?:\.\d+)?K\b.*\bhourly\b", job.get("salary") or "", re.I):
        job["salary_note"] = "Inconsistent pay units on source card; do not rely on this figure."
        job["salary"] = ""
    job.update(score=job["scout_score"], rationale=job["scout_rationale"], url=job.get("source_url") or "")

jobs.sort(key=lambda j: (-j["score"], j["company"].casefold(), j["job_id"]))
in_scope = [j for j in jobs if j["role_track"] != "out_of_scope"]
new = [j for j in in_scope if not j["prior_job_id"] and not j["possible_prior_role"]]
top = [j for j in in_scope if j["url"]][:5]
new_top = [j for j in new if j["url"]][:5]
surfaced = {j["job_id"] for j in top + new_top}
queries = data["requests"]
failures = [q for q in queries if q["status"] == "failed"]
skipped = Counter(q["reason"] for q in queries if q["status"] == "skipped")
coverage = {}
for q in queries:
    c = coverage.setdefault(q["source"], dict(ok=0, failed=0, skipped=0, rows=0))
    c[q["status"]] += 1
    c["rows"] += q.get("result_count", 0)
not_run = {
    "Workday": "No configured tenant in the source roster.",
    "USAJOBS / Adzuna": "No configured free API connection in the source roster.",
    "Firecrawl": "No credit-based discovery used.",
}
counts = dict(raw_results=len(rows), unique_found=len(jobs), scored=len(jobs),
              duplicates_merged=len(rows) - len(jobs), in_scope=len(in_scope),
              out_of_scope=len(jobs) - len(in_scope),
              previously_scored=sum(bool(j["prior_job_id"]) for j in jobs),
              possible_prior_roles=sum(j["possible_prior_role"] for j in jobs),
              new_in_scope=len(new), new_in_scope_with_url=sum(bool(j["url"]) for j in new))
report = dict(scan_id=SCAN, date="2026-11-21", generated_at=ts, agent="scout", countries=["US"],
              geography="NYC metro and US remote", profile_sources=["resume/master.md", "goals/career-goals.yml"],
              scoring_weights=dict(role_match=30, skills=30, seniority=15, domain=15, location_clearance=10),
              notes=["Public list/feed fields only; no individual posting or full description reviewed.",
                     "Role focus: IT support, endpoint/EUC, systems/infrastructure and IT leadership. Cloud/DevOps is a transition track.",
                     "Skills reflect title signals, not verified job requirements. Posted pay did not affect ranking.",
                     "Repeat matches stay in the complete results. Role-only historical matches may be reposts, not confirmed repeats."],
              counts=counts, sources_used=list(coverage), coverage=coverage, queries=queries,
              source_failures=failures, skipped_queries=dict(skipped), sources_not_run=not_run,
              top_job_ids=[j["job_id"] for j in top],
              new_top_job_ids=[j["job_id"] for j in new_top], jobs=jobs)

def listing(j):
    place = j.get("location") or "Location unconfirmed"
    model = f" ({j['work_model']})" if j.get("work_model") else ""
    return f"- **{j['score']}** — [{j['title']}]({j['url']}) · {j['company']} · {place}{model}"

md = [
    "# Scout IT scan — 2026-11-21", "",
    f"**{len(rows)} raw rows → {len(jobs)} unique listings; all scored.** "
    f"{len(in_scope)} in scope; {len(new)} not matched to earlier records "
    f"({counts['new_in_scope_with_url']} with posting links).", "",
    "Scores use public listing metadata only. Individual job pages and full descriptions were not reviewed.",
    "", "## Top matches seen in this pass", "",
    *([listing(j) for j in top] or ["- No in-scope match with a direct link."]),
    "", "## Top matches not seen in prior scans", "",
    *([listing(j) for j in new_top] or ["- No new in-scope match with a direct link."]),
    "", "## Source coverage", "",
    "| Source | Successful queries | Failed | Skipped | Raw rows |", "|---|---:|---:|---:|---:|",
    *[f"| {s} | {v['ok']} | {v['failed']} | {v['skipped']} | {v['rows']} |" for s, v in coverage.items()],
    "", *([f"- {q['source']} `{q['query']}`: {q['error']}." for q in failures] or ["- No attempted query failed."]),
    *[f"- Skipped {n} queries: {reason}." for reason, n in skipped.items()],
    *[f"- {s}: {why}" for s, why in not_run.items()],
    "", "The JSON contains every score, posting link where available, and per-query results.", "",
]
search = dict(ts=ts, type="search", agent="scout", scan_id=SCAN, sources=list(coverage),
              queries=queries, countries=["US"], counts=counts, source_failures=failures)
events = [search] + [
    dict(ts=ts, type="score_outcome", agent="scout", scan_id=SCAN, job_id=j["job_id"],
         title=j["title"], company=j["company"], source=j["source"], score=j["score"],
         scoring_rationale=j["rationale"], surfaced=j["job_id"] in surfaced) for j in jobs
]
assert len(jobs) == len({j["job_id"] for j in jobs})
assert all(0 <= j["score"] <= 100 and sum(j["score_breakdown"].values()) == j["score"] for j in jobs)
assert sum(v["rows"] for v in coverage.values()) == len(rows)
assert sum(v["ok"] + v["failed"] + v["skipped"] for v in coverage.values()) == len(queries)
assert not any("snippet" in j or "description" in j for j in jobs)
summary = M / "index.md"
text = summary.read_text()
text = re.sub(r"_Last updated: [\d-]+_", "_Last updated: 2026-11-21_", text, count=1)
text = text.replace("## Searches\n", "## Searches\n"
                    f"- **{ts} — {SCAN}, free metadata pass.** {len(rows)} raw → {len(jobs)} unique, all scored. "
                    f"{len(in_scope)} in scope, {len(new)} not matched to prior records; "
                    f"{len(failures)} failures, {sum(skipped.values())} skipped. See scan JSON for coverage.\n", 1)
headline = "; ".join(f"{j['score']} {j['company']} — {j['title']}" for j in top[:3]) or "none"
text = text.replace("## Score outcomes\n", f"## Score outcomes\n- **{SCAN}:** {headline}.\n", 1)
print(json.dumps(dict(counts=counts, coverage=coverage, failures=failures,
                      skipped=skipped, top=[listing(j) for j in top],
                      new_top=[listing(j) for j in new_top]), indent=2, ensure_ascii=False))
if "--publish" in __import__("sys").argv:
    assert not (D / f"{SCAN}.json").exists() and not (D / f"{SCAN}.md").exists()
    assert not any(json.loads(line).get("scan_id") == SCAN for line in log.read_text().splitlines())
    (D / f"{SCAN}.json").write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n")
    (D / f"{SCAN}.md").write_text("\n".join(md))
    with log.open("a") as handle:
        handle.write("".join(json.dumps(e, ensure_ascii=False) + "\n" for e in events))
    summary.write_text(text)
