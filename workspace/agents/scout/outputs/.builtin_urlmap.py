#!/usr/bin/env python3
"""Map Built In job id -> canonical /job/<slug>/<id> URL from category pages (free).
Writes .builtin_urlmap.json. Metadata only, no job description read.
"""
import json, os, re, time, urllib.request

D = os.path.dirname(__file__)
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 Scout/1.0"
PAGES = [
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

urlmap, failures = {}, []
for p in PAGES:
    try:
        body = urllib.request.urlopen(
            urllib.request.Request(p, headers={"User-Agent": UA}), timeout=30
        ).read().decode("utf-8", "replace")
        hits = re.findall(r'href="(/job/[a-z0-9][^"]*?/(\d{6,}))"', body)
        for href, jid in hits:
            urlmap[jid] = "https://www.builtinnyc.com" + href
        print("OK", p.split("/")[-1], len(hits), file=open(0, "a") and None) if False else None
        print("OK", p.split("/")[-1], len(hits))
    except Exception as e:
        failures.append({"source": "Built In", "url": p, "error": str(e)[:160]})
        print("FAIL", p, str(e)[:100])
    time.sleep(0.4)

json.dump({"urlmap": urlmap, "failures": failures}, open(os.path.join(D, ".builtin_urlmap.json"), "w"), indent=1)
print("urls:", len(urlmap), "failures:", len(failures))
