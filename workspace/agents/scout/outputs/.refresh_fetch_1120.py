"""Free metadata refresh for Scout's existing daily scan."""
import json
import re
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError

D = Path(__file__).resolve().parent


def load_prefix(filename, stop):
    path = D / filename
    ns = {"__file__": str(path), "__name__": "_scout_refresh"}
    exec(compile(path.read_text().split(stop, 1)[0], str(path), "exec"), ns)
    return ns


fetch = load_prefix(".fetch_scan_1120.py", "if __name__ ==")
builtin = load_prefix(".reparse_builtin_1120.py", 'raw = json.load')
# Keep queries and board lists from the prior scan; tighten short title prefixes.
fetch["TITLE_RE"] = re.compile(r"\b" + fetch["TITLE_RE"].pattern, re.I)
history = json.loads((D / ".raw_candidates_1120.json").read_text())
dead = {(f.get("source"), f.get("board")) for f in history["failures"]
        if "HTTP Error 404" in f.get("error", "") and f.get("board")}

sources = [
    ("Built In", fetch["BUILTIN_PAGES"], "builtin", 0.65,
     lambda url: builtin["parse"](fetch["get"](url, timeout=15), url)),
    ("Greenhouse", fetch["GH_TOKENS"], "ats", 0.3, fetch["fetch_greenhouse"]),
    ("Ashby", fetch["ASHBY_SLUGS"], "ats", 0.3, fetch["fetch_ashby"]),
    ("Lever", fetch["LEVER_SITES"], "ats", 1.0, fetch["fetch_lever"]),
    ("SmartRecruiters", fetch["SR_IDS"], "ats", 0.3, fetch["fetch_smartrecruiters"]),
    ("Workable", fetch["WK_SLUGS"], "ats", 0.3, fetch["fetch_workable"]),
    ("Socrata", ["kpav-sd4t"], "socrata", 0, lambda _: fetch["fetch_socrata"]()),
]


def run(entry):
    source, terms, group, pace, query = entry
    requests, rows = [], []
    stopped = False
    for term in dict.fromkeys(terms):
        item = {"source": source, "query": term}
        requests.append(item)
        if (source, term) in dead or stopped:
            item.update(status="skipped", reason="Prior HTTP 404" if not stopped else "Host limited access")
            continue
        if source != "Socrata" and group == "ats" and not re.fullmatch(r"[\w-]+", term):
            item.update(status="skipped", reason="Invalid board token")
            continue
        try:
            found = query(term)
            if source == "Built In" and not found:
                raise ValueError("No parseable listing cards")
            for row in found:
                # Persist structured listing metadata, not page excerpts.
                row.pop("snippet", None)
            rows.extend(found)
            item.update(status="ok", result_count=len(found))
        except (OSError, ValueError, TypeError, AttributeError) as exc:
            item.update(status="failed", error=str(exc)[:180])
            if isinstance(exc, HTTPError) and exc.code in (403, 429):
                stopped = True
        time.sleep(pace)
    return group, requests, rows


def clean_workable(slug):
    # The widget endpoint supplies the metadata needed without details=true.
    data = json.loads(fetch["get"](f"https://apply.workable.com/api/v1/widget/accounts/{slug}"))
    out = []
    for job in data.get("jobs", []):
        title = job.get("title", "")
        loc = job.get("location") or ""
        if isinstance(loc, dict):
            loc = ", ".join(str(loc[k]) for k in ("city", "region", "country") if loc.get(k))
        code = job.get("shortcode") or job.get("id")
        if code and fetch["TITLE_RE"].search(title) and not fetch["NEG_RE"].search(title) and fetch["nyc_or_remote"](loc):
            out.append(dict(job_id=f"wk-{slug}-{code}", external_id=str(code), title=title, company=slug,
                            location=loc, work_model="Remote" if job.get("telecommuting") else "",
                            salary="", posted=job.get("published_on", ""), source="Workable API",
                            source_url=job.get("url") or f"https://apply.workable.com/{slug}/j/{code}/",
                            board=slug))
    return out


sources[5] = (*sources[5][:-1], clean_workable)
result = {"builtin": [], "ats": [], "socrata": [], "requests": []}
with ThreadPoolExecutor(max_workers=len(sources)) as pool:
    for group, requests, rows in pool.map(run, sources):
        result[group].extend(rows)
        result["requests"].extend(requests)
        print(requests[0]["source"], len(rows), "rows /", sum(r["status"] == "failed" for r in requests),
              "failures", flush=True)
(D / ".refresh_raw_1120.json").write_text(json.dumps(result, indent=2) + "\n")
