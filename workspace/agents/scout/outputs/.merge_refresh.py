#!/usr/bin/env python3
"""Scout refresh merge (2026-11-19 23:2x pass): dedup fresh first-party candidates
against every scan-*.json job already scored, the 14:15 intermediate set, and applied companies.
"""
import json, glob, os, re
from collections import Counter

D = os.path.dirname(__file__)
ROOT = os.path.abspath(os.path.join(D, "../../../.."))

def norm(s):
    return re.sub(r"[^a-z0-9]+", " ", (s or "").lower()).strip()

prior_ids, prior_ct, prior_urls = set(), set(), set()
for f in glob.glob(os.path.join(D, "scan-*.json")):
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

# 14:15 intermediate set (superset of what got scored/excluded today)
for f in (".merged_candidates_1415.json", ".excluded_candidates_1415.json"):
    for j in json.load(open(os.path.join(D, f))):
        if j.get("job_id"):
            prior_ids.add(j["job_id"])
        prior_ct.add(norm(j.get("company")) + " | " + norm(j.get("title")))
        for k in ("url", "source_url"):
            if j.get(k):
                prior_urls.add(j[k].rstrip("/"))

APPLIED = {norm(x) for x in [
    "InfoTrack", "Stripe", "BlackRock", "NYC DSS", "HRA/DSS", "BETSOL", "Eon",
    "Stability AI", "Nightingale Veterinary Partners", "CAIS", "Stable Rock",
    "The New York Times", "Zocdoc", "Conveo", "Tessera Labs", "RoundTable",
]}

raw = json.load(open(os.path.join(D, ".raw_candidates.json")))
new = {}

def add(c):
    url = (c.get("source_url") or "").rstrip("/")
    cid = c["job_id"]
    cn = norm(c.get("company"))
    ct = cn + " | " + norm(c.get("title"))
    if cid in prior_ids or ct in prior_ct:
        return False
    if any(cn == a or cn.startswith(a + " ") for a in APPLIED):
        return False
    if "12174236" in url or re.search(r"rain.*it.*manager", ct):
        return False
    if url:
        if url in prior_urls:
            return False
        m = re.search(r"/(\d{6,})(?:\?|$)", url)
        if m and m.group(1) in prior_urls:
            return False
    key = url if url else cid
    if key in new:
        return False
    new[key] = c
    return True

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
for c in raw["socrata"]:
    add(c)

out = sorted(new.values(), key=lambda x: (x.get("source", ""), x.get("company", ""), x.get("title", "")))
json.dump(out, open(os.path.join(D, ".merged_refresh.json"), "w"), indent=1)
print("prior ids", len(prior_ids), "| prior company/title keys", len(prior_ct))
print("fresh raw:", len(raw["builtin"]), "builtin /", len(raw["ats"]), "ats /", len(raw["socrata"]), "socrata")
print("NEW unique candidates:", len(out))
print("by source:", dict(Counter(c["source"] for c in out)))
for c in out:
    print(" -", c["source"], "|", c.get("company"), "|", c["title"], "|", c.get("location", ""))
