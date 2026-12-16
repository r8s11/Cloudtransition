#!/usr/bin/env python3
"""Scout first-party source fetcher for scan-2026-11-19.
Reads listing metadata/snippets only. No full job descriptions. No writes outside scout outputs.
"""
import json, urllib.request, urllib.error, time, re, html as htmlmod, os, sys

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 Scout/1.0"
OUT = os.path.join(os.path.dirname(__file__), ".raw_candidates.json")

def get(url, timeout=25, headers=None):
    h = {"User-Agent": UA, "Accept": "application/json,text/html,*/*"}
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h)
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return r.read().decode("utf-8", "replace")

def clean(s):
    s = re.sub(r"<script[\s\S]*?</script>", " ", s)
    s = re.sub(r"<style[\s\S]*?</style>", " ", s)
    s = re.sub(r"<[^>]+>", " | ", s)
    s = htmlmod.unescape(s)
    return re.sub(r"\s+", " ", s).strip()

TITLE_RE = re.compile(
    r"(it support|desktop support|deskside|service desk|help desk|helpdesk|"
    r"systems? admin|system admin|systems engineer|system engineer|infrastructure engineer|"
    r"it operations|endpoint engineer|end user computing|euc|digital workplace|"
    r"microsoft 365|m365|office 365|azure admin|it manager|head of it|it director|"
    r"technical support (lead|manager|engineer|specialist|analyst)|support engineer|"
    r"devops engineer|cloud engineer|cloud infrastructure|systems? administrator)",
    re.I,
)
# Negative: customer-facing product support, non-IT support
NEG_RE = re.compile(r"(customer service|call center|product support|technical account|"
                    r"telecom|motorcycle|sales engineer|recruit|intern\b|internship|"
                    r"career forum|graduate opport)", re.I)

def nyc_or_remote(loc):
    l = (loc or "").lower()
    if not l:
        return True  # unknown location -> keep, flag later
    return any(x in l for x in [
        "new york", "nyc", "manhattan", "brooklyn", "queens", "bronx", "staten island",
        "jersey city", "remote", "united states", "usa", "us-", "ny,", " new york, ny",
    ]) and not any(x in l for x in ["singapore", "japan", "hong kong", "india", "london", "brazil", "canada", "australia", "germany", "france", "poland", " ireland"])

# ---------------------------------------------------------------- Built In
BUILTIN_PAGES = [
    "https://www.builtinnyc.com/jobs/cybersecurity-it/technical-support",
    "https://www.builtinnyc.com/jobs/cybersecurity-it/desktop-support",
    "https://www.builtinnyc.com/jobs/search/it-support",
    "https://www.builtinnyc.com/jobs/search/systems-administrator",
    "https://www.builtinnyc.com/jobs/search/systems-engineer",
    "https://www.builtinnyc.com/jobs/search/it-manager",
    "https://www.builtinnyc.com/jobs/search/help-desk",
    "https://www.builtinnyc.com/jobs/search/service-desk",
    "https://www.builtinnyc.com/jobs/search/endpoint-engineer",
    "https://www.builtinnyc.com/jobs/dev-engineering/devops",
    "https://www.builtinnyc.com/jobs/cybersecurity-it/information-security",
    "https://www.builtinnyc.com/jobs/search/infrastructure-engineer",
]

def parse_builtin(html, page_url):
    out = []
    for m in re.finditer(r'id="job-card-(\d+)"', html):
        jid = m.group(1)
        seg = html[m.start(): m.start() + 9000]
        nxt = re.search(r'id="job-card-\d+"', seg[10:])
        if nxt:
            seg = seg[: nxt.start() + 10]
        cm = re.search(r'data-id="company-title"[\s\S]{0,500}?<span>([^<]+)</span>', seg)
        company = clean(cm.group(1)) if cm else ""
        tm = re.search(r'data-id="job-card-title"[^>]*>([\s\S]*?)</a>', seg)
        title = clean(tm.group(1)) if tm else ""
        txt = clean(seg)
        posted = ""
        pm = re.search(r'\b(\d+\s+(?:days?|hours?|weeks?|months?) ago|one month ago|two months ago|three months ago|today|yesterday)\b', txt, re.I)
        if pm:
            posted = pm.group(1)
        wm = re.search(r'\b(Remote|Hybrid|On-site|Onsite)\b', txt)
        work_model = wm.group(1) if wm else ""
        lm = re.search(r'\b([A-Z][A-Za-z .]+,\s*[A-Z]{2})\b', txt)
        location = lm.group(1) if lm else ""
        sm = re.search(r'\b(\d{2,3}K\s*-\s*\d{2,3}K\s+(?:Annually|Per Hour)|Up to \$[\d,K]+|\$[\d,]+K\s*-\s*\$[\d,]+K)', txt, re.I)
        salary = sm.group(1) if sm else ""
        sen_m = re.search(r'\b(Entry level|Mid level|Senior level|Director level|Executive level)\b', txt)
        seniority = sen_m.group(1) if sen_m else ""
        if not title:
            continue
        out.append({
            "job_id": "builtin-" + jid,
            "external_id": jid,
            "title": title,
            "company": company,
            "location": location,
            "work_model": work_model,
            "salary": salary,
            "posted": posted,
            "seniority_hint": seniority,
            "source": "Built In NYC",
            "source_url": "https://www.builtinnyc.com/job/" + jid,
            "snippet": txt[:700],
            "discovered_page": page_url,
        })
    return out

# ---------------------------------------------------------------- ATS APIs
GH_TOKENS = ["point72","stripe","teads1","ridgeline","spsnorthamerica",
    "financialtechnologypartners","align46","offshorexpinc","alpaca","keelinfrastructure",
    "olipop","octus","datadog","cloudflare","figma","notion","airtable","asana",
    "reddit","pinterest","doordash","instacart","brex","ramp","affirm","block",
    "benchling","databricks","mongodb","elastic","confluent","hashicorp","digitalocean",
    "springhealth","headspace","webull","ro",("robinhood"),"carta","gate",("cohere"),
    "vercel","plaid","betterment","wealthfront","duolingo","buzzfeed","vice",
    "seattle",("tiktok"),"payoneer","checkout","melio","fireblocks","everlywell",
    "transcriptic","insilico","recursion","genentech","biogen","moderna","regeneron"]
ASHBY_SLUGS = ["rogo","plaid","tessera-labs","replit","stable-rock","cape","doppel",
    "harvey","baseten","modal","together-ai","linear","elevenlabs","sierra","decagon",
    "cohere","anthropic","openai","scaleai","mercor","axiom","vercel","cognition",
    "poolside","suno","perplexity","ramp","mainstreet","notion","deel","rippling"]
LEVER_SITES = ["netflix","figma","plaid","robinhood","goodrx","honey","lyft",
    "qualtrics","ro","compass","duolingo","reddit","asana","notion"]
SR_IDS = ["visa","morganstanley","citi","goldmansachs","sap","atlassian","americanexpress"]
WK_SLUGS = ["plaid","brex","ramp","benchling","springhealth","datadog","vercel",
    "notion","figma","airtable","cohere","modal"]

def fetch_greenhouse(tok):
    d = json.loads(get("https://boards-api.greenhouse.io/v1/boards/%s/jobs" % tok))
    out = []
    for j in d.get("jobs", []):
        t = j.get("title", "")
        loc = (j.get("location") or {}).get("name", "") or ""
        if TITLE_RE.search(t) and not NEG_RE.search(t) and nyc_or_remote(loc):
            out.append({
                "job_id": "gh-%s-%s" % (tok, j.get("id")),
                "external_id": str(j.get("id")), "title": t.strip(),
                "company": tok.replace("-", " ").title(), "location": loc,
                "work_model": "", "salary": "",
                "posted": j.get("updated_at", "") or "",
                "source": "Greenhouse API", "source_url": j.get("absolute_url", ""),
                "snippet": "", "board": tok,
            })
    return out

def fetch_ashby(slug):
    d = json.loads(get("https://api.ashbyhq.com/posting-api/job-board/%s?includeCompensation=true" % slug))
    out = []
    for j in d.get("jobs", []):
        t = (j.get("title") or "").strip()
        loc = j.get("location") or ""
        if TITLE_RE.search(t) and not NEG_RE.search(t) and nyc_or_remote(loc):
            comp = j.get("compensation") or {}
            sal = ""
            try:
                sal = str(comp.get("compensationTierSummary") or "")[:120]
            except Exception:
                pass
            out.append({
                "job_id": "ashby-%s-%s" % (slug, j.get("id") or j.get("jobUrl")),
                "external_id": str(j.get("id") or ""), "title": t,
                "company": slug.replace("-", " ").title(), "location": loc,
                "work_model": "Remote" if j.get("isRemote") else "",
                "salary": sal, "posted": j.get("publishedAt", "") or "",
                "source": "Ashby API", "source_url": j.get("jobUrl", ""),
                "snippet": "", "board": slug,
            })
    return out

def fetch_lever(site):
    d = json.loads(get("https://api.lever.co/v0/postings/%s?mode=json" % site))
    if not isinstance(d, list):
        return []
    out = []
    for j in d:
        t = j.get("text", "")
        loc = (j.get("categories") or {}).get("location", "") or ""
        if TITLE_RE.search(t) and not NEG_RE.search(t) and nyc_or_remote(loc):
            out.append({
                "job_id": "lever-%s-%s" % (site, j.get("id")),
                "external_id": str(j.get("id") or ""), "title": t.strip(),
                "company": site.title(), "location": loc, "work_model": "",
                "salary": "", "posted": str(j.get("createdAt", "")),
                "source": "Lever API", "source_url": j.get("hostedUrl", ""),
                "snippet": "", "board": site,
            })
    return out

def fetch_smartrecruiters(cid):
    d = json.loads(get("https://api.smartrecruiters.com/v1/companies/%s/postings?limit=100" % cid))
    out = []
    for j in d.get("content", []):
        t = j.get("title", "")
        loc = ((j.get("location") or {}).get("city") or "") + ", " + ((j.get("location") or {}).get("country") or "")
        if TITLE_RE.search(t) and not NEG_RE.search(t) and nyc_or_remote(loc):
            out.append({
                "job_id": "sr-%s-%s" % (cid, j.get("id") or j.get("ref")),
                "external_id": str(j.get("id") or j.get("ref") or ""), "title": t.strip(),
                "company": cid.title(), "location": loc.strip(", "),
                "work_model": "Remote" if (j.get("location") or {}).get("remote") else "",
                "salary": "", "posted": j.get("releasedDate", "") or "",
                "source": "SmartRecruiters API",
                "source_url": j.get("ref") and ("https://jobs.smartrecruiters.com/%s/%s" % (cid, j.get("ref"))) or "",
                "snippet": "", "board": cid,
            })
    return out

def fetch_workable(slug):
    d = json.loads(get("https://apply.workable.com/api/v1/widget/accounts/%s?details=true" % slug))
    out = []
    for j in d.get("jobs", []):
        t = j.get("title", "")
        loc = j.get("location", "") or ""
        if TITLE_RE.search(t) and not NEG_RE.search(t) and nyc_or_remote(loc):
            out.append({
                "job_id": "wk-%s-%s" % (slug, j.get("shortcode") or j.get("id")),
                "external_id": str(j.get("shortcode") or j.get("id") or ""), "title": t.strip(),
                "company": d.get("company", {}).get("name", slug) if isinstance(d.get("company"), dict) else slug,
                "location": loc, "work_model": "Remote" if j.get("telecommuting") else "",
                "salary": "", "posted": j.get("published_on", "") or "",
                "source": "Workable API", "source_url": j.get("application_url") or j.get("url") or "",
                "snippet": "", "board": slug,
            })
    return out

# ---------------------------------------------------------------- Socrata
def fetch_socrata():
    q = ("https://data.cityofnewyork.us/resource/kpav-sd4t.json?"
         "$select=job_id,business_title,civil_service_title,work_location,posting_type"
         "&$where=upper(business_title)%20like%20%27%25DESKTOP%25%27%20OR%20"
         "upper(business_title)%20like%20%27%25IT%20SUPPORT%25%27%20OR%20"
         "upper(business_title)%20like%20%27%25SYSTEMS%20ADMIN%25%27%20OR%20"
         "upper(business_title)%20like%20%27%25SYSTEMS%20ENGINEER%25%27"
         "&$limit=100")
    rows = json.loads(get(q))
    out = []
    for r in rows:
        if r.get("posting_type") != "External":
            continue
        t = r.get("business_title", "")
        out.append({
            "job_id": "nyc-%s" % r.get("job_id"),
            "external_id": str(r.get("job_id")), "title": t.strip(),
            "company": "City of New York", "location": r.get("work_location", ""),
            "work_model": "", "salary": "",
            "posted": "Socrata dataset (weekly refresh)",
            "source": "NYC Open Data (Socrata)", "source_url": "",
            "snippet": "civil service: " + (r.get("civil_service_title") or ""),
            "needs_url": True,
        })
    return out

def main():
    result = {"builtin": [], "ats": [], "socrata": [], "failures": []}
    for p in BUILTIN_PAGES:
        try:
            result["builtin"].extend(parse_builtin(get(p), p))
            print("OK builtin", p.split("/")[-1], file=sys.stderr)
        except Exception as e:
            result["failures"].append({"source": "Built In", "url": p, "error": str(e)[:200]})
            print("FAIL builtin", p, str(e)[:120], file=sys.stderr)
        time.sleep(0.4)

    for fn, toks, label in [
        (fetch_greenhouse, GH_TOKENS, "Greenhouse"),
        (fetch_ashby, ASHBY_SLUGS, "Ashby"),
        (fetch_lever, LEVER_SITES, "Lever"),
        (fetch_smartrecruiters, SR_IDS, "SmartRecruiters"),
        (fetch_workable, WK_SLUGS, "Workable"),
    ]:
        ok = 0
        for tok in toks:
            try:
                found = fn(tok)
                result["ats"].extend(found)
                ok += 1
            except Exception as e:
                result["failures"].append({"source": label, "board": tok, "error": str(e)[:120]})
            time.sleep(0.22 if label != "Lever" else 1.05)
        print("ATS", label, "ok boards", ok, "/", len(toks), file=sys.stderr)

    try:
        result["socrata"] = fetch_socrata()
        print("OK socrata", len(result["socrata"]), file=sys.stderr)
    except Exception as e:
        result["failures"].append({"source": "Socrata", "error": str(e)[:200]})

    with open(OUT, "w") as f:
        json.dump(result, f, indent=1)
    print("WROTE", OUT, "builtin", len(result["builtin"]), "ats", len(result["ats"]),
          "socrata", len(result["socrata"]), "failures", len(result["failures"]), file=sys.stderr)

if __name__ == "__main__":
    main()
