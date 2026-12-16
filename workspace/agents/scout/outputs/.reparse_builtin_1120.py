#!/usr/bin/env python3
"""Re-parse Built In NYC category pages with icon-anchored field extraction.
The first pass used a loose location regex and captured page chrome (e.g. "HIPAA, NY",
"Manager, IT"). Fields here are anchored to their card icons.
Merges the corrected Built In rows with the ATS/Socrata rows from .raw_candidates_1120.json.
"""
import json, os, re, time, urllib.request, html as htmlmod, sys

D = os.path.dirname(__file__)
UA = ("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36 Scout/1.0")
sys.path.insert(0, D)
import importlib.util
_spec = importlib.util.spec_from_file_location("fs", os.path.join(D, ".fetch_scan_1120.py"))
mod = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(mod)

def text_of(seg, icon, nxt_icons="|".join(["house-building", "location-dot", "sack-dollar",
                                           "trophy", "clock"])):
    m = re.search(r'fa-%s[^"]*"[^>]*></i>' % re.escape(icon) +
                  r'[\s\S]{0,600}?<span class="font-barlow text-gray-04">([^<]+)</span>', seg)
    return htmlmod.unescape(m.group(1)).strip() if m else ""

def parse(html, page_url):
    out = []
    parts = re.split(r'<div id="job-card-(\d+)"', html)
    for i in range(1, len(parts), 2):
        jid, seg = parts[i], parts[i + 1]
        cm = re.search(r'data-id="company-title"[\s\S]{0,600}?<span>([^<]+)</span>', seg)
        tm = re.search(r'data-id="job-card-title"[\s\S]{0,600}?data-alias="([^"]+)"[^>]*>([^<]*)</a>', seg)
        if not tm:
            continue
        source_url = "https://www.builtinnyc.com" + tm.group(1)
        title = htmlmod.unescape(tm.group(2)).strip()
        if not title:
            continue
        out.append({
            "job_id": "builtin-" + jid,
            "external_id": jid,
            "title": title,
            "company": htmlmod.unescape(cm.group(1)).strip() if cm else "",
            "location": text_of(seg, "location-dot").replace(", USA", "").strip(),
            "work_model": text_of(seg, "house-building"),
            "salary": text_of(seg, "sack-dollar"),
            "posted": text_of(seg, "clock") if False else (
                lambda m: htmlmod.unescape(m.group(1)).strip() if m else ""
            )(re.search(r'fa-clock[^"]*"[^>]*></i>\s*([^<]{0,40})</span>', seg)),
            "seniority_hint": text_of(seg, "trophy"),
            "source": "Built In NYC",
            "source_url": source_url,
            "snippet": mod.clean(seg)[:700],
            "discovered_page": page_url,
        })
    return out

raw = json.load(open(os.path.join(D, ".raw_candidates_1120.json")))
builtin, failures = [], []
for p in mod.BUILTIN_PAGES:
    try:
        builtin.extend(parse(mod.get(p), p))
        print("OK", p.split("/")[-1], len(builtin))
    except Exception as e:
        failures.append({"source": "Built In", "url": p, "error": str(e)[:200]})
        print("FAIL", p, str(e)[:100])
    time.sleep(0.6)

raw["builtin"] = builtin
raw["failures"] = [f for f in raw["failures"] if f.get("source") != "Built In"] + failures
json.dump(raw, open(os.path.join(D, ".raw_candidates_1120.json"), "w"), indent=1)
print("builtin", len(builtin), "ats", len(raw["ats"]), "socrata", len(raw["socrata"]),
      "failures", len(raw["failures"]))
for j in builtin[:5]:
    print(" ", j["company"], "|", j["title"], "|", j["location"], "|", j["salary"], "|", j["posted"], "|", j["seniority_hint"])
