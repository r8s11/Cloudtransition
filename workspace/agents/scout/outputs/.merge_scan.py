#!/usr/bin/env python3
"""Merge + dedup Scout candidates for scan-2026-11-19."""
import json, glob, os, re, urllib.request, urllib.error, html as htmlmod

D = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(D, "../../../.."))

def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()

# ---- prior state ----
prior_ids, prior_ct, prior_urls = set(), set(), set()
for f in glob.glob(os.path.join(ROOT, "workspace/agents/scout/outputs/scan-*.json")):
    d = json.load(open(f))
    for j in d.get("jobs", []):
        if j.get("job_id"):
            prior_ids.add(j["job_id"])
        prior_ct.add(norm(j.get("company")) + " | " + norm(j.get("title")))
        for k in ("url", "source_url"):
            if j.get(k):
                prior_urls.add(j[k].rstrip("/"))
                m = re.search(r"/(\d{6,})(?:\?|$)", j[k])
                if m:
                    prior_urls.add(m.group(1))

APPLIED = {norm(x) for x in [
    "InfoTrack", "Stripe", "BlackRock", "NYC DSS", "HRA/DSS", "BETSOL", "Eon",
    "Stability AI", "Nightingale Veterinary Partners", "CAIS", "Stable Rock",
    "The New York Times", "Zocdoc", "Conveo", "Tessera Labs", "RoundTable",
]}
for c in APPLIED:
    prior_ct = {k for k in prior_ct if not k.startswith(c + " |")}

# ---- raw candidates ----
raw = json.load(open(os.path.join(D, ".raw_candidates.json")))
new = {}

def add(c):
    url = (c.get("source_url") or "").rstrip("/")
    cid = c["job_id"]
    cn = norm(c.get("company"))
    ct = cn + " | " + norm(c.get("title"))
    if cid in prior_ids or ct in prior_ct:
        return False
    # already-applied-to or promoted companies (prefix-tolerant, e.g. Eon / Eon.io)
    if any(cn == a or cn.startswith(a + " ") for a in APPLIED):
        return False
    # known reposts/duplicates confirmed in prior scans
    if "12174236" in url or re.search(r"rain.*it.*manager", ct):
        return False
    if url and (url in prior_urls or re.search(r"/(\d{6,})(?:\?|$)", url) and re.search(r"/(\d{6,})(?:\?|$)", url).group(1) in prior_urls):
        return False
    key = url if url else cid
    if key in new:
        return False
    new[key] = c
    return True

# Built In: drop obvious customer-service/product-support titles
NEG = re.compile(r"(customer service|call center|product support|technical account|telecom|"
                 r"motorcycle|sales engineer|recruit|intern|career forum|graduate|"
                 r"customer support|customer experience|implementation|training)", re.I)
for c in raw["builtin"]:
    if NEG.search(c["title"]):
        continue
    add(c)

for c in raw["ats"]:
    if NEG.search(c["title"]):
        continue
    if not (c.get("source_url") or "").startswith("http"):
        continue
    add(c)

# Socrata: skip; prior city jobs already scored and dataset is weekly-stale; keep only genuinely new ids
for c in raw["socrata"]:
    if c["job_id"] in prior_ids:
        continue
    add(c)

# ---- validated firecrawl per-job URLs ----
valid = json.load(open(os.path.join(D, ".fc_valid_urls.json")))
res = json.load(open(os.path.join(D, ".fc_all_results.json")))
resmap = {r["url"]: r for r in res}
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/124.0 Safari/537.36"
for u in valid:
    r = resmap.get(u, {})
    title = r.get("title", "")
    desc = r.get("desc", r.get("description", ""))
    company = ""
    loc = "New York, NY"
    posted = ""
    salary = ""
    try:
        req = urllib.request.Request(u, headers={"User-Agent": UA})
        page = urllib.request.urlopen(req, timeout=25).read().decode("utf-8", "replace")
        cm = re.search(r'data-id="company-title"[\s\S]{0,500}?<span>([^<]+)</span>', page)
        if cm:
            company = htmlmod.unescape(re.sub(r"<[^>]+>", "", cm.group(1))).strip()
        pm = re.search(r'("datePosted"|"postedDate")\s*:\s*"([^"]+)"', page)
        if pm:
            posted = pm.group(2)
        sm = re.search(r'([\dK]+-[\dK]+ Annually|\$[\d,]+K\s*-\s*\$[\d,]+K)', page)
        if sm:
            salary = sm.group(1)
    except Exception as e:
        pass
    if not title:
        title = u
    # clean title suffix from search engine (site label)
    title = re.split(r"\s+-\s+(Jobs|Gigs|Indeed|LinkedIn|Built In)$", title)[0].strip()
    c = {
        "job_id": "search-" + (re.search(r"/(\d{5,})(?:\?|$)", u) or re.search(r"/jid-(\d+)", u) or re.search(r"(.{6})$", u)).group(1),
        "title": title, "company": company or "Unknown",
        "location": loc, "work_model": "", "salary": salary, "posted": posted,
        "source": "Web search (validated)", "source_url": u,
        "snippet": desc[:400], "needs_review": True,
    }
    add(c)

out = sorted(new.values(), key=lambda x: (x.get("source", ""), x.get("company", ""), x.get("title", "")))
json.dump(out, open(os.path.join(D, ".merged_candidates.json"), "w"), indent=1)
print("prior ids", len(prior_ids), "ct", len(prior_ct))
print("NEW unique candidates:", len(out))
from collections import Counter
print("by source:", dict(Counter(c["source"] for c in out)))
for c in out:
    print(" -", c["source"], "|", c["company"], "|", c["title"], "|", c["location"])
