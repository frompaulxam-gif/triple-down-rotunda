from pathlib import Path
from urllib.parse import urljoin
import hashlib, json, re, shutil, sys, os
from urllib.parse import urlsplit
from pages import *
import forms, retained

HERE=Path(__file__).resolve().parent
PROJECT=HERE.parents[1]
CONTENT=PROJECT/'src'/'december'
SRC=Path(sys.argv[1])
ROOT=Path(sys.argv[2])
CONFIG=json.loads((PROJECT/'src/site-config.json').read_text())
LINES=(CONTENT/'site-copy.txt').read_text().splitlines()
def L(n): return LINES[n-1].strip()
def source(slug): return frag((SRC/slug/'index.html').read_text())
def save(route, page):
    path=ROOT/route/'index.html';path.parent.mkdir(parents=True,exist_ok=True);path.write_text(str(page))
DOMAIN='https://www.tripledown.group'
def path(slug): return '/'+(slug+'/' if slug else '')
NAV=[('Venues & hospitality','/venues/'),('Brands','/brands/'),('Places','/places/'),('Work','/work/'),('About','/about/')]
aliases={'work/daal-bass':'work/daal-and-bass','how-i-work':'how-we-work','contact/thanks':'contact'}
def fixurl(url):
    if url.startswith('assets/'):url='/'+url
    for old,new in aliases.items():
        if url.split('?',1)[0].split('#',1)[0].rstrip('/') in ('/'+old,DOMAIN+'/'+old):
            return url.replace('/'+old,'/'+new,1)
    return url

def nav(s,route):
    for sel,links in [('.desktop-nav',NAV),('#site-menu nav',NAV)]:
        n=s.select_one(sel)
        if not n:continue
        n.clear()
        for title,url in links:
            a=frag(link('Venues' if sel.startswith('#') and title.startswith('Venues') else title,url)).a
            if url==path(route):a['aria-current']='page'
            n.append(a)
        n.append(frag(link('Book a call',CAL,'nav-contact')))
    footer=s.footer
    if not footer:return
    ps=footer.select('.newsletter > p')
    if len(ps)>=2:ps[0].string=L(700);ps[1].string='For people running venues, brands and places. Four emails a year, nothing else.'
    if footer.select_one('.footer-description'):footer.select_one('.footer-description').string=L(269)
    n=footer.select_one('nav[aria-label="Explore"]')
    if n:
        n.clear()
        for title,url in NAV[:4]+[('Services','/services/'),('How we work','/how-we-work/'),NAV[4],('Contact','/contact/'),('Bar & restaurant marketing in Leicester','/'+BAR+'/'),('Nightlife & events marketing in Leicester','/'+NIGHT+'/')]:n.append(frag(link(title,url)))
    n=footer.select_one('nav[aria-label="Contact details"]')
    if n and not n.select_one('a[href*="linkedin"]'):n.append(frag(link('Nico on LinkedIn','https://uk.linkedin.com/in/nico-singh-7b0508b2')))
    if footer.select_one('.signup'):
        f=footer.select_one('.signup')
        f['action']='/notes/'
        if f.button:f.button.string='Request newsletter'
        small=f.find_next_sibling('small')
        if small:small.string='Local review only. Newsletter subscriptions are paused until the provider is confirmed.'
    for a in s.select('.wordmark[data-home-link]'):a['href']='/'

def normalize(s,original):
    if s.select_one('#site-config'):s.select_one('#site-config').decompose()
    for tag in list(s.select('script[src]')):
        if tag['src'].split('?')[0].split('/')[-1] in ['site.js','analytics.js','services-chapter.js']:tag.decompose()
    for item in s.select('[href], [src], [poster], [data-film], [data-mobile-film]'):
        for key in ['href','src','poster','data-film','data-mobile-film']:
            if key not in item.attrs:continue
            url=item[key]
            if url.startswith(('#','data:','mailto:','tel:','javascript:')):continue
            item[key]=fixurl(urljoin(path(original),url))
            if item.name=='a' and item.get('href','').startswith(DOMAIN+'/'):item['href']=item['href'][len(DOMAIN):]
    for el in s.select('[srcset]'):
        specs=[]
        for v in el['srcset'].split(','):
            parts=v.strip().split()
            if parts:specs.append(' '.join([fixurl(urljoin(path(original),parts[0]))]+parts[1:]))
        el['srcset']=', '.join(specs)
    for sc in s.select('script'):
        if 'src' not in sc.attrs and 'googletagmanager' in sc.get_text():sc.decompose()
def retained_cta(s,route):
    for a in s.main.select('a[href]'):
        txt=a.get_text(' ',strip=True)
        if txt.lower() in ['work with me','work with us','talk to nico','book a call']:
            a.string='Book a call';a['href']=CAL
    if route=='404':return
    title='Tell us about your site or scheme.' if route=='places' else 'Tell us about your venue, brand or space.'
    buttons=s.main.select('a[href="'+CAL+'"]')
    if not buttons:
        s.main.append(frag(close(route,title)))
        return
    primary=buttons[-1]
    group=s.new_tag('div',attrs={'class':'pack-actions'})
    primary.wrap(group)
    group.append(frag(link('Take the 90-second check',quizurl(route),'text-link')))
def meta(s,route):
    tup={'':361,'venues':364,'brands':367,'places':370,'work':373,'about':376,'how-we-work':379,'contact':382,'privacy':763,'cookies':793}
    title=s.title.get_text() if s.title else 'Triple Down Group'
    desc=s.select_one('meta[name="description"]')
    description=desc.get('content','') if desc else ''
    if route in tup:
        i=tup[route];title=L(i).removeprefix('Page title: ');description=L(i+1).removeprefix('Meta description: ')
    if route=='work/merchants-yard':title=L(724);description='How Triple Down launched, programmed and operated Merchants Yard, a courtyard venue in Leicester.'
    if route=='work/daal-and-bass':description='Nico is building Daal & Bass, a South Asian music and culture brand spanning events, clothing and a record label. Its Aisle by Aisle series films DJ sets in South Asian supermarkets.'
    if route=='services/venue-space-development':description="Nico runs Doppler, a venue and radio station on Leicester's High Street. We work on site with clients on event days."
    if route=='work/moonshine':title=L(727);description='Booking journey, content and guest experience for a Leicester speakeasy.'
    if route.startswith('services/'):
        label=next(t for t,slug in SERVICES if route.endswith('/'+slug));title=label+' for Venues | Triple Down'
    if route.startswith('thanks/'):title='Your enquiry | Triple Down Group';description='Your enquiry to Triple Down Group.'
    if route=='90-second-check':title='The 90-second check | Triple Down Group';description='Find where to start with your venue, brand or place in 90 seconds.'
    if route=='notes':description=L(700)
    if route=='services':description='Brand, programming, growth, venue development and community services for venues in Leicester and across the UK.'
    description=description.replace('East Midlands','UK').replace("brands I've built",'brands Nico has built')
    org=json.loads(source('').select_one('script[type="application/ld+json"]').string)['@graph'][0]
    org.update({'description':L(18),'areaServed':'United Kingdom'})
    old=s.select_one('script[type="application/ld+json"]')
    graph=json.loads(old.string)['@graph'] if old and old.string else []
    graph=[g for g in graph if g.get('@type') not in ['FAQPage','BreadcrumbList'] and g.get('@id')!=org['@id']]
    if route in ['venues','brands','contact','thanks/venues','thanks/brands-places','thanks/other','privacy','cookies','90-second-check']:graph=[]
    url=DOMAIN+path(route)
    graph=json.loads(json.dumps(graph).replace('/how-i-work/','/how-we-work/').replace('/work/daal-bass/','/work/daal-and-bass/').replace('East Midlands','UK'))
    for g in graph:
        if g.get('@type') in ['Article','Service','WebPage']:
            g['description']=description
            if g.get('@type')=='Service':g['areaServed']='United Kingdom'
    if not any(i.get('@type') in ['WebPage','Article','FAQPage'] for i in graph):graph.append({'@type':'WebPage','@id':url+'#webpage','url':url,'name':title,'description':description})
    crumbs=[('Home','/')]
    bits=route.split('/') if route else []
    for n,slug in enumerate(bits):
        label={'work':'Work','daal-and-bass':'Daal & Bass','how-we-work':'How we work','venues':'Venues & hospitality'}.get(slug,slug.replace('-',' ').capitalize())
        crumbs.append((label,'/'+'/'.join(bits[:n+1])+'/'))
    if route:graph.append({'@type':'BreadcrumbList','itemListElement':[{'@type':'ListItem','position':i,'name':label,'item':DOMAIN+u} for i,(label,u) in enumerate(crumbs,1)]})
    qs=[]
    for d in s.select('main details'):
        q=d.select_one('summary');a=d.select_one('p')
        if q and a and '?' in q.get_text():qs.append({'@type':'Question','name':q.get_text(' ',strip=True),'acceptedAnswer':{'@type':'Answer','text':' '.join(p.get_text(' ',strip=True) for p in d.select('p'))}})
    if qs:graph.append({'@type':'FAQPage','mainEntity':qs})
    for n in s.select('script[type="application/ld+json"],link[rel="canonical"],meta[name="description"],meta[name="robots"],meta[property^="og:"],meta[name^="twitter:"]'):n.decompose()
    if s.title:s.title.string=title
    else:s.head.append(frag('<title>'+E(title)+'</title>'))
    siteimg=s.select_one('main .a-hero-img,main .pack-page-head img,main img[src]')
    img=urljoin(url,siteimg['src']) if siteimg and 'src' in siteimg.attrs else DOMAIN+'/media/reel-poster.jpg'
    s.head.append(frag(f'<link rel="canonical" href="{url}"><meta name="robots" content="noindex,nofollow"><meta name="description" content="{E(description)}"><meta property="og:title" content="{E(title)}"><meta property="og:description" content="{E(description)}"><meta property="og:url" content="{url}"><meta property="og:image" content="{E(img)}"><meta property="og:type" content="website"><meta name="twitter:card" content="summary_large_image">'))
    sc=s.new_tag('script',type='application/ld+json');sc.string=json.dumps({'@context':'https://schema.org','@graph':[org]+graph},ensure_ascii=False).replace('</','<\\/');s.head.append(sc)

def portable(target,route):
    if not target.startswith('/') or target.startswith('//'):
        return target
    parts=urlsplit(target)
    prefix='../' * (len(route.split('/')) if route else 0)
    # Assets are shared between the original site and this v2 edition.
    relative=prefix + ('../' if parts.path.startswith('/assets/') else '') + parts.path.lstrip('/')
    return (relative or './') + ('?' + parts.query if parts.query else '') + ('#' + parts.fragment if parts.fragment else '')

def portable_page(page,route):
    for el in page.find_all(True):
        for attr in ('href','src','poster','action','data-home-path','data-film','data-mobile-film'):
            if el.has_attr(attr):el[attr]=portable(el[attr],route)
        if el.has_attr('srcset'):
            entries=(entry.strip().split() for entry in el['srcset'].split(','))
            el['srcset']=', '.join(' '.join([portable(parts[0],route),*parts[1:]]) for parts in entries if parts)
        if el.has_attr('style'):
            el['style']=re.sub(r'url\((["\']?)(/[^)\'"]+)\1\)',lambda m:'url('+portable(m[2],route)+')',el['style'])
    for form in page.select('form.signup, form[data-review-newsletter]'):
        form['method']='post'

def redirect(route,target):
    dest=E(target);return f'<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url={dest}"><title>Page moved</title><script>location.replace({json.dumps(target)} + location.search + location.hash)</script></head><body><a href="{dest}">Continue to the page</a></body></html>'
def build():
    ROOT.mkdir(parents=True,exist_ok=True)
    css_version=hashlib.sha256((CONTENT/'final-pack.css').read_bytes()).hexdigest()[:12]
    for name in ['final-pack.css','local-nav.js','site-runtime.js','launch-config.js']:
        shutil.copyfile(CONTENT/name, ROOT/name)
    orig={str(f.parent.relative_to(SRC)).replace('.',''):f for f in SRC.rglob('index.html')}
    routes=set(orig)|{'venues','brands','work/daal-and-bass','90-second-check','thanks/venues','thanks/brands-places','thanks/other'}
    log=[];valid=[]
    for slug in sorted(routes):
        if slug in aliases:save(slug,redirect(slug,portable(path(aliases[slug]),slug)));continue
        original={'how-we-work':'how-i-work','work/daal-and-bass':'work/daal-bass'}.get(slug,slug if slug in orig else 'about')
        s=source(original)
        r=s.select_one('meta[http-equiv="refresh" i]')
        if r:
            dest=fixurl(urljoin(path(original),r['content'].split('url=')[-1]));save(slug,redirect(slug,portable(dest,slug)));continue
        normalize(s,original)
        if slug=='':
            homepage(s,L)
        elif slug in ['venues','brands',NIGHT,BAR]:
            s.main.clear();s.main.append(frag(audience(slug,L,source)))
        elif slug not in ['contact','privacy','cookies','90-second-check'] and not slug.startswith('thanks/'):
            retained.apply(slug,s,L,log);retained_cta(s,slug)
        nav(s,slug)
        for a in s.select('a[href]'):a['href']=fixurl(a['href'])
        s.body['data-page']=slug;s.body['data-home-path']='/'
        css_href=f"/final-pack.css?v={css_version}" if not slug else "/final-pack.css"
        s.head.append(frag(f'<link rel="stylesheet" href="{css_href}"><script src="/local-nav.js" defer></script>'))
        save(slug,s);valid.append(slug)
    forms.install(ROOT,LINES)
    for slug in valid:
        f=ROOT/slug/'index.html';s=frag(f.read_text())
        if slug in ['contact','privacy','cookies'] or slug.startswith('thanks/'):
            host=s.select_one('.pack-body') or s.main
            host.append(frag(actions(slug)))
        meta(s,slug); portable_page(s,slug);f.write_text(str(s))
    (ROOT/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join('<url><loc>'+DOMAIN+('/90-second-check' if slug=='90-second-check' else path(slug))+'</loc></url>' for slug in valid if slug!='404' and not slug.startswith('thanks/'))+'</urlset>')
    (ROOT/'robots.txt').write_text('User-agent: *\nDisallow: /\n')
    error=frag((ROOT/'404/index.html').read_text())
    base=CONFIG['previewOrigin']+CONFIG['previewBase']+'404/'
    for el in error.select('[href],[src],[action],[data-home-path]'):
        for attr in ['href','src','action','data-home-path']:
            if el.has_attr(attr) and not el[attr].startswith('#'):
                el[attr]=urljoin(base,el[attr])
    (ROOT.parent/'404.html').write_text(str(error))
    print('Built',len(valid),'pages;',len(routes)-len(valid),'aliases;',len(log),'retained copy edits.')
if __name__=='__main__':build()
