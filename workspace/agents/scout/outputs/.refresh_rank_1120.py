"""Rank all distinct refresh results, retaining the earlier daily snapshot."""
import json
import re
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlsplit

D = Path(__file__).resolve().parent
M = D.parent / "memory"
SCAN = "scan-2026-11-20"
report = D / f"{SCAN}.json"
summary = D / f"{SCAN}.md"
doc = json.loads(report.read_text())
if "refresh" in doc:
    raise SystemExit("Refresh already recorded")
raw = json.loads((D / ".refresh_raw_1120.json").read_text())
ts = datetime.now(timezone.utc).isoformat(timespec="seconds").replace("+00:00", "Z")

code = (D / ".merge_score_1120.py").read_text()
ns = {"re": re}
exec(code[code.index("PRIMARY ="):code.index("\nscored, excluded =")], ns)
pretty = code[code.index("PRETTY ="):code.index("\nfor c in raw")]
exec(pretty, ns)


def title_key(title):
    title = re.sub(r"\s+[-–—]\s+(?:new york(?: city)?|nyc|remote|hybrid|united states)\s*$", "", title, flags=re.I)
    return " ".join(re.findall(r"[a-z0-9]+", title.lower()))


def keys(job):
    url = urlsplit(job.get("source_url") or "")
    company = (job.get("company") or "").lower().strip(" .,")
    company = re.sub(r"\s+(?:inc|llc|ltd|corp|corporation)\.?$", "", company)
    company = re.sub(r"[^a-z0-9]", "", company)
    title = title_key(job["title"])
    # Prior history tracks this as the same Monarch Money support role.
    if company == "monarchmoney" and title == "it support engineer":
        title = "support engineer"
    yield ("id", job["job_id"])
    if url.hostname and url.path:
        host = re.sub(r"^www\.", "", url.hostname)
        if host in {"boards.greenhouse.io", "job-boards.greenhouse.io"}:
            host = "greenhouse.io"
        if host in {"builtin.com", "builtinnyc.com"}:
            yield ("builtin", url.path.rstrip("/").rsplit("/", 1)[-1])
        yield ("url", host, url.path.rstrip("/"))
    if company and title:
        yield ("role", company, title)


def lookup(index, job):
    return next((index[k] for k in keys(job) if k in index), None)


def index_row(index, job, item):
    for key in keys(job):
        index.setdefault(key, item)


past = {}
for path in sorted(D.glob("scan-2026-*.json")):
    for job in json.loads(path.read_text()).get("jobs", []):
        index_row(past, job, (path.stem, job["job_id"]))
for line in (M / "log.jsonl").read_text().splitlines():
    event = json.loads(line)
    if event.get("type") == "score_outcome" and event.get("job_id"):
        index_row(past, {**event, "source_url": event.get("url")}, (event.get("scan_id"), event["job_id"]))

by_key, distinct = {}, []
all_rows = raw["builtin"] + raw["ats"] + raw["socrata"]
for row in all_rows:
    row["company"] = ns["PRETTY"].get(row.get("board"), row["company"])
    pair = lookup(by_key, row)
    occurrence = {k: row[k] for k in ("job_id", "source", "source_url")}
    if pair is None:
        pair = {**row, "source_occurrences": [occurrence]}
        distinct.append(pair)
    elif occurrence not in pair["source_occurrences"]:
        pair["source_occurrences"].append(occurrence)
        for field in ("company", "location", "salary", "work_model", "seniority_hint", "source_url"):
            if not pair.get(field) and row.get(field):
                pair[field] = row[field]
    index_row(by_key, row, pair)


def rank(row):
    title, loc = row["title"], row.get("location") or ""
    # Public boards sometimes say only “Remote” or “United States”; do not infer eligibility.
    remote = f"{loc} {row.get('work_model', '')}"
    nyc = ns["LOC_NYC"].search(loc) or ns["LOC_METRO"].search(loc)
    us_remote = re.search(r"\b(?:united states|usa|u\.s\.|us)\b", remote, re.I) and "remote" in remote.lower()
    foreign = re.search(r"\b(?:apac|emea|latam|canada|singapore|puerto rico|india|uk|ireland|germany|poland|australia)\b",
                        f"{title} {loc}", re.I)
    elsewhere_in_title = ns["LOC_BAD"].search(title) or re.search(r"\bonsite\b.*\b(?:oh|tx|ca|va|fl|md)\b", title, re.I)
    product_support = re.search(r"\b(?:designated (?:technical )?support engineer|technical support engineer, enterprise platform|support engineer \(amer)\b",
                                title, re.I)
    fit = ns["score"](row)
    excluded = (not fit or elsewhere_in_title or product_support or any(re.search(p, title, re.I) for p in ns["NEG"])
                or (foreign and not nyc) or (ns["LOC_BAD"].search(loc) and not (nyc or us_remote)))
    if fit is None:
        fit = dict(role_match=0, skills=0, seniority=0, domain=0, location_clearance=0,
                   is_primary_track=False)
    fit.pop("total", None)
    primary = fit.pop("is_primary_track")
    if re.search(r"\bplatform infrastructure engineer\b", title, re.I):
        primary = False
        fit["role_match"] = min(fit["role_match"], 21)
    if not (nyc or us_remote):
        fit["location_clearance"] = 3 if not excluded else 0
    if excluded:
        fit["role_match"] = min(fit["role_match"], 5)
    score = sum(fit.values())
    reason = (
        "Outside target role or geography on listing metadata" if excluded else
        "Primary IT support, endpoint, systems or IT operations track" if primary else
        "Secondary cloud/DevOps transition track"
    )
    skills = [name for pattern, name in ns["SKILL_NAMES"] if re.search(pattern, title, re.I)]
    reason += "; title signals: " + (", ".join(skills) if skills else "no specific stack shown")
    if not (nyc or us_remote):
        reason += "; NYC or US-remote eligibility not confirmed"
    if not row.get("source_url"):
        reason += "; no direct posting link from source"
    return dict(scout_score=score, score_breakdown=fit, scout_rationale=reason,
                role_track="out_of_scope" if excluded else ("primary" if primary else "secondary"),
                scoring_basis="Public listing metadata only; no job description reviewed.",
                verification="Observed on source listing feed; individual posting not checked.",
                verified_open=None, discovered_at=ts, discovered_by="scout",
                stage="BACKLOG", submitted_externally=False)


for job in distinct:
    prior = lookup(past, job)
    for occurrence in job["source_occurrences"]:
        prior = prior or lookup(past, {**job, **occurrence})
    job.update(rank(job), prior_scan=prior[0] if prior else None, prior_job_id=prior[1] if prior else None)
distinct.sort(key=lambda j: (j["role_track"] == "out_of_scope", -j["scout_score"], j["company"].casefold(), j["job_id"]))

in_scope = [j for j in distinct if j["role_track"] != "out_of_scope"]
new = [j for j in in_scope if not j["prior_job_id"]]
added = [j for j in new if j.get("source_url")]
linkable = [j for j in in_scope if j.get("source_url")]
top = (added or linkable)[:5]
top_ids = {j["job_id"] for j in top}
failures = [r for r in raw["requests"] if r["status"] == "failed"]
skipped = Counter(r["reason"] for r in raw["requests"] if r["status"] == "skipped")
failure_summary = Counter((r["source"], r["error"]) for r in failures)
coverage = {}
for request in raw["requests"]:
    counts = coverage.setdefault(request["source"], dict(ok=0, failed=0, skipped=0, rows=0))
    counts[request["status"]] += 1
    counts["rows"] += request.get("result_count", 0)
counts = dict(raw_results=len(all_rows), unique_found=len(distinct), scored=len(distinct),
              in_scope=len(in_scope), out_of_scope=len(distinct) - len(in_scope),
              previously_scored=sum(bool(j["prior_job_id"]) for j in distinct),
              new_in_scope=len(new), new_in_scope_with_url=len(added))
doc["refresh"] = dict(timestamp=ts, geography="NYC metro and US remote", countries=["US"],
                      coverage=coverage, queries=raw["requests"], counts=counts, source_failures=failures,
                      skipped_queries=dict(skipped), top_job_ids=[j["job_id"] for j in top], results=distinct)
doc["jobs"].extend(added)
doc["jobs"].sort(key=lambda j: (-j["scout_score"], j["company"].casefold()))
doc["daily_ranked_jobs_count"] = len(doc["jobs"])

def display(job):
    return f"**{job['scout_score']}** — [{job['title']}]({job['source_url']}) · {job['company']} · {job.get('location') or 'Location unconfirmed'}"


md = [
    f"## Metadata refresh — {ts}", "",
    f"**{len(all_rows)} raw rows → {len(distinct)} unique listings, all scored.** "
    f"{len(in_scope)} in scope; {counts['out_of_scope']} outside target; "
    f"{counts['previously_scored']} matched prior scores. "
    f"{len(new)} new in-scope listings; {len(added)} have a direct link.", "",
    "Scores use role, title-level skill signals, seniority, industry and location. "
    "No full descriptions, individual posting checks, CV work or paid sources.", "",
    "### New top matches" if added else "### Top matches seen again",
    "",
    *([f"- {display(j)}" for j in top] or ["- No linkable in-scope matches."]),
    "", "### Source coverage", "",
    "| Source | Successful queries | Failed | Skipped | Raw rows |",
    "|---|---:|---:|---:|---:|",
    *[f"| {s} | {v['ok']} | {v['failed']} | {v['skipped']} | {v['rows']} |" for s, v in coverage.items()],
    "",
    *[f"- {source}: {n} × {error}" for (source, error), n in failure_summary.items()],
    *[f"- Skipped: {n} × {reason}." for reason, n in skipped.items()],
    "- USAJOBS and Adzuna were not queried: no free API key configured. Workday had no configured tenant.",
    "", "Full refresh rankings, exclusions, per-query results and links are in the JSON.",
    "The earlier same-day report follows; its original counts are unchanged.", "",
]
search = dict(ts=ts, type="search", agent="scout", scan_id=SCAN, pass_name="metadata_refresh",
              sources=list(coverage), queries=raw["requests"], countries=["US"], counts=counts,
              source_failures=failures)
outcomes = [dict(ts=ts, type="score_outcome", agent="scout", scan_id=SCAN, job_id=j["job_id"],
                 title=j["title"], company=j["company"], source=j["source"], score=j["scout_score"],
                 scoring_rationale=j["scout_rationale"], surfaced=j["job_id"] in top_ids) for j in distinct]

# Check counts, rank bounds, uniqueness, and that breakdowns add up before publishing.
assert len(distinct) == len({j["job_id"] for j in distinct})
assert counts["scored"] == counts["in_scope"] + counts["out_of_scope"]
assert sum(v["rows"] for v in coverage.values()) == counts["raw_results"]
assert all(0 <= j["scout_score"] <= 100 and sum(j["score_breakdown"].values()) == j["scout_score"] for j in distinct)
assert len(doc["jobs"]) == len({j["job_id"] for j in doc["jobs"]})
print(json.dumps({"counts": counts, "coverage": coverage, "failures": failures, "skipped": skipped,
                  "top": [display(j) for j in top]}, indent=2, ensure_ascii=False))
if "--preview" in sys.argv:
    for job in new:
        print(display(job), job.get("work_model", ""))
    raise SystemExit(0)
report.write_text(json.dumps(doc, indent=2, ensure_ascii=False) + "\n")
heading, _, previous = summary.read_text().partition("\n")
summary.write_text(heading + "\n\n" + "\n".join(md) + "\n" + previous)
with (M / "log.jsonl").open("a") as handle:
    handle.write("".join(json.dumps(e, ensure_ascii=False) + "\n" for e in [search, *outcomes]))
index = M / "index.md"
content = index.read_text()
content = content.replace("## Searches\n", "## Searches\n"
    f"- **{ts} — {SCAN}, free metadata refresh.** {len(all_rows)} raw → {len(distinct)} unique, "
    f"all scored; {len(in_scope)} in scope, {len(new)} new in scope ({len(added)} direct links). "
    f"{len(failures)} failed queries, {sum(skipped.values())} skipped. Coverage and failures in scan JSON.\n", 1)
top_line = "; ".join(f"{j['scout_score']} {j['company']} — {j['title']}" for j in top) or "none"
content = content.replace("## Score outcomes\n", "## Score outcomes\n"
    f"- **{ts} — {SCAN} refresh:** {top_line}. All refresh scores appended to `log.jsonl`.\n", 1)
index.write_text(content)
