#!/usr/bin/env python3
"""Uniform rescore of every job in scan-2026-11-19 so both passes use one rubric.
Adds the Built In seniority tag (Junior / Entry level / Mid / Senior) to the seniority component.
Inputs are stored listing metadata only - no job description is read.
"""
import json, os, re
from collections import Counter

D = os.path.dirname(os.path.abspath(__file__))
doc = json.load(open(os.path.join(D, "scan-2026-11-19.json")))

PRIMARY = [
    r"it support", r"it help desk", r"help desk", r"service desk", r"desktop support",
    r"deskside", r"technical support (?:lead|manager|specialist|analyst|engineer)",
    r"support engineer", r"systems? administrator", r"systems? engineer",
    r"it operations", r"endpoint (?:engineer|management|analyst)",
    r"end user computing", r"\beuc\b", r"digital workplace", r"client platform",
    r"microsoft 365", r"\bm365\b", r"office 365", r"azure admin",
    r"it manager", r"head of it", r"it director", r"manager, it support",
    r"it support manager", r"network (?:& )?(?:computer )?systems? administrator",
    r"computer systems administrator", r"technical support lead", r"service desk lead",
    r"infrastructure (?:engineer|systems engineer|systems administrator)",
    r"desktop analyst", r"workplace technology", r"desktop technician",
]
SECONDARY = [r"devops engineer", r"cloud engineer", r"cloud infrastructure", r"\bsre\b", r"site reliability"]

SKILL_KEYS = [
    (r"intune", 7), (r"powershell", 7), (r"microsoft 365|\bo365\b|office 365|\bm365\b", 6),
    (r"endpoint", 6), (r"active directory|\bad\b|entra", 5), (r"windows", 5),
    (r"sccm|mecm|bigfix|configuration manager", 5), (r"azure", 4),
    (r"macos|jamf|apple", 3), (r"citrix|vdi|virtual desktop", 3),
    (r"automation", 3), (r"servicenow|jira|ticketing", 3), (r"desktop|deskside", 3),
    (r"aws", 3), (r"docker|kubernetes|terraform|ci/cd|ansible", 3),
    (r"help desk|service desk|technical support", 3), (r"onboard|provision", 2),
    (r"network", 2), (r"microsoft|windows server", 2),
]
DOMAIN_GOOD = re.compile(r"(biotech|pharma|health|medical|hospital|healthcare|finance|"
                         r"financial|bank|hedge fund|capital|securities|fintech|retail|"
                         r"insurance)", re.I)
DOMAIN_MID = re.compile(r"(legal|law firm|real estate|media|education|university|"
                        r"publishing|consulting|technology|software|nonprofit|government)", re.I)
LOC_BAD = re.compile(r"(columbus, oh|chicago|denver|pittsburgh|bay area|san francisco|"
                     r"seattle|plano|toronto|ontario|boston|austin|atlanta|dallas|"
                     r"philadelphia|miami|london|singapore|india|brazil|remote - canada|"
                     r"columbus oh|ohio|colorado|texas|california)", re.I)
LOC_METRO = re.compile(r"(long island|great neck|jersey city|newark|stamford|westchester|"
                       r"new rochelle|hicksville|uniondale|melville|brooklyn|queens|bronx)", re.I)
LOC_NYC = re.compile(r"(new york|nyc|manhattan|staten island|new york city|flatiron|"
                     r"midwood|metrotech|centre st|pearl st)", re.I)
LOC_REMOTE = re.compile(r"(remote|united states|\busa\b|us-remote)", re.I)

def seniority(title, hint, blob):
    h = (hint or "").lower()
    if "entry" in h or "junior" in h:
        return 8
    if re.search(r"\b(jr|junior|entry level|intern|coordinator|representative|apprentice)\b", title, re.I):
        return 8
    if re.search(r"\b(staff|principal|chief|head of|director|vp)\b", title, re.I):
        return 6
    if re.search(r"\b(senior|sr\.?|lead)\b", title, re.I):
        return 12
    if re.search(r"\b(mid level|mid-level)\b", h):
        return 14
    return 14

def domain_of(company, blob):
    if DOMAIN_GOOD.search(company + " " + blob):
        return 14
    if DOMAIN_MID.search(company + " " + blob):
        return 10
    return 7

def location_of(loc):
    if not loc:
        return 8
    if LOC_BAD.search(loc):
        return 0
    if LOC_NYC.search(loc):
        return 10
    if LOC_METRO.search(loc):
        return 7
    if LOC_REMOTE.search(loc):
        return 8
    return 6

def score(j):
    t = j["title"]
    sn = (j.get("snippet") or "")[:700]
    comp = j.get("company") or ""
    blob = (t + " " + sn).lower()

    if re.search(r"it support|help desk|service desk|desktop support|desktop technician|"
                 r"deskside|end user computing|workplace technology|it operations|"
                 r"systems? administrator", t, re.I):
        rm = 29
    elif re.search(r"it manager|head of it|it director|manager, it support|it support manager|"
                   r"technical support lead|service desk lead", t, re.I):
        rm = 28
    elif re.search(r"it systems engineer|systems? engineer|endpoint (?:engineer|management)", t, re.I):
        rm = 27
    elif any(re.search(p, t, re.I) for p in PRIMARY):
        rm = 24
    else:
        rm = 21

    sk = 10
    for pat, pts in SKILL_KEYS:
        if re.search(pat, blob, re.I):
            sk += pts
    sk = min(30, sk)

    sen = seniority(t, j.get("seniority_hint"), blob)
    dom = domain_of(comp, sn)
    lc = location_of(j.get("location") or "")
    total = max(0, min(100, rm + sk + sen + dom + lc))
    return {"role_match": rm, "skills": sk, "seniority": sen, "domain": dom,
            "location_clearance": lc}, total

SEN_TAG = re.compile(r"\b(Entry level|Junior|Mid level|Senior level|Director level|Executive level)\b", re.I)
for j in doc["jobs"]:
    if not j.get("seniority_hint") and j.get("source") == "Built In NYC":
        m = SEN_TAG.search(j.get("snippet") or "")
        if m:
            j["seniority_hint"] = m.group(1)

changed = []
for j in doc["jobs"]:
    before = j["scout_score"]
    bd, total = score(j)
    j["score_breakdown"] = bd
    j["scout_score"] = total
    j["role_track"] = "primary" if any(re.search(p, j["title"], re.I) for p in PRIMARY) and \
        not any(re.search(p, j["title"], re.I) for p in SECONDARY) else "secondary"
    if "junior" in (j.get("seniority_hint") or "").lower() or "entry" in (j.get("seniority_hint") or "").lower():
        fl = "card tags this as junior/entry level - below Roosevelt's 10+ yrs"
        if fl not in j.setdefault("flags", []):
            j["flags"].append(fl)
    if total != before:
        changed.append((j["company"], j["title"], before, total))

doc["jobs"].sort(key=lambda x: (-x["scout_score"], x.get("company", "")))
doc["counts"]["primary_track"] = sum(1 for j in doc["jobs"] if j["role_track"] == "primary")
doc["counts"]["secondary_track"] = sum(1 for j in doc["jobs"] if j["role_track"] == "secondary")
doc["notes"].append("Scores recomputed at 23:40 for all %d listings with one rubric; the Built In card seniority tag "
                    "(Junior / Entry level) now reduces the seniority component, which title-text alone missed. "
                    "%d listings moved as a result." % (len(doc["jobs"]), len(changed)))

json.dump(doc, open(os.path.join(D, "scan-2026-11-19.json"), "w"), indent=2)

import importlib.util
spec = importlib.util.spec_from_file_location("write_md", os.path.join(D, ".write_md.py"))
wm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(wm)
wm.write_md(doc, D)

print("rescored", len(doc["jobs"]), "changed", len(changed))
for c in changed[:20]:
    print(" ", c)
print(dict(Counter("80+" if j["scout_score"] >= 80 else "70s" if j["scout_score"] >= 70 else "60s" if j["scout_score"] >= 60 else "<60" for j in doc["jobs"])))
print("top10:")
for j in doc["jobs"][:10]:
    print(" ", j["scout_score"], j["company"], "|", j["title"])
