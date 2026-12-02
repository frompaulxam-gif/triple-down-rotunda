#!/usr/bin/env python3
"""Verify the rendered December preview/launch tree without sending any requests."""
import argparse
import hashlib
import json
import re
import subprocess
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

PROJECT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((PROJECT / 'src/site-config.json').read_text())
DIST = PROJECT / 'dist'
ORIGIN = CONFIG['productionDomain'].rstrip('/') + '/'
PREVIEW = urljoin(CONFIG['previewOrigin'], CONFIG['previewBase'])
DOORS = {
    'Bar or restaurant': ('Venues','Venue'), 'Club or music venue': ('Venues','Venue'),
    'Hotel or hospitality group (2+ sites)': ('Venues','Hospitality and sites'),
    'Promoter or event series': ('Venues','Events and promoters'), 'Consumer brand': ('Brands','Brands'),
    'Agency working for a brand': ('Brands','Brands'), 'Developer, landlord or shopping centre': ('Places','Places'),
    'Council, BID or university': ('Places','Places'), 'Cultural organisation or festival': ('Places','Places'),
    'Something else': ('Other','Other')
}
CORE = {'','venues','brands','places','work','about','how-we-work','contact','90-second-check','privacy','cookies',
        'projects/moonshine-website','nightlife-events-marketing-leicester','hospitality-marketing-leicester',
        'work/merchants-yard','work/moonshine','work/daal-and-bass','work/doppler','404',
        'thanks/venues','thanks/brands-places','thanks/other'}
SERVICES = {'brand-positioning':'Brand & Positioning','programming-experience':'Programming & Experience',
            'growth-revenue-strategy':'Growth & Revenue Strategy','venue-space-development':'Venue & Space Development',
            'community-expansion':'Community & Expansion'}
CORE.update('services/'+slug for slug in SERVICES)
CORE.update('work/'+slug for slug in ('beastwang','audrey','forbidden-forest','at-one','sophy','wang-records'))
ALIASES = {'how-i-work':'how-we-work','work/daal-bass':'work/daal-and-bass','contact/thanks':'contact'}

class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.title=''; self.in_title=False; self.tags=[]; self.ids=[]; self.refs=[]; self.text=[]; self.scripts=[]; self.meta={}; self.options={}
        self.script=False; self.option=None; self.feed(html)

    def handle_starttag(self, tag, attrs):
        a=dict(attrs); self.tags.append((tag,a))
        if 'id' in a: self.ids.append(a['id'])
        if tag=='title': self.in_title=True
        if tag=='script': self.script=True; self.scripts.append([a,''])
        if tag=='option' and 'data-door' in a: self.option=(a,[])
        if tag=='meta': self.meta[a.get('name',a.get('property',''))]=a.get('content','')
        for key in ('href','src','poster','action'):
            if a.get(key): self.refs.append(a[key])
        if tag=='img': assert 'alt' in a, ('missing image alt',a.get('src'))

    def handle_data(self,data):
        if self.in_title:self.title+=data
        if self.script: self.scripts[-1][1]+=data
        else: self.text.append(data)
        if self.option: self.option[1].append(data)

    def handle_endtag(self,tag):
        if tag=='title':self.in_title=False
        if tag=='script': self.script=False
        if tag=='option' and self.option:
            a,parts=self.option; self.options[''.join(parts).strip()]=(a['data-door'],a['data-deck']); self.option=None

    def redirect(self):
        for tag,attrs in self.tags:
            if tag=='meta' and attrs.get('http-equiv','').lower()=='refresh':
                value=re.match(r'\s*0\s*;\s*url\s*=\s*(.+)',attrs.get('content',''),flags=re.I)
                assert value,('invalid redirect',attrs)
                return value[1]

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--launch-root', type=Path, help='Check a completed launch export instead of dist/v2')
    parser.add_argument('--v1-baseline', type=Path)
    args=parser.parse_args()
    launch=bool(args.launch_root)
    root=args.launch_root.resolve() if launch else DIST/'v2'
    site=ORIGIN if launch else PREVIEW
    mount=urlsplit(site).path
    shared=urljoin(site,'assets/' if launch else '../assets/')
    pages={}; sitemap=set(); redirects={}; mistakes=[]
    for file in root.rglob('index.html'):
        route=file.parent.relative_to(root).as_posix()
        pages['' if route=='.' else route]=Page(file.read_text())
    assert CORE <= pages.keys(),('missing December routes',CORE-pages.keys())
    def asset(url):
        if url.startswith(shared): return (root/'assets' if launch else DIST/'assets') / unquote(urlsplit(url[len(shared):]).path)
        if url.startswith(site): return root/unquote(urlsplit(url[len(site):]).path)
        return None
    def validate_ref(route,ref,base=None):
        url=urljoin(base or urljoin(site,route+'/' if route else ''),ref); target=urlsplit(url)
        if target.scheme not in ('http','https') or target.netloc!=urlsplit(site).netloc:return
        file=asset(url)
        if file is None or not file.exists():
            if target.path.rstrip('/').endswith(('/__review/contact','/__review/quiz','/api/enquiry','/api/90-second-check')):return
            mistakes.append((route,ref));return
        if target.fragment and file.is_dir() and (file/'index.html').is_file():
            key=file.relative_to(root).as_posix();page=pages.get('' if key=='.' else key)
            if page and unquote(target.fragment) not in page.ids:
                if target.fragment!='cookie-settings': mistakes.append((route,ref,'missing fragment'))
    for route,page in pages.items():
        url=urljoin(site,route+'/' if route else '')
        redirect=page.redirect()
        if redirect:
            validate_ref(route,redirect)
            target=urlsplit(urljoin(url,redirect))
            assert target.path.startswith(mount),(route,'redirect outside edition')
            redirects[route]=target.path[len(mount):].strip('/')
            assert 'noindex' in page.meta.get('robots',''),(route,'indexable alias')
            continue
        protected=route=='404' or route.startswith('thanks/')
        assert ('noindex' in page.meta.get('robots','')) == (protected or not launch),(route,'robots')
        canonical=[a['href'] for tag,a in page.tags if tag=='link' and a.get('rel')=='canonical']
        assert len(canonical)==1 and canonical[0].rstrip('/')==urljoin(ORIGIN,route).rstrip('/'),(route,'canonical',canonical)
        if not protected:sitemap.add(canonical[0])
        count=sum(tag=='h1' for tag,a in page.tags)
        # Three door-specific confirmations have distinct initially gated and direct-entry headings.
        assert count in ({1,2} if route.startswith('thanks/') else {1}),(route,'h1 count',count)
        assert len(page.ids)==len(set(page.ids)),(route,'duplicate ID')
        assert page.meta.get('description'),(route,'missing SEO description')
        if route.startswith('services/') and route[9:] in SERVICES:
            assert page.title==SERVICES[route[9:]]+' for Venues | Triple Down',(route,'December service SEO title',page.title)
        text=' '.join(page.text)
        assert not any(label in text for label in ('Project help text:','Timing help text:','Privacy text:','Submit button:','Agency description:','Direct email label:')),(route,'build notes on page')
        assert not re.search(r'systems@tripledown\.group|\[APPROVED|\[Name\]|\[CURRENT YEAR\]|Biography structure for completion|Jan \[surname\]|doubled revenue',text,re.I),(route,'retired/draft copy')
        if route in ('','work','work/merchants-yard','work/moonshine','hospitality-marketing-leicester'):
            searchable=text+' '+' '.join(page.meta.values())+' '+' '.join(data for a,data in page.scripts if a.get('type')=='application/ld+json')
            assert not re.search(r'10,000\+ guests|150[–-]200k|Jan Bank',searchable,re.I),(route,'publication hold')
        for ref in page.refs:validate_ref(route,ref)
    assert all(redirects.get(k)==v for k,v in ALIASES.items()),('missing or stale aliases',redirects)
    for route,target in redirects.items():
        assert target in pages and target not in redirects,(route,'invalid alias destination',target)
    for file in root.rglob('*.css'):
        rel=file.relative_to(root).as_posix()
        for ref in re.findall(r'url\(\s*["\']?([^)"\']+)',file.read_text()):
            validate_ref(rel,ref.strip(),urljoin(site,rel))
    assert not mistakes,('missing internal references',mistakes)
    sitemap_file=root/'sitemap.xml'
    try:
        locs=[e.text for e in ElementTree.parse(sitemap_file).iterfind('.//{*}loc')]
    except ImportError:
        # Some system Python builds lack a working Expat. Validate XML before extracting its URLs.
        subprocess.run(['xmllint','--noout',str(sitemap_file)], check=True)
        locs=re.findall(r'<loc>([^<]+)</loc>',sitemap_file.read_text())
    assert len(locs)==len(set(locs)) and {u.rstrip('/') for u in locs}=={u.rstrip('/') for u in sitemap},('sitemap/canonical mismatch',set(locs)^sitemap)
    contact=pages['contact']
    assert contact.options==DOORS,('incorrect door/deck options',contact.options)
    forms=[a for t,a in contact.tags if t=='form']
    assert forms and all(a.get('method','get').lower()=='post' for a in forms), 'contact form must not expose answers in a GET'
    fields={a.get('name'):a for tag,a in contact.tags if tag in ('input','textarea','select')}
    required={'name','email','business_name','business_type','message','where_at','planning'}
    assert all(k in fields and 'required' in fields[k] for k in required),('required form fields',set(fields))
    assert {'phone','website','door','deck','help_needed','who_reach','start','budget','heard','hp'}<=fields.keys()
    assert all('required' not in fields[k] for k in ('phone','website','start','budget','heard','who_reach'))
    assert fields['website'].get('type','text')=='text'
    for file in root.rglob('*'):
        if not launch and file.suffix in ('.js','.html','.json'):
            assert not re.search(r'https?://hook\.[^/"\s]+\.make\.com/',file.read_text(),re.I),(file.name,'private endpoint in preview')
    error_file=(root if launch else DIST)/'404.html';error=Page(error_file.read_text())
    assert 'noindex' in error.meta.get('robots',''),'404 must remain noindex'
    for ref in error.refs:
        if ref.startswith('tel:'):assert re.fullmatch(r'tel:\+[1-9][0-9]{1,14}',ref)
        elif not ref.startswith(('#','mailto:','data:')): assert ref.startswith(('https://','/')),(ref,'404 reference must resolve from arbitrary depth')
    if launch:
        robots=(root/'robots.txt').read_text()
        assert re.search(r'^User-agent:\s*\*\s*$',robots,re.I|re.M) and re.search(r'^Allow:\s*/\s*$',robots,re.I|re.M)
        assert not re.search(r'^Disallow:\s*/\s*$',robots,re.I|re.M)
        assert 'Sitemap: '+ORIGIN+'sitemap.xml' in robots
        rules=(root/'_redirects').read_text().splitlines()
        for key,dest in redirects.items(): assert '/'+key+'/ /'+(dest+'/' if dest else '')+' 301!' in rules,(key,'301 rule')
    summary={'website_routes':len(pages)-len(redirects),'aliases':len(redirects),'sitemap_entries':len(locs),'static_references_checked':True,
             'edition':'launch' if launch else 'preview','browser_rendered_qc':'not established by this test'}
    if args.v1_baseline:
        original=json.loads(args.v1_baseline.read_text())['files']
        assert all(hashlib.sha256((DIST/p).read_bytes()).hexdigest()==h for p,h in original.items()),'v1 baseline differs'
        summary['preserved_v1_files']=len(original)
    print(json.dumps(summary,indent=2))

if __name__=='__main__': main()
