#!/usr/bin/env python3
"""Relevance filter + transparent listing-metadata scoring for scan-2026-11-19.
Rubric (Tambora): role_match 30 / skills 30 / seniority 15 / domain 15 / location-clearance 10.
No full job descriptions read; scoring uses title, company and listing-card snippets only.
"""
import json, os, re
from collections import Counter

D = os.path.dirname(__file__)
cands = json.load(open(os.path.join(D, ".merged_candidates.json")))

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

NEG = [
    r"customer service", r"call center", r"customer support", r"customer experience",
    r"client success", r"technical account", r"presales", r"pre-sales", r"sales ",
    r"account manager", r"partner manager", r"\bgtm\b", r"design systems",
    r"business systems", r"revenue systems", r"finance systems", r"financial systems",
    r"oracle", r"\berp\b", r"workday application", r"\bsap\b", r"salesforce",
    r"red team", r"security engineer", r"product security", r"app(?:lication)? security",
    r"detection and response", r"cryptography", r"machine learning", r"\bml\b",
    r"agentic", r"\bai\b", r"data engineer", r"\bhpc\b", r"gpu", r"nvidia",
    r"project manager", r"project management", r"\bpax?\b", r"audit", r"\bsox\b",
    r"controls", r"contracts", r"compliance", r"instructional", r"intern",
    r"\bno c\b", r"travel role", r"conus", r"solutions architect",
    r"trading systems", r"systematic trading", r"quant", r"chief ", r"principal ",
    r"staff ", r"senior manager", r"sr\.? manager", r"head of product",
    r"academic", r"professor", r"teacher", r"payroll", r"recruit",
    r"learning systems", r"hubspot", r"operations analyst", r"business analyst",
    r"data analyst", r"service manager", r"account executive", r"consulting manager",
]
LOC_BAD = re.compile(r"(columbus, oh|chicago|denver|pittsburgh|bay area|san francisco|"
                     r"seattle|plano|toronto|ontario|boston|austin|atlanta|dallas|"
                     r"philadelphia|miami|london|singapore|india|brazil|remote - canada|"
                     r"columbus oh|ohio|colorado|texas|california)", re.I)
LOC_METRO = re.compile(r"(long island|great neck|jersey city|newark|stamford|westchester|"
                       r"new rochelle|hicksville|uniondale|melville)", re.I)
LOC_NYC = re.compile(r"(new york|nyc|manhattan|brooklyn|queens|bronx|staten island|"
                     r"new york city|flatiron|midwood|metrotech|centre st|pearl st)", re.I)
LOC_REMOTE = re.compile(r"(remote|united states|\busa\b|us-remote)", re.I)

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

def score(c):
    t = c["title"]
    sn = (c.get("snippet") or "")[:700]
    comp = c.get("company") or ""
    loc = c.get("location") or ""
    blob = (t + " " + sn).lower()
    is_primary = any(re.search(p, t, re.I) for p in PRIMARY)
    is_sec = any(re.search(p, t, re.I) for p in SECONDARY)
    if not (is_primary or is_sec):
        return None

    # role match (max 30)
    if re.search(r"it support|help desk|service desk|desktop support|desktop technician|"
                 r"deskside|end user computing|workplace technology|it operations|"
                 r"systems? administrator", t, re.I):
        rm = 29
    elif re.search(r"it manager|head of it|it director|manager, it support|it support manager|"
                   r"technical support lead|service desk lead", t, re.I):
        rm = 28
    elif re.search(r"it systems engineer|systems? engineer|endpoint (?:engineer|management)", t, re.I):
        rm = 27
    elif is_primary:
        rm = 24
    else:
        rm = 21  # secondary devops/cloud, a career-transition target

    # skills (max 30): 10-point baseline for 10+ yrs enterprise IT, plus keyword evidence
    sk = 10
    for pat, pts in SKILL_KEYS:
        if re.search(pat, blob, re.I):
            sk += pts
    sk = min(30, sk)

    # seniority (max 15)
    if re.search(r"\b(jr|junior|entry level|intern|coordinator|representative)\b", t, re.I):
        sen = 8
    elif re.search(r"\b(staff|principal|chief|head of|director)\b", t, re.I):
        sen = 6
    elif re.search(r"\b(senior|sr\.?|lead)\b", t, re.I):
        sen = 12
    else:
        sen = 14

    # domain (max 15)
    if DOMAIN_GOOD.search(comp + " " + sn):
        dom = 14
    elif DOMAIN_MID.search(comp + " " + sn):
        dom = 10
    else:
        dom = 7

    # location / eligibility (max 10)
    if LOC_BAD.search(loc):
        lc = 0
    elif LOC_NYC.search(loc):
        lc = 10
    elif LOC_METRO.search(loc):
        lc = 7
    elif LOC_REMOTE.search(loc):
        lc = 8
    elif not loc:
        lc = 8  # Built In NYC category page: NYC-metro by definition
    else:
        lc = 6

    total = max(0, min(100, rm + sk + sen + dom + lc))
    return {
        "role_match": rm, "skills": sk, "seniority": sen, "domain": dom,
        "location_clearance": lc, "total": total,
        "is_primary_track": is_primary and not is_sec,
    }

out, excluded = [], []
for c in cands:
    t = c["title"]
    if any(re.search(p, t, re.I) for p in NEG):
        excluded.append((c, "negative title / out-of-scope"))
        continue
    if LOC_BAD.search(c.get("location") or ""):
        excluded.append((c, "non-NYC location"))
        continue
    s = score(c)
    if s is None:
        excluded.append((c, "not a target role"))
        continue
    c2 = dict(c)
    c2["scout_score"] = s["total"]
    c2["score_breakdown"] = {k: s[k] for k in ("role_match","skills","seniority","domain","location_clearance")}
    c2["role_track"] = "primary" if s["is_primary_track"] else "secondary"
    out.append(c2)

out.sort(key=lambda x: (-x["scout_score"], x.get("company","")))
json.dump(out, open(os.path.join(D,".scored_candidates.json"),"w"), indent=1)
json.dump([{ "job_id":c["job_id"],"title":c["title"],"company":c.get("company"),"reason":r }
           for c,r in excluded], open(os.path.join(D,".excluded_candidates.json"),"w"), indent=1)
print("IN SCOPE SCORED:", len(out), " EXCLUDED:", len(excluded))
print("buckets:", dict(Counter("80+" if j["scout_score"]>=80 else "70s" if j["scout_score"]>=70 else "60s" if j["scout_score"]>=60 else "<60" for j in out)))
for j in out[:60]:
    b=j["score_breakdown"]
    print(j["scout_score"], j["role_track"][:1], str(b), "|", j["company"], "|", j["title"], "|", j.get("location",""))
