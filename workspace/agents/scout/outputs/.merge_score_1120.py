#!/usr/bin/env python3
"""Merge + dedup + score for scan-2026-11-20.
Rubric: role_match 30 / skills 30 / seniority 15 / domain 15 / location-clearance 10.
Listing metadata only - no job description is read.
"""
import json, os, re, glob, difflib
from collections import Counter

D = os.path.dirname(__file__)
raw = json.load(open(os.path.join(D, ".raw_candidates_1120.json")))

# ATS board tokens are slugs; map the ones that read badly to the employer name shown on the board.
PRETTY = {"teads1": "Teads", "mongodb": "MongoDB", "spsnorthamerica": "SPS North America",
          "point72": "Point72", "octus": "Octus", "olipop": "Olipop", "robinhood": "Robinhood",
          "financialtechnologypartners": "FTP", "align46": "Align46", "offshorexpinc": "XP Inc",
          "keelinfrastructure": "Keel Infrastructure", "ro": "Ro", "gate": "Gate",
          "cohere": "Cohere", "vanta": "Vanta", "legora": "Legora", "tennr": "Tennr",
          "bullish": "Bullish", "confido": "Confido", "sunbit": "Sunbit", "wiz": "Wiz",
          "hudsonrivertrading": "Hudson River Trading", "jumptrading": "Jump Trading",
          "citadel": "Citadel", "optiver": "Optiver", "imc": "IMC", "sofi": "SoFi",
          "doximity": "Doximity", "zocdoc": "Zocdoc", "oscar": "Oscar Health",
          "flatironhealth": "Flatiron Health", "komodohealth": "Komodo Health",
          "scaleai": "Scale AI", "together-ai": "Together AI", "stable-rock": "Stable Rock",
          "tessera-labs": "Tessera Labs", "mainstreet": "MainStreet", "justworks": "Justworks",
          "guild": "Guild", "upstart": "Upstart", "kreis": "Kreis"}
for c in raw["builtin"] + raw["ats"] + raw["socrata"]:
    tok = (c.get("board") or "").lower()
    if tok in PRETTY:
        c["company"] = PRETTY[tok]

# ---------- prior seen index ----------
prior_ids, prior_urls = set(), set()
prior_pairs = []  # (company_lower, title_lower)
for f in sorted(glob.glob(os.path.join(D, "scan-2026-*.json"))):
    doc = json.load(open(f))
    jobs = doc.get("jobs", []) if isinstance(doc, dict) else doc
    for j in jobs:
        prior_ids.add(j.get("job_id"))
        prior_pairs.append(((j.get("company") or "").strip().lower(),
                            re.sub(r"\s+", " ", (j.get("title") or "")).strip().lower()))
        if j.get("source_url"):
            prior_urls.add(j["source_url"].rstrip("/").lower())

def norm(u):
    return (u or "").rstrip("/").lower()

REGION_WORDS = re.compile(r"\b(amer|emea|apac|us|usa|east|west|central|weekends?|"
                          r"shifted work week|remote)\b", re.I)

def base_title(t):
    t = re.sub(r"\([^)]*\)", "", (t or ""))
    t = re.sub(r"\s*[-–]\s*$", "", t)
    t = REGION_WORDS.sub("", t)
    return re.sub(r"[\s,/]+", " ", t).strip().lower()

def norm_title(t):
    t = re.sub(r"\s+", " ", (t or "")).strip().lower()
    t = re.sub(r"\s*[-–(]\s*(new york|nyc|new york city|hybrid|remote|on-?site|brooklyn|"
               r"manhattan|usa|united states)[^)]*\)?\s*$", "", t)
    return t.strip()

def is_prior_dup(company, title):
    cl, tl = company.strip().lower(), norm_title(title)
    for pc, pt in prior_pairs:
        if pc != cl:
            continue
        pt = norm_title(pt)
        if pt == tl or difflib.SequenceMatcher(None, tl, pt).ratio() >= 0.86:
            return True
    return False


rows, dupes = [], []
seen = {}
for c in raw["builtin"] + raw["ats"] + raw["socrata"]:
    jid = c.get("job_id")
    key = jid or norm(c.get("source_url")) or (c.get("company", "") + "|" + c.get("title", "")).lower()
    if key in seen:
        continue  # same posting twice from overlapping category pages
    seen[key] = c
    rows.append(c)

print("raw:", len(raw["builtin"]) + len(raw["ats"]) + len(raw["socrata"]), "in-source unique:", len(rows))

new, dup = [], []
new_pairs = set()
for c in rows:
    ct = (re.sub(r"\s+", " ", (c.get("company") or "")).strip().lower() + " | " +
          base_title(c.get("title") or ""))
    if (c.get("job_id") in prior_ids or norm(c.get("source_url")) in prior_urls
            or is_prior_dup(c.get("company") or "", c.get("title") or "")):
        dup.append(c)
    elif ct in new_pairs:
        dup.append(c)  # same employer + same role already picked up from another board today
    else:
        new_pairs.add(ct)
        new.append(c)
print("already scored previously:", len(dup), " new candidates:", len(new))

# ---------- filters + scoring ----------
PRIMARY = [
    r"\bit support", r"\bit help desk", r"\bhelp desk", r"\bservice desk", r"\bdesktop support",
    r"deskside", r"technical support (?:lead|manager|specialist|analyst|engineer)",
    r"support engineer", r"systems? administrator", r"systems? engineer",
    r"endpoint (?:engineer|management|analyst)",
    r"end user computing", r"\beuc\b", r"digital workplace", r"client platform",
    r"microsoft 365", r"\bm365\b", r"office 365", r"azure admin",
    r"\bit manager", r"\bhead of it", r"\bit director", r"\bmanager, it support",
    r"it support manager", r"network (?:& )?(?:computer )?systems? administrator",
    r"computer systems administrator", r"technical support lead", r"service desk lead",
    r"infrastructure (?:engineer|systems engineer|systems administrator)",
    r"desktop analyst", r"workplace technology", r"desktop technician",
    r"network administrator", r"\bit technician", r"\bit operations\b",
    r"\bpc support", r"\btech support", r"\bendpoint\b", r"\bit business operations",
]
SECONDARY = [r"dev ?ops", r"cloud engineer", r"cloud infrastructure", r"\bsre\b",
             r"site reliability", r"kubernetes infrastructure"]

NEG = [
    r"customer service", r"call center", r"customer support", r"customer experience",
    r"client success", r"technical account", r"presales", r"pre-sales", r"sales ",
    r"account manager", r"partner manager", r"\bgtm\b", r"design systems",
    r"business systems", r"revenue systems", r"finance systems", r"financial systems",
    r"oracle", r"\berp\b", r"workday application", r"\bsap\b", r"salesforce",
    r"red team", r"security engineer", r"product security", r"app(?:lication)? security",
    r"endpoint security", r"security operations",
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
    r"benefit operations", r"benefits operations", r"satcom", r"\bcleared\b",
    r"clearance required",
]
LOC_BAD = re.compile(r"(columbus, oh|chicago|denver|pittsburgh|bay area|san francisco|"
                     r"seattle|plano|toronto|ontario|boston|austin|atlanta|dallas|"
                     r"philadelphia|miami|london|singapore|india|brazil|remote - canada|"
                     r"columbus oh|ohio|colorado|texas|california|maryland|virginia|"
                     r"north carolina|georgia,|washington, d|illinois|aberdeen|"
                     r"columbus, ohio|ohio,|va,)", re.I)
LOC_METRO = re.compile(r"(long island|great neck|jersey city|newark|stamford|westchester|"
                       r"new rochelle|hicksville|uniondale|melville|white plains|"
                       r"hoboken|parsippany|jericho|garden city|valhalla)", re.I)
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

SKILL_NAMES = [
    (r"intune", "Intune"), (r"powershell", "PowerShell"),
    (r"\bm365\b|microsoft 365|office 365|\bo365\b", "M365/O365"),
    (r"endpoint", "endpoint"), (r"active directory|\bad\b|entra", "AD/Entra"),
    (r"sccm|mecm|bigfix|configuration manager", "SCCM/MECM"), (r"windows", "Windows"),
    (r"azure", "Azure"), (r"jamf|macos|apple", "macOS/JAMF"),
    (r"citrix|vdi|virtual desktop", "VDI/Citrix"), (r"aws", "AWS"),
    (r"docker|kubernetes|terraform|ci/cd|ansible", "cloud/IaC"),
    (r"automation", "automation"), (r"ticketing|servicenow|jira", "ticketing"),
    (r"help desk|service desk|desktop support", "help desk"), (r"network", "network"),
]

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

    if re.search(r"it support|help desk|service desk|desktop support|desktop technician|"
                 r"pc support|tech support|"
                 r"deskside|end user computing|workplace technology|it operations|"
                 r"systems? administrator|it technician", t, re.I):
        rm = 29
    elif re.search(r"it manager|head of it|it director|manager, it support|it support manager|"
                   r"technical support lead|service desk lead", t, re.I):
        rm = 28
    elif re.search(r"it systems engineer|systems? engineer|endpoint (?:engineer|management)", t, re.I):
        rm = 27
    elif is_primary:
        rm = 24
    else:
        rm = 21

    sk = 10
    for pat, pts in SKILL_KEYS:
        if re.search(pat, blob, re.I):
            sk += pts
    sk = min(30, sk)

    tag = (c.get("seniority_hint") or "").lower()
    if re.search(r"\b(jr|junior|entry level|intern|coordinator|representative)\b", t, re.I) or tag in ("entry level", "junior"):
        sen = 8
    elif re.search(r"\b(staff|principal|chief|head of|director)\b", t, re.I) or tag == "director level":
        sen = 6
    elif re.search(r"\b(senior|sr\.?|lead)\b", t, re.I) or tag == "senior level":
        sen = 12
    else:
        sen = 14

    if DOMAIN_GOOD.search(comp + " " + sn):
        dom = 14
    elif DOMAIN_MID.search(comp + " " + sn):
        dom = 10
    else:
        dom = 7

    if LOC_BAD.search(loc):
        lc = 0
    elif LOC_NYC.search(loc):
        lc = 10
    elif LOC_METRO.search(loc):
        lc = 7
    elif LOC_REMOTE.search(loc):
        lc = 8
    elif not loc:
        lc = 8
    else:
        lc = 6

    total = max(0, min(100, rm + sk + sen + dom + lc))
    return {"role_match": rm, "skills": sk, "seniority": sen, "domain": dom,
            "location_clearance": lc, "total": total,
            "is_primary_track": bool(is_primary and not is_sec)}

def rationale(c, s):
    t = c["title"]
    blob = (t + " " + (c.get("snippet") or "")).lower()
    sk = [n for p, n in SKILL_NAMES if re.search(p, blob, re.I)][:5]
    parts = ["title maps directly to a primary support/sysadmin/endpoint target track"
             if s["is_primary_track"] else
             "DevOps/cloud title fits the secondary transition track; cloud work is fundamentals-level"]
    parts.append("listing card shows " + "/".join(sk) if sk else "stack detail not in listing snippet")
    if c.get("posted"):
        parts.append("posted " + str(c["posted"]).lower())
    parts.append("pay " + str(c["salary"]) if c.get("salary") else "no pay shown")
    loc = (c.get("location") or "").strip()
    parts.append("location " + (loc if loc else "NYC-metro by category page"))
    if re.search(r"senior|sr\.?|lead|staff|principal", t, re.I):
        parts.append("senior title is a stretch from contractor level")
    return "; ".join(parts) + "."

scored, excluded = [], []
for c in new:
    t = c["title"]
    if any(re.search(p, t, re.I) for p in NEG):
        excluded.append({**{k: c.get(k) for k in ("job_id", "title", "company", "source", "source_url")},
                         "reason": "negative title / out-of-scope"})
        continue
    if LOC_BAD.search(c.get("location") or "") or LOC_BAD.search(t):
        excluded.append({**{k: c.get(k) for k in ("job_id", "title", "company", "source", "source_url")},
                         "reason": "non-NYC location: " + (c.get("location") or t)})
        continue
    s = score(c)
    if s is None:
        excluded.append({**{k: c.get(k) for k in ("job_id", "title", "company", "source", "source_url")},
                         "reason": "not a target role"})
        continue
    j = dict(c)
    j["snippet"] = re.sub(r"\s+", " ", (j.get("snippet") or ""))[:400]
    j["scout_score"] = s["total"]
    j["score_breakdown"] = {k: s[k] for k in
                            ("role_match", "skills", "seniority", "domain", "location_clearance")}
    j["role_track"] = "primary" if s["is_primary_track"] else "secondary"
    j["scout_rationale"] = rationale(c, s)
    j["scoring_basis"] = ("Scout preliminary score from listing metadata/card snippets only "
                          "(Tambora rubric 30/30/15/15/10); full JD not read - Job Reader to evaluate.")
    j["discovered_at"] = "2026-11-20T00:20:00Z"
    j["discovered_by"] = "scout"
    j["stage"] = "BACKLOG"
    j["verified_open"] = bool(j.get("source_url")) if j.get("source") == "Built In NYC" else True
    if j.get("source") == "Built In NYC" and not j.get("source_url"):
        j["verification"] = ("Built In card seen on the 2026-11-20 sweep but the per-job slug was not "
                             "resolved - verify before applying")
    else:
        j["verification"] = "Listed in first-party source fetched 2026-11-20"
    j["submitted_externally"] = False
    scored.append(j)

scored.sort(key=lambda x: (-x["scout_score"], x.get("company", "")))
json.dump(scored, open(os.path.join(D, ".scored_1120.json"), "w"), indent=1)
json.dump(excluded, open(os.path.join(D, ".excluded_1120.json"), "w"), indent=1)

print("SCORED:", len(scored), "EXCLUDED:", len(excluded))
print("buckets:", dict(Counter("80+" if j["scout_score"] >= 80 else "70s" if j["scout_score"] >= 70
                               else "60s" if j["scout_score"] >= 60 else "<60" for j in scored)))
for j in scored[:40]:
    print(j["scout_score"], j["role_track"][:1], "|", j["company"], "|", j["title"], "|",
          j.get("location", ""), "|", j.get("posted", ""), "|", j.get("salary", ""))
