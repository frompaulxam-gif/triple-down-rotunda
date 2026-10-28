#!/usr/bin/env python3
"""Check generated route/content/asset contracts without claiming a browser render."""
from pathlib import Path
from html.parser import HTMLParser
from html import escape
from urllib.parse import urljoin,urlparse,unquote
import argparse,json,re,hashlib
root=Path(__file__).resolve().parents[1];dist=root/'dist'
config=json.loads((root/'src/site-config.json').read_text());brief=json.loads((root/'src/brief-content.json').read_text())
base=config['previewOrigin']+config['previewBase'].removesuffix('v2/')
class Scan(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.h1=0;self.ids=[];self.text=[];self.fields=[];self.forms=[];self.buttons=[];self.meta={};self.in_script=False
 def handle_starttag(self,t,attrs):
  a=dict(attrs)
  if t=='h1':self.h1+=1
  if t=='script':self.in_script=True
  if t=='form':self.forms.append(a)
  if t=='button':self.buttons.append(a)
  if 'id'in a:self.ids.append(a['id'])
  if t in ['input','textarea']:self.fields.append((a.get('name'),a.get('type','text'),'required'in a))
  if t=='meta':self.meta[a.get('name',a.get('property',''))]=a.get('content','')
  for k in ['href','src']:
   if k in a:self.refs.append(a[k])
 def handle_endtag(self,t):
  if t=='script':self.in_script=False
 def handle_data(self,t):
  if not self.in_script:self.text.append(t)
pages=[];missing=[];warnings=[]
for file in (dist/'v2').rglob('*.html'):
 rel=file.relative_to(dist).as_posix();u=base+rel;scan=Scan();scan.feed(file.read_text())
 assert scan.h1==1,(rel,'h1_count',scan.h1)
 assert len(scan.ids)==len(set(scan.ids)),(rel,'duplicate_ids')
 assert scan.meta.get('robots')=='noindex,nofollow' or config['indexable'],(rel,'preview_indexing')
 text=' '.join(scan.text)
 assert not re.search(r'\[APPROVED|\[Name\]|\[CURRENT YEAR\]|Biography structure for completion',text),(rel,'placeholder_copy')
 assert not re.search(r'500 events|100 headline|3,000-capacity',text),(rel,'unconfirmed_metric')
 for ref in scan.refs:
  if ref.startswith(('mailto:','tel:','data:')):continue
  target=urlparse(urljoin(u,ref))
  if target.netloc!='frompaulxam-gif.github.io':continue
  path=unquote(target.path.removeprefix('/triple-down-rotunda-preview/'));p=dist/path
  if not p.exists():missing.append((rel,ref))
  if target.fragment and p.is_file() and p.suffix=='.html' and p==file and target.fragment not in scan.ids:missing.append((rel,ref,'missing_fragment'))
 pages.append(rel)
assert not missing,missing
for file in [dist/'v2/orbit.css',dist/'v2/site.css']:
 for value in re.findall(r'url\([\'"]?([^\)\'\"]+)',file.read_text()):
  if not value.startswith(('data:','http:','https:')):assert (file.parent/value).exists(),(str(file),value)
for route in brief['routes']:
 file=dist/'v2'/route['path'].strip('/')/'index.html';html=file.read_text();scan=Scan();scan.feed(html)
 assert scan.meta.get('description')==route['description'],(route['path'],'meta_description')
 assert '<title>'+escape(route['seoTitle'])+'</title>' in html,(route['path'],'seo_title')
contact=Scan();contact.feed((dist/'v2/contact/index.html').read_text())
assert all(form.get('method','').lower()=='post' for form in contact.forms),'contact_native_get_must_not_expose_entries'
assert all('disabled' in button for button in contact.buttons if button.get('type')=='submit'),'contact_submit_requires_controller'
assert {n for n,t,required in contact.fields if required}=={'name','email','message'}
assert next(t for n,t,r in contact.fields if n=='profile')=='text'
assert all(t=='text' for n,t,r in contact.fields if n in ['timing','budget'])
for key in ['Project help text:','Timing help text:','Privacy text:','Submit button:','Agency description:','Direct email label:']:
 assert not any(key in (dist/p).read_text() for p in pages),key
error=(dist/'404.html').read_text();assert 'href="../' not in error and 'src="../' not in error
for h in re.findall(r'(?:href|src)="([^"]+)"',error):
 if not h.startswith(('#','mailto:','data:')):assert h.startswith('https://'),h
summary={'generated_html_pages':len(pages),'core_routes':len(brief['routes']),'one_h1_each':True,'all_static_refs_resolve':True,'required_contact_fields':['name','email','message'],'placeholders_and_held_metrics_absent':True,'preview_noindex':not config['indexable'],'form_connected':bool(config['formEndpoint']),'browser_rendered_qc':'not established by this test'}
parser=argparse.ArgumentParser();parser.add_argument('--v1-baseline');args=parser.parse_args()
if args.v1_baseline:
 old=json.loads(Path(args.v1_baseline).read_text());bad=[p for p,h in old['files'].items() if hashlib.sha256((dist/p).read_bytes()).hexdigest()!=h];assert not bad,bad;summary['preserved_v1_files']=len(old['files'])
print(json.dumps(summary,indent=2))
