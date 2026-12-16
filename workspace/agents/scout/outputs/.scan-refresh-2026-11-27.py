import ast
import collections
import concurrent.futures as futures
import datetime as dt
import html
import json
import re
import time
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urlencode, urlsplit, quote
from urllib.request import Request, urlopen

D = Path(__file__).parent
DAY = '2026-11-27'
NOW = dt.datetime.now(dt.timezone.utc)
TS = NOW.isoformat(timespec='seconds').replace('+00:00','Z')
SCAN = f'scan-{DAY}'
roster = {
    n.targets[0].id: ast.literal_eval(n.value)
    for n in ast.parse((D / '.fetch_scan_1120.py').read_text()).body
    if isinstance(n, ast.Assign) and isinstance(n.targets[0], ast.Name)
    and n.targets[0].id in {'BUILTIN_PAGES','GH_TOKENS','ASHBY_SLUGS','LEVER_SITES','SR_IDS','WK_SLUGS'}
}
primary = re.compile(r'\b(?:it (?:support|technician|operations|manager|systems|infrastructure)|(?:manager|director)[ ,–-]+it|head of it|desktop (?:support|engineer|analyst|technician)|deskside|service desk|help ?desk|computer (?:associate|support|service technician)|(?:infrastructure )?systems? admin(?:istrator)?|(?:windows|mac|endpoint|euc|end.user computing|digital workplace|workplace technology|client platform|modern workplace|microsoft 365|m365|office 365|intune|jamf|sccm|mecm)|technical support (?:lead|manager))\b', re.I)
adjacent = re.compile(r'\b(?:technical support|support engineer|support specialist|support analyst|systems? engineer|infrastructure engineer|network (?:administrator|support)|cloud(?: infrastructure)? (?:engineer|administrator)|devops|site reliability|azure admin)\b', re.I)
irrelevant = re.compile(r'\b(?:customer service|sales support|product support|technical account|endpoint security|distributed systems|hyperscale|apac|emea|anz|intern(?:ship)?|principal|distinguished|electronics|building automation)\b', re.I)
cloud = re.compile(r'\b(devops|cloud engineer|cloud infrastructure|site reliability)\b', re.I)
nyc = re.compile(r'\b(new york(?! state)|nyc|manhattan|brooklyn|queens|bronx|staten island|jersey city|hoboken)\b',re.I)
metro = re.compile(r'\b(great neck|white plains|yonkers|new rochelle|stamford|long island|newark|westchester|nassau|secaucus)\b',re.I)
us = re.compile(r'\b(united states|usa|u\.?s\.?)\b',re.I)
foreign = re.compile(r'\b(canada|apac|emea|anz|london|united kingdom|singapore|india|europe|australia|germany|brazil|latam|mexico|toronto|berlin|paris|japan)\b',re.I)
def clean(s):
    return ' '.join(html.unescape(re.sub(r'<[^>]*>', ' ', str(s or ''))).split())

def get(url):
    req = Request(url, headers={'User-Agent': 'Scout/1.0 (public job board metadata scan)', 'Accept':'application/json,text/html,*/*'})
    with urlopen(req, timeout=12) as r:
        return r.read().decode('utf-8','replace')

def job(source, board, jid, title, company, loc, url, **kw):
    return dict(source=source, board=board, external_id=str(jid), job_id=f'{source}-{board}-{jid}' if board else f'{source}-{jid}',
                title=clean(title), company=clean(company), location=clean(loc), url=url or '', **kw)

def builtin(page):
    s = get(page)
    blocks = re.split(r'\bid="job-card-(\d+)"', s)
    out = []
    for jid, block in zip(blocks[1::2], blocks[2::2]):
        header = block.split('id="job-dropdown-button"',1)[0]
        def link(kind):
            return re.search(fr'<a\b([^>]*\bdata-id="{kind}"[^>]*)>(.*?)</a>',header,re.S)
        def field(icon):
            m = re.search(fr'fa-{icon}\b[^>]*></i>(.*?)</span>',header,re.S)
            return clean(m[1]) if m else ''
        tm, cm = link('job-card-title'), link('company-title')
        if not (tm and cm):
            continue
        u = re.search(r'data-alias="(/job/[^"]+)"',tm[1]) or re.search(r'href="(/job/[^"]+)"',tm[1])
        out.append(job('builtin','',jid,tm[2],cm[2],field('location-dot'),
                       'https://www.builtinnyc.com'+html.unescape(u[1]) if u else '',
                       salary=field('sack-dollar'), posted=field('clock'), seniority_hint=field('trophy'),
                       work_model=field('house-building'), discovered_page=page))
    if len(blocks)>1 and not out:
        raise ValueError('job-card markers found but metadata parser captured no cards')
    if len(blocks)==1 and not re.search(r'no (?:matching |current )?(?:jobs|results)|0 (?:jobs|results)', s, re.I):
        raise ValueError('no recognizable job cards or empty-results marker')
    return out

def ats(src, board):
    b = quote(board,safe='')
    endpoint = {
        'gh': f'https://boards-api.greenhouse.io/v1/boards/{b}/jobs',
        'ashby': f'https://api.ashbyhq.com/posting-api/job-board/{b}?includeCompensation=true',
        'lever': f'https://api.lever.co/v0/postings/{b}?mode=json',
        'sr': f'https://api.smartrecruiters.com/v1/companies/{b}/postings?limit=100',
        'wk': f'https://apply.workable.com/api/v1/widget/accounts/{b}',
    }[src]
    data = json.loads(get(endpoint))
    if src=='sr':
        rows = data['content']
        total = data.get('totalFound',len(rows))
        for offset in range(100,min(total,300),100):
            time.sleep(.3)
            rows += json.loads(get(endpoint+f'&offset={offset}'))['content']
    else:
        rows = data if src=='lever' else data['jobs']
    out = []
    for j in rows:
        title = j.get('text' if src=='lever' else 'title','')
        if not (primary.search(title) or adjacent.search(title)):
            continue
        l = j.get('location') or ''
        company, model, salary, posted = board.replace('-',' '), '', '', ''
        jid = j.get('id') or j.get('shortcode')
        if src=='gh':
            l, u, posted = l.get('name','') if isinstance(l,dict) else l, j.get('absolute_url'), ''
        elif src=='ashby':
            if j.get('isListed') is False: continue
            locations = [l,j.get('secondaryLocations') or []]
            l = ' / '.join([str(locations[0])] + [x.get('location','') for x in locations[1] if isinstance(x,dict)]).strip(' /')
            u, posted = j.get('jobUrl'), j.get('publishedAt')
            jid = jid or (urlsplit(u).path.rsplit('/',1)[-1] if u else None)
            salary = (j.get('compensation') or {}).get('compensationTierSummary','')
            model = j.get('workplaceType') or ('Remote' if j.get('isRemote') else '')
        elif src=='lever':
            cat = j.get('categories') or {}
            l = ' / '.join(cat.get('allLocations') or [cat.get('location') or ''])
            u, model = j.get('hostedUrl'), j.get('workplaceType') or ''
            posted = dt.datetime.fromtimestamp(j['createdAt']/1000,dt.timezone.utc).date().isoformat() if j.get('createdAt') else ''
        elif src=='sr':
            loc = l if isinstance(l,dict) else {}
            l = ', '.join(x for x in (loc.get('city'),loc.get('region'),loc.get('country')) if x)
            model = 'Remote' if loc.get('remote') else ''
            company = (j.get('company') or {}).get('name') or board
            posted = j.get('releasedDate')
            ref = j.get('ref') or ''
            u = f'https://jobs.smartrecruiters.com/{board}/{jid}' if jid else ''
        else:
            company = data.get('name') or board
            if isinstance(l,dict):
                l = ', '.join(l[k] for k in ('city','region','country') if l.get(k))
            u, posted = j.get('url') or j.get('application_url'), j.get('published_on')
            model = 'Remote' if j.get('telecommuting') else ''
        if not jid or (l and not (nyc.search(l) or metro.search(l) or re.search(r'\bremote\b',l+' '+model,re.I))):
            continue
        out.append(job(src,board,jid,title,company,l,u,salary=clean(salary),posted=posted or '',work_model=model))
    return out

def city():
    fields = 'job_id,business_title,agency,posting_date,post_until,salary_range_from,salary_range_to,salary_frequency,work_location'
    terms = ('DESKTOP','IT SUPPORT','SYSTEM ADMIN','SYSTEMS ADMIN','SYSTEMS ENGINEER','HELP DESK','SERVICE DESK','COMPUTER ASSOCIATE','ENDPOINT','IT OPERATIONS','INFRASTRUCTURE ENGINEER','DEVOPS','CLOUD ENGINEER','TECHNICAL SUPPORT')
    where = "posting_type='External' and (" + ' or '.join(f"upper(business_title) like '%{q}%'" for q in terms) + ')'
    endpoint = 'https://data.cityofnewyork.us/resource/kpav-sd4t.json'
    data = json.loads(get(endpoint+'?'+urlencode({'$select':fields,'$where':where,'$limit':1000})))
    out = []
    for j in data:
        deadline = j.get('post_until','')
        if re.fullmatch(r'\d\d-[A-Z]{3}-\d{4}',deadline) and dt.datetime.strptime(deadline,'%d-%b-%Y').date().isoformat()<DAY:
            continue
        jid = j['job_id']
        pay = '–'.join(str(j[k]) for k in ('salary_range_from','salary_range_to') if j.get(k))
        out.append(job('nyc','',jid,j['business_title'],j['agency'],j.get('work_location') or 'New York City','',
                       salary=(pay+' '+j.get('salary_frequency','')).strip(),posted=j.get('posting_date',''),
                       closes=deadline,discovered_page=f'{endpoint}?job_id={jid}'))
    return out

def group(src, keys, fn):
    rows, failures = [], []
    for i,k in enumerate(keys):
        if i: time.sleep(1 if src=='lever' else .3)
        try:
            rows += fn(k)
        except Exception as exc:
            failures.append(dict(source=src, endpoint=k,error=str(exc)))
            if isinstance(exc,HTTPError) and exc.code==429:
                failures.extend(dict(source=src,endpoint=v,error='Not attempted after HTTP 429') for v in keys[i+1:])
                break
    return rows,failures

names = {'builtin':'Built In NYC','gh':'Greenhouse API','ashby':'Ashby API','lever':'Lever API',
         'sr':'SmartRecruiters API','wk':'Workable API','nyc':'NYC Open Data (Socrata)'}
coverage = {src:list(dict.fromkeys(roster[key])) for src,key in zip(names,roster)}
coverage['nyc']=['kpav-sd4t']
with futures.ThreadPoolExecutor(max_workers=7) as pool:
    work = [pool.submit(group,src,keys,builtin if src=='builtin' else (lambda k:city()) if src=='nyc' else
                         (lambda k,src=src:ats(src,k))) for src,keys in coverage.items()]
    all_rows, failures, per_source = [], [], {}
    for src,f in zip(coverage,work):
        rows, failed = f.result()
        all_rows += rows
        failures += failed
        per_source[names[src]] = dict(queries=len(coverage[src]), listings=len(rows),
                                       failed=sum(not x['error'].startswith('Not attempted') for x in failed),
                                       skipped=sum(x['error'].startswith('Not attempted') for x in failed))
print('Fetched',len(all_rows),per_source, flush=True)

def norm(s):
    return re.sub(r'[^a-z0-9]','',str(s).lower())

def employer(s):
    n = norm(re.sub(r'\b(?:inc|corp|llc|ltd)\.?$', '', s.strip(),flags=re.I))
    return {'sr':'','twosigmainvestments':'twosigma','morganstanleyservicesgroup':'morganstanley'}.get(n,n)

def title_key(s):
    return norm(re.sub(r'\s*(?:[-–|,]\s*|\()(?:(?:hybrid|remote|onsite|new york(?: city)?(?:,\s*ny)?|nyc|us|united states)(?:\)|$))\s*$', '', s,flags=re.I))

def link_key(u):
    p = urlsplit(u)
    return p.netloc.lower().removeprefix('www.')+p.path.rstrip('/') if p.netloc else ''

def score(j):
    t, loc, co, senior = (j.get(k,'') for k in ('title','location','company','seniority_hint'))
    remote = bool(re.search(r'\bremote\b', ' '.join((loc,j.get('work_model',''),t)),re.I))
    location = 10 if (j['source']=='nyc' or nyc.search(loc)) else 8 if metro.search(loc) or (remote and us.search(loc)) else 4 if remote and not foreign.search(loc+' '+t) else 2 if not loc or loc.lower() in ('united states','usa') else 0
    is_primary, is_adjacent = bool(primary.search(t)),bool(adjacent.search(t))
    if cloud.search(t) and not re.search(r'\b(?:endpoint|m365|intune)\b',t,re.I): is_primary=False
    wrong = bool(irrelevant.search(t))
    direct = re.search(r'\b(intune|windows|powershell|m365|microsoft 365|office 365|autopilot|entra|active directory|endpoint|euc|macos|mac|jamf|sccm|mecm|deskside|desktop support|digital workplace|workplace technology|end.user computing)\b',t,re.I)
    support = re.search(r'\b(it support|help ?desk|service desk|desktop technician|computer associate|it technician)\b',t,re.I)
    role = 0 if wrong or not (is_primary or is_adjacent) else 30 if is_primary else 19 if cloud.search(t) else 17
    skills = 0 if not role else 26 if direct else 22 if support else 16 if is_primary else 11 if cloud.search(t) else 10
    stretch = re.search(r'\b(senior|sr|staff|director|head of|manager|principal)\b',t+' '+senior,re.I)
    junior = re.search(r'\b(junior|entry|tier\s*1|level\s*1)\b',t+' '+senior,re.I)
    level = 0 if not role else 8 if stretch else 10 if junior else 14 if is_primary else 10
    domain_match = re.search(r'\b(bank|banking|capital|health|healthcare|hospital|clinical|biotech|retail|markets|insurance|financial|therapeutics)\b',co,re.I) or employer(co) in {'rossstores','blackrock','stripe','point72','medfarclinicalsolutions','mizuho','nyulangonehealth','nyulangone','cbiz','tdbank','velera'}
    domain = 0 if not role else 15 if domain_match else 8
    fit = 'primary' if is_primary else 'secondary'
    if not role or location==0: fit='out_of_scope'
    why = [
        'Target IT track' if role==30 else 'Cloud/DevOps transition role' if role==19 else 'Adjacent technical role; internal IT duties unconfirmed' if role else 'Title does not match target IT tracks',
        f'Title evidence: {direct[0] if direct else support[0]}' if (direct or support) and role else 'Stack not confirmed by listing metadata',
        'Higher seniority or management scope to confirm' if stretch and role else 'Junior/Tier 1 title or tag' if junior and role else '',
        'Experience in employer sector' if domain_match and role else '',
        'NYC' if location==10 else 'NYC metro or US remote' if location==8 else 'Remote geographic eligibility unconfirmed' if location==4 else 'Location unconfirmed' if location==2 else 'Outside target geography',
        'No verified per-job apply link' if not j['url'] else '',
    ]
    parts = dict(role_match=role,skills=skills,seniority=level,domain=domain,location_clearance=location)
    return dict(score=sum(parts.values()),score_breakdown=parts,role_track=fit,rationale='; '.join(filter(None,why)))

prior_id, prior_pair, prior_link = {}, {}, {}
for p in sorted(D.glob('scan-*.json'),reverse=True):
    for j in json.loads(p.read_text()).get('jobs',[]):
        if j.get('job_id'): prior_id.setdefault(j['job_id'],p.stem)
        k = employer(j.get('company','')),title_key(j.get('title',''))
        if all(k): prior_pair.setdefault(k,p.stem)
        k = link_key(j.get('url') or j.get('source_url') or '')
        if k: prior_link.setdefault(k,p.stem)
log = D.parent/'memory'/'log.jsonl'
for line in log.read_text().splitlines():
    e = json.loads(line)
    if e.get('type')!='score_outcome' or e.get('track')=='gig' or not e.get('job_id'):
        continue
    previous = e.get('scan_id') or ('scan-'+e['ts'][:10])
    prior_id.setdefault(e['job_id'],previous)
    k = employer(e.get('company','')),title_key(e.get('title',''))
    if all(k): prior_pair.setdefault(k,previous)

groups, keys, links, ids = [], {}, {}, {}
for j in sorted(all_rows,key=lambda j:(j['source']=='builtin',not bool(j['url']),j['job_id'])):
    link = link_key(j['url'])
    pair = employer(j['company']),title_key(j['title'])
    locations = [pair + (norm(j['location']),)]
    if nyc.search(j['location']): locations.append(pair+('nyc',))
    if j['source']=='nyc': locations=[pair+(j['external_id'],)]
    i = ids.get(j['job_id'])
    if i is None and link: i = links.get(link)
    if i is None and all(pair):
        i = next((keys[k] for k in locations if k in keys and groups[keys[k]][0]['source']!=j['source']),None)
    if i is None:
        i=len(groups)
        groups.append([])
    groups[i].append(j)
    ids[j['job_id']]=i
    if link: links[link]=i
    if all(pair):
        for k in locations: keys.setdefault(k,i)

jobs = []
for group_rows in groups:
    j = dict(group_rows[0])
    if not j['url']:
        j['url'] = next((x['url'] for x in group_rows if x['url']),'')
    for key in ('salary','posted','seniority_hint','work_model','location'):
        if not j.get(key):
            j[key] = next((x[key] for x in group_rows if x.get(key)),'')
    history = []
    for x in group_rows:
        history += [prior_id.get(x['job_id']),prior_link.get(link_key(x['url'])),
                    prior_pair.get((employer(x['company']),title_key(x['title'])))]
    j.update(score(j),prior_scan=max(filter(None,history),default=None),
             sources=sorted({names[x['source']] for x in group_rows}),source=names[j['source']],
             source_url=j['url'],listing_evidence=j.get('discovered_page') or j['url'])
    j.update(scout_score=j['score'],scout_rationale=j['rationale'],scoring_basis='listing metadata only',
             discovered_at=TS,discovered_by='scout',stage='discovered',submitted_externally=False)
    jobs.append(j)
jobs.sort(key=lambda j:(j['role_track']=='out_of_scope',-j['score'],not bool(j['url']),j['prior_scan'] is not None,j['company'].lower(),j['title']))
top = [j for j in jobs if j['role_track']!='out_of_scope' and j['url']][:10]
counts = dict(raw_results_fetched=len(all_rows),duplicates_merged=len(all_rows)-len(jobs),unique_listings_found=len(jobs),
              scored=len(jobs),new_not_matched_to_history=sum(j['prior_scan'] is None for j in jobs),
              **collections.Counter(j['role_track'] for j in jobs))
for f in failures: f['source']=names[f['source']]
notes = [
    'Free public category pages and posting-list APIs only. No per-job description opened or used; pay and location stay unconfirmed when not posted.',
    'Built In covers the first page of each of 15 search/category URLs. ATS returns role and location-filtered candidates; SmartRecruiters capped at 300 rows per board. Socrata covers keyword-matched, nonexpired external listings; dataset evidence is not an apply link.',
    'Scores favor endpoint, workplace and IT support experience. DevOps is a transition fit. Skills are inferred from titles only, not treated as verified requirements; post age and pay are reported but not scored.',
    'Dedupe: source ID, canonical URL, or same employer/title and geographic bucket across sources. Exact normalized history matching flags repeats without excluding them. Similar titles with different same-source IDs are kept.',
    'Earlier same-day pass remains in the append-only log; this artifact reports the fresh pass only.',
]
skipped = ['Workday: no configured tenant/site roster','USAJOBS and Adzuna: no credentialed searches in recorded roster',
           'LinkedIn, Indeed, Dice and Robert Half: discovery-only or retired in recorded roster','Firecrawl: bypassed credit-based steps']
weights = dict(role_match=30,skills=30,seniority=15,domain=15,location_clearance=10)
result = dict(scan_id=SCAN,generated_at=TS,agent='scout',geography='NYC metro and remote-US',countries=['US'],
              sources_used=list(per_source),source_coverage=per_source,queries={names[k]:v for k,v in coverage.items()},
              sources_not_used=skipped,scoring_weights=weights,source_failures=failures,notes=notes,counts=counts,jobs=jobs)
md = [f'# Scout IT scan — {DAY}', '', f'Fresh pass: **{TS}**. NYC metro and US-remote.', '',
      f"**{len(all_rows)} rows → {len(jobs)} unique listings scored.** {counts.get('primary',0)} primary; "
      f"{counts.get('secondary',0)} secondary; {counts.get('out_of_scope',0)} outside scope. "
      f"{counts['new_not_matched_to_history']} did not match an earlier scan.", '', '## Top matches', '',
      '| Score | Role | Employer | Location | Posted pay | Seen before |',
      '|---:|---|---|---|---|---|']
def cell(s): return str(s or 'Not posted').replace('|',r'\|')
for j in top:
    md.append(f"| {j['score']} | [{cell(j['title'])}]({j['url']}) | {cell(j['company'])} | {cell(j['location'])} | {cell(j['salary'])} | {'Yes' if j['prior_scan'] else 'No match'} |")
md += ['', '## Source coverage', '', '| Source | Rows | Requests planned | Failed | Skipped |','|---|---:|---:|---:|---:|']
for src,c in per_source.items():
    md.append(f"| {src} | {c['listings']} | {c['queries']} | {c['failed']} | {c['skipped']} |")
md += ['', 'Board-level failure details and every scored listing are in the [JSON](scan-2026-11-27.json).','',
       '## Scope and scoring','']+['- '+n for n in notes]+['','Not used: '+'; '.join(skipped)+'.','']
event = dict(ts=TS,type='search_run_summary',agent='scout',scan_id=SCAN,track='it',countries=['US'],
             sources_used=list(per_source),queries=result['queries'],source_coverage=per_source,counts=counts,source_failures=failures)
surfaced = {j['job_id'] for j in top}
events = [event]+[dict(ts=TS,type='score_outcome',agent='scout',scan_id=SCAN,track='it',job_id=j['job_id'],title=j['title'],
                       company=j['company'],source=j['source'],score=j['score'],scoring_rationale=j['rationale'],
                       surfaced=j['job_id'] in surfaced) for j in jobs]
index = D.parent/'memory'/'index.md'
summary = (f"- **{TS} — {SCAN}, fresh free metadata pass.** "
           f"{len(all_rows)} rows → {len(jobs)} unique, all scored; "
           f"{counts.get('primary',0)} primary, {counts.get('secondary',0)} secondary, {counts.get('out_of_scope',0)} outside scope. "
           + 'Failures: '+(', '.join(f'{s} {c["failed"]}' for s,c in per_source.items() if c['failed']) or 'none')+'.')
if top:
    summary += f" Top: {top[0]['score']} {top[0]['company']} — {top[0]['title']}."
ix = index.read_text().replace('## Searches\n',f'## Searches\n{summary} Output `outputs/{SCAN}.json` + `.md`.\n',1)
assert len(jobs)==len({j['job_id'] for j in jobs})
assert all(0<=j['score']<=100 and j['score']==sum(j['score_breakdown'].values()) for j in jobs)
assert '\n- **2026-11-27T12:00Z' in ix
(D/(SCAN+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
(D/(SCAN+'.md')).write_text('\n'.join(md))
with log.open('a') as fh:
    fh.write(''.join(json.dumps(e,ensure_ascii=False)+'\n' for e in events))
index.write_text(ix)
print(counts)
for j in top:
    print(j['score'],j['company'],j['title'],j['url'],j['prior_scan'])
