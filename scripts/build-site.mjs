import { searchMetadata, productionURL, pageSchema, isArticle } from './search-pages.mjs';
import { founderPages } from './founder-pages.mjs';
import fs from 'node:fs';
import os from 'node:os';
import {execFileSync} from 'node:child_process';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const brief=JSON.parse(read('src/brief-content.json'));
const founderCopy=JSON.parse(read('src/founder-copy.json'));
const config=JSON.parse(read('src/site-config.json'));
const search=JSON.parse(read('src/search-copy.json'));
const decisions=JSON.parse(read('src/brief-decisions.json'));
if(decisions.sourceSha256!==brief.source.sha256)throw new Error('Brief decisions need review against the current document.');
const dimensionProjects=JSON.parse(read('src/dimension-projects.json'));
const legacyScope={window:{}};vm.runInNewContext(read('dist/v2/legacy-projects.js'),legacyScope);const legacyProjects=legacyScope.window.PROJECTS;
const blocks=new Map(brief.blocks.map(b=>[b.id,b]));
const routeByPath=new Map(brief.routes.map(r=>[r.path,r]));
const output=path.join(root,'dist/v2');
const python=process.env.TDG_BUILD_PYTHON || (fs.existsSync(path.join(root,'.venv/bin/python')) ? path.join(root,'.venv/bin/python') : 'python3');
try {execFileSync(python,['-c','import bs4'],{stdio:'pipe'});}
catch {throw new Error('Install the December renderer with python3 -m venv .venv && .venv/bin/pip install -r scripts/december/requirements.txt');}
const stage=fs.mkdtempSync(path.join(os.tmpdir(),'tdg-site-build-'));
const input=path.join(stage,'founder'), rendered=path.join(stage,'dist/v2');
process.on('exit',()=>fs.rmSync(stage,{recursive:true,force:true}));
const revision=crypto.createHash('sha256').update(['scripts/build-site.mjs','scripts/founder-pages.mjs','scripts/home-figures.mjs','scripts/search-pages.mjs','src/search-copy.json','src/analytics.js','src/home-figures.css','src/home-figures.js','src/founder-copy.json','src/founder.css','src/proof-motion.css','src/proof-motion.js','src/orbit-opening.js','src/brief-content.json','src/brief-decisions.json','src/site-config.json','src/site.css','src/site.js','dist/v2/app.js','dist/v2/orbit.css','src/showcase.css','src/showcase.js','src/home-sections.css','src/dimension-projects.json','src/services-chapter.css','src/services-chapter.js'].map(p=>read(p)).join('\n')).digest('hex').slice(0,12);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const raw=id=>blocks.get(id)?.text||'';
const strip=s=>String(s).replace(/^(H[123]|Eyebrow|Primary button|Secondary link|Supporting brand line|Featured title|Featured excerpt|Article link|Section link|Closing H2|Closing heading|Closing line|Primary link|Secondary links|Link|Button|Category|Client|Project focus|Title|Excerpt|Introduction|Opening|Direct email label|Email|Location line|Project help text|Timing help text|Budget help text|Privacy text|Submit button|Agency description):\s*/, '');
const text=id=>strip(raw(id));
const coverage=new Map();
let currentRoute='';
function mark(id,kind='visible'){const rows=coverage.get(id)||[];rows.push({route:currentRoute,kind});coverage.set(id,rows);}
const copy=(id,tag='p',cls='')=>{mark(id);return `<${tag}${cls?` class="${cls}"`:''} data-brief="${id}">${esc(text(id))}</${tag}>`;};
const depth=route=>route.split('/').filter(Boolean).length;
const prefix=route=>'../'.repeat(depth(route));
const url=(route,target='')=>prefix(route)+target.replace(/^\//,'');
const shared=(route,file)=>prefix(route)+'../assets/'+file;
const servicePaths=['services/programming-experience/','services/growth-revenue-strategy/','services/venue-space-development/','services/brand-positioning/','services/community-expansion/'];
const serviceNames=['Programming & Experience','Growth & Revenue Strategy','Venue & Space Development','Brand & Positioning','Community & Expansion'];
const serviceNameToPath=new Map(serviceNames.map((n,i)=>[n,servicePaths[i]]));
const navItems=[['Work','work/'],['Services','services/'],['Places','places/'],['How I work','how-i-work/'],['About','about/']];
function link(route,target,label,cls='',id){if(id!==undefined)mark(id);return `<a href="${esc(url(route,target))}"${cls?` class="${cls}"`:''}${id!==undefined?` data-brief="${id}"`:''}>${esc(label)}</a>`;}
function logo(route){return `<a href="${url(route)}" class="wordmark" data-home-link aria-label="Triple Down home"><span class="logo-type">TRIPLE DOWN GROUP</span></a>`;}
function header(route){return `<a class="skip-link" href="#main-content">Skip to content</a><header class="header site-header">${logo(route)}<nav class="desktop-nav" aria-label="Main">${navItems.map(([n,p])=>link(route,p,n,'',7)).join('')}${link(route,'contact/','Work with me','nav-contact',7)}</nav><button type="button" class="menu-toggle" aria-controls="site-menu" aria-expanded="false" aria-label="Open menu"><span>OPEN MENU</span><span class="menu-lines" aria-hidden="true"><i></i><i></i><i></i></span></button></header><dialog id="site-menu" class="mobile-menu" aria-label="Main menu"><button type="button" class="close-menu">Close menu</button><nav aria-label="Mobile">${navItems.map(([n,p])=>link(route,p,n)).join('')}${link(route,'contact/','Work with me')}</nav></dialog>`;}
function footer(route) {
 const thanks=route==='contact/thanks/';
 return `<footer class="site-footer">${thanks?'':pages.newsletter(route)}<p class="footer-description">${esc(founderCopy.footer)}</p><div class="footer-links"><nav aria-label="Explore">${[...navItems,['Contact','contact/'],['Nightlife & events','nightlife-events-marketing-leicester/'],['Bars & restaurants','hospitality-marketing-leicester/']].map(([n,p])=>link(route,p,n)).join('')}</nav><nav aria-label="Services">${serviceNames.map((n,i)=>link(route,servicePaths[i],n)).join('')}</nav><nav aria-label="Contact details"><a href="mailto:${esc(config.enquiryEmail)}">${esc(config.enquiryEmail)}</a>${pages.contactChannels()}</nav></div><p class="legal-line">${esc(founderCopy.legal)}</p><div class="footer-bottom"><p>© 2026 Nico Events Ltd</p><nav aria-label="Legal">${link(route,'privacy/','Privacy')}${link(route,'cookies/','Cookies')}</nav></div></footer>`;
}
function cta(route,heading,body,buttonId,label){return `<section class="page-cta">${copy(heading,'h2')}${body?copy(body):''}${link(route,'contact/',label||'Work with me','primary-button',buttonId)}</section>`;}
function related(route,id){mark(id);return `<nav class="related-links" aria-label="Related services" data-brief="${id}">${text(id).replace(/^Related links:\s*/,'').split(';').map(n=>n.trim()).filter(n=>serviceNameToPath.has(n)).map(n=>link(route,serviceNameToPath.get(n),n)).join('')}</nav>`;}
function articleBlocks(route,start,end,exclude=new Set()){
 let html='',list=false,faq=false,faqSection=false;
 const closeList=()=>{if(list){html+='</ul>';list=false;}};
 const closeFaq=()=>{if(faq){html+='</details>';faq=false;}};
 for(let id=start;id<=end;id++){
  const b=blocks.get(id);if(!b||!b.text?.trim()||exclude.has(id))continue;
  const s=b.text,clean=strip(s);
  if(id===250){closeList();closeFaq();mark(id);html+=`<p data-brief="250">For content planning, campaigns and ongoing delivery, explore ${link(route,'services/growth-revenue-strategy/','Growth & Revenue Strategy')}.</p>`;continue;}
  if(/^(Opening|Introduction|When this is useful|Capabilities|Practical value|Questions|Practical value and questions|Content connection|Process|Ways to work together|Working relationship|Name and principles|Point of view|Team and experience|Closing|Optional numerical evidence|Optional Blueprint module)$/.test(s))continue;
  if(s.startsWith('URL:')||s.startsWith('Eyebrow:')||s.startsWith('H1:'))continue;
  if(s.startsWith('Related links:')){closeList();closeFaq();html+=related(route,id);continue;}
  if(s.startsWith('H2:')){closeList();closeFaq();faqSection=/questions|before we start/i.test(clean);html+=copy(id,'h2');continue;}
  if(s.startsWith('H3:')){closeList();closeFaq();if(faqSection || clean.endsWith('?')){mark(id);html+=`<details class="faq" data-brief="${id}"><summary>${esc(clean)}</summary>`;faq=true;}else html+=copy(id,'h3');continue;}
  if(/^(Primary button|Button):/.test(s)){closeList();closeFaq();html+=link(route,'contact/','Work with me','primary-button',id);continue;}
  if(/^(Secondary link|Link):/.test(s)){closeList();closeFaq();let target=/project/i.test(clean)?'work/':/How we work/.test(clean)?'how-i-work/':'contact/';html+=link(route,target,clean,'text-link',id);continue;}
  if(b.style==='ListBullet'){closeFaq();if(!list){html+='<ul>';list=true;}html+=copy(id,'li');continue;}
  closeList();html+=copy(id);
 }
 closeList();closeFaq();return html;
}
function pageHero(route,h1,leadIds=[],eyebrow){return `<header class="page-hero">${eyebrow?copy(eyebrow,'p','eyebrow'):''}${copy(h1,'h1')}${leadIds.map(i=>copy(i,'p','page-intro')).join('')}</header>`;}

function projectImage(route){if(config.moonshine.screenshots.length)return `<figure class="proof-image"><img src="${url(route,config.moonshine.screenshots[0])}" alt="Moonshine website homepage" width="1440" height="1100" loading="lazy"></figure>`;return `<figure class="proof-image venue-image"><img src="${shared(route,'moonshine-room.jpg')}" alt="The Moonshine Speakeasy venue in Leicester" width="1200" height="900" loading="lazy"><figcaption>Moonshine Speakeasy, Leicester.</figcaption></figure>`;}

function homeServices(route){
 const chapter=[{i:3,image:'audrey-cover.webp'},{i:0,image:'merchants-yard-dj.jpg'},{i:1,image:'moonshine-room.jpg'},{i:2,image:'doppler-cover.webp'},{i:4,image:'daal-bass-aisle.jpg'}];
 const headingIds=[35,37,39,41,43];mark(33);const title=decisions.intentionalChanges.find(change=>change.block===33)?.renderedText||text(33);
 return `<section class="home-services service-chapter" id="services-chapter" aria-labelledby="services-chapter-title"><div class="service-chapter-stage"><h2 class="service-chapter-eyebrow" id="services-chapter-title" data-brief="33">What I do</h2>${chapter.map(({i,image},n)=>`<div class="service-chapter-visual${n===0?' is-active':''}" data-service-visual="${n}" style="--service-photo:url('${shared(route,image)}')" aria-hidden="true"><p class="service-chapter-title">${esc(serviceNames[i])}</p></div>`).join('')}</div><div class="service-chapter-choices" role="tablist" aria-label="Explore what we do" hidden>${chapter.map(({i},n)=>`<button type="button" role="tab" id="service-tab-${n}" aria-selected="${n===0}" aria-controls="service-panel-${n}" tabindex="${n===0?'0':'-1'}" class="service-chapter-choice${n===0?' is-active':''}" data-service-choice="${n}">${esc(serviceNames[i])}</button>`).join('')}</div><div class="service-chapter-information">${''}<div class="service-chapter-details">${chapter.map(({i},n)=>`<section class="service-chapter-detail" id="service-panel-${n}" aria-labelledby="service-tab-${n}" data-service-detail="${n}">${copy(headingIds[i],'h3')}${copy(headingIds[i]+1)}${link(route,servicePaths[i],`Explore ${serviceNames[i]}`,'text-link')}</section>`).join('')}${link(route,'services/','Explore our services','text-link',45)}</div></div></section>`;
}

function services(route){const starts=[69,77,87,95,104],ends=[76,86,94,103,111];return `<div class="page-wrap">${pageHero(route,66,[67,68]).replace('</h1>','</h1>'+pages.serviceProof('500+ events, 100+ headline artists and 14 years across music and hospitality.'))}<div class="service-grid service-overview">${starts.map((start,i)=>`<section class="service-item">${copy(start+1,'h2')}${copy(start+2)}<ul>${Array.from({length:ends[i]-start-3},(_,j)=>copy(start+3+j,'li')).join('')}</ul>${link(route,servicePaths[i],text(ends[i]),'text-link',ends[i])}</section>`).join('')}</div>${pages.audienceLinks(route)+pages.section('See it in action',pages.cards(route,['merchants-yard','moonshine','audrey']),'in-action')}${cta(route,113,114,115)}${link(route,'how-i-work/','How I work','text-link',116)}</div>`;}
const serviceRanges={'services/programming-experience/':[120,121,[122,123],124,151],'services/growth-revenue-strategy/':[155,156,[157,158],159,190],'services/venue-space-development/':[194,195,[196,197],198,225],'services/brand-positioning/':[229,230,[231,232],233,260],'services/community-expansion/':[264,265,[266,267],268,295]};
function generalPage(route) {
 if(serviceRanges[route]) {
   const [eye,h1,leads,start,end]=serviceRanges[route];
   return pages.service(route,pageHero(route,h1,leads,eye).replace(/(<h1[^>]*>).*?(<\/h1>)/,(_,start,end)=>start+esc(serviceNames[servicePaths.indexOf(route)]+' for bars & venues, Leicester')+end),articleBlocks(route,start,end-3),articleBlocks(route,end-2,end));
 }
 if(route==='how-i-work/')return pages.wrap(pages.heading('How I work: venue audit to ongoing partnership',text(300))+pages.prose(pages.para(text(301))+articleBlocks(route,302,310))+pages.ways()+pages.prose(pages.section(founderCopy.relationship.split('. ')[0],pages.para(founderCopy.relationship.slice(founderCopy.relationship.indexOf('. ')+2)))+articleBlocks(route,324,335)));
 if(route==='work/')return pages.work(route);
 if(route==='about/')return pages.about(route);
 if(route==='places/')return pages.places(route);
 if(route==='projects/moonshine-website/'){[402,403,423].forEach(i=>mark(i));return `<div class="page-wrap"><p class="project-meta">${esc(text(402))} · ${esc(text(403))}</p>${pageHero(route,405,[406,407])}${projectImage(route)}<article class="page-body">${copy(404,'p','project-focus')}${articleBlocks(route,408,415)}${config.moonshine.screenshots[1]?`<figure class="mobile-proof"><img src="${url(route,config.moonshine.screenshots[1])}" alt="Moonshine website on a mobile screen" width="390" height="1000" loading="lazy"></figure>`:''}${articleBlocks(route,416,422)}<a class="text-link" href="${esc(config.moonshine.url)}" data-brief="423">${esc(text(423))}</a>${copy(424)}${link(route,'contact/','Work with me','primary-button',425)}${config.moonshine.credits.length?`<p>${esc(config.moonshine.credits.join(' · '))}</p>`:''}</article></div>`;}
 return '';
}
function field(route,name,label,{required=false,type='text',helpId='',autocomplete=''}={}){return `<div class="field"><label for="${name}">${esc(label)}${required?' <span aria-hidden="true">*</span>':''}</label><input id="${name}" name="${name}" type="${type}"${required?' required':''}${autocomplete?` autocomplete="${autocomplete}"`:''}${helpId?` aria-describedby="${name}-help ${name}-error"`:` aria-describedby="${name}-error"`}>${helpId?`<p class="help" id="${name}-help">${esc(text(helpId))}</p>`:''}<p class="field-error" id="${name}-error"></p></div>`;}
function versionedImage(route,file) {
 const bytes = fs.readFileSync(path.join(output,file));
 const digest = crypto.createHash('sha256').update(bytes).digest('hex').slice(0,12);
 return url(route,file)+'?v='+digest;
}
const pages=founderPages({versionedImage,search,copy:founderCopy,projects:legacyProjects,display:dimensionProjects,serviceNames,servicePaths,escape:esc,url,shared,link,field,config});
blocks.set(332,{...blocks.get(332),text:founderCopy.pricing});
function contact(route) {
 const privacy=`<p class="form-privacy">${esc(text(439).replace('Read our privacy notice for information about how we handle personal data.',''))}${link(route,'privacy/','Read our privacy notice')} for information about how we handle personal data.</p>`;
 return pages.contact(route,privacy);
}
function utility(route){if(route==='contact/thanks/'){[450,451,452,453,454].forEach(i=>mark(i));return `<div class="page-wrap"><header class="page-hero"><h1 id="thanks-heading">Your enquiry</h1><p id="thanks-status">Use the contact page to send an enquiry. We only confirm receipt after a submission succeeds.</p></header>${pages.newsletter(route)}<div class="hero-actions">${link(route,'work/','See the work','primary-button',453)}${link(route,'','Back to the homepage','text-link',454)}</div></div>`;}
 if(route==='privacy/')return `<div class="page-wrap"><header class="page-hero"><h1>Privacy</h1><p class="page-intro">How this review website handles information.</p></header><article class="page-body"><h2>Contacting Triple Down</h2><p>Use ${esc(config.enquiryEmail)} to contact us about an enquiry or ask about information you have shared. ${config.formEndpoint?'When you send the enquiry form, your name, email address, project message and any optional details are processed through a Cloudflare Worker and delivered through SMTP2GO to our enquiry inbox. These details are used to respond to the enquiry, not to subscribe you to marketing.':'In this local preview, sending opens an email draft addressed to Nico. Your email app handles delivery when you send that draft. The newsletter request works the same way.'}</p><h2>Website navigation</h2><p>The website uses session storage for a temporary enquiry receipt. This stays in your browser and is not sent as an enquiry.</p><h2>Analytics and hosting</h2><p>If you allow analytics and Google Analytics is connected, we measure page visits, referral sources and successful enquiries. We exclude form answers and contact details from analytics. You can change your choice on the Cookies page. The public preview is hosted by GitHub Pages. The hosting provider may process technical request information to serve and protect the website.</p><h2>Before the agency website launches</h2><p>Nico Events Ltd operates Triple Down Group. Contact Nico at the email above about your information.</p></article></div>`;
 if(route==='cookies/')return `<div class="page-wrap"><header class="page-hero"><h1>Cookies</h1><p class="page-intro">Choose whether to allow anonymous usage measurement with Google Analytics when it is connected.</p></header><article class="page-body"><h2>Enquiry confirmation</h2><p>Session storage in your browser remembers a submission reference after a successful enquiry. It is used for the website navigation rather than tracking you across other websites.</p><p>You can allow or decline optional analytics. We remember this choice on this browser.</p><div class="analytics-controls"><button type="button" data-analytics-choice="yes">Allow analytics</button><button type="button" data-analytics-choice="no">Decline analytics</button><p role="status" data-analytics-status></p></div>${link(route,'privacy/','Read our privacy notice','text-link')}</article></div>`;
 if(route==='404/'){[470,471,472,473].forEach(i=>mark(i));return `<div class="page-wrap">${pageHero(route,470,[471])}<div class="hero-actions">${link(route,'','Back to the homepage','primary-button',472)}${link(route,'work/','See the work','text-link')}${link(route,'contact/','Work with me','text-link')}</div></div>`;}
}
function caseAssets(route) {
  if (!/^work\/[^/]+\/$/.test(route)) return '';
  const asset = file => url(route, file+'?v='+crypto.createHash('sha256').update(read('src/'+file)).digest('hex').slice(0,12));
  return `<link rel="stylesheet" href="${asset('work-case.css')}"><script defer src="${asset('work-case.js')}"></script>`;
}
function shell(route,content,meta={}){const r=routeByPath.get('/'+route)||routeByPath.get(route);const seo=searchMetadata(route,search,founderCopy.services,serviceNames,servicePaths) || meta;const title=seo.title||r?.seoTitle||'Triple Down';const description=seo.description||r?.description||'A culture-led hospitality and events agency based in Leicester.';const absolute=productionURL(route);const homePage=route==='';return `<!doctype html>\n<html lang="en"${homePage?' data-orbit-film="background"':''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${homePage?'<link rel="preload" as="image" type="image/webp" href="media/reel-opening-mobile.webp" media="(max-width: 800px) and (prefers-reduced-motion: no-preference)" fetchpriority="high">':''}<meta name="theme-color" content="#ffffff"><meta name="robots" content="${config.indexable?'index,follow':'noindex,nofollow'}"><title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(absolute)}"><script type="application/ld+json">${pageSchema(route,content,title,description,config)}</script><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${isArticle(route)?'article':'website'}"><meta property="og:url" content="${esc(absolute)}"><meta property="og:image" content="${esc(productionURL('assets/selection.jpg'))}"><link rel="icon" href="${shared(route,'favicon.svg')}" type="image/svg+xml"><link rel="preload" href="${shared(route,'archivo.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${url(route,'brand-assets/Tanker-Regular.woff2')}" as="font" type="font/woff2" crossorigin><link rel="preload" href="${url(route,'brand-assets/BespokeSerif-Regular.woff2')}" as="font" type="font/woff2" crossorigin>${homePage?`<script>(()=>{const page=document.documentElement;if(new URLSearchParams(location.search).get('film')==='centre')page.dataset.orbitFilm='centre';if(matchMedia('(min-width: 801px)').matches && !location.hash && performance.getEntriesByType('navigation')[0]?.type!=='back_forward' && !matchMedia('(prefers-reduced-motion: reduce)').matches){page.dataset.orbitEntering='';setTimeout(()=>page.removeAttribute('data-orbit-entering'),11000);}})();</script>`:''}<script src="${url(route,'analytics.js?v='+revision)}" defer></script>${homePage?`<link rel="stylesheet" href="home.css?v=${revision}">`:`<link rel="stylesheet" href="${url(route,'orbit.css?v='+revision)}"><link rel="stylesheet" href="${url(route,'site.css?v='+revision)}">${homePage?`<link rel="stylesheet" href="services-chapter.css?v=${revision}">`:''}<link rel="stylesheet" href="${url(route,'founder.css?v='+revision)}">`}<script src="${url(route,'site.js?v='+revision)}" defer></script>${content.includes('data-proof-row')?`<link rel="stylesheet" href="${url(route,'proof-motion.css?v='+revision)}"><script src="${url(route,'proof-motion.js?v='+revision)}" defer></script>`:''}${homePage?`<script src="home-figures.js?v=${revision}" defer></script><script src="orbit-opening.js?v=${revision}" defer></script><script src="services-chapter.js?v=${revision}" defer></script>`:''}${caseAssets(route)}</head><body class="agency-site ${homePage?'home-page':'inner-page'}" data-page="${esc(route)}" data-home-path="${esc(url(route))}">${header(route)}<main id="main-content" tabindex="-1">${content}</main>${footer(route)}<script type="application/json" id="site-config">${JSON.stringify({measurementId:config.ga4MeasurementId,email:config.enquiryEmail,thanks:url(route,'contact/thanks/'),home:url(route),pauseLabel:'Pause rotation',resumeLabel:'Resume rotation'}).replace(/</g,'\\u003c')}</script></body></html>\n`;}
fs.mkdirSync(output,{recursive:true});
const outputs=[];
function writePage(route,html,meta) {
 const dest=path.join(input,route,'index.html');
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,shell(route,html,meta));
 outputs.push(path.relative(root,path.join(output,route,'index.html')));
}
const routes=brief.routes.map(r=>r.path.replace(/^\//,'')).filter(r=>!['clients/','projects/','how-we-work/'].includes(r)).concat(['places/','work/','how-i-work/','notes/',...Object.keys(search.audiences)]);
const newMeta={'':['Hospitality, events and culture agency, Leicester',founderCopy.intro],'work/':['Work',"Client projects, brands I’ve built, and earlier events and venues."],'places/':['Places and destinations',founderCopy.places.intro],'how-i-work/':['How I work',founderCopy.relationship],'about/':['About Nico Singh and Triple Down',founderCopy.about.intro[0]],'contact/':['Work with Nico',founderCopy.contact.intro]};
for(const route of routes) {
 currentRoute=route;
 const content=search.audiences[route]?pages.audiencePage(route):route==='notes/'?pages.notesPage(route):route===''?pages.home(route,homeServices(route)):route==='services/'?services(route):route==='contact/'?contact(route):generalPage(route);
 if(!content)throw new Error('Missing renderer for '+route);
 const meta=newMeta[route];
 writePage(route,content,meta?{title:meta[0]+' | Triple Down',description:meta[1]}:{});
}
for(const route of ['contact/thanks/','privacy/','cookies/','404/']){currentRoute=route;const dest=path.join(input,route,'index.html');fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,shell(route,utility(route),{title:route==='404/'?"That page isn't here | Triple Down":`${route==='privacy/'?'Privacy':route==='cookies/'?'Cookies':'Your enquiry'} | Triple Down`}));outputs.push(path.relative(root,path.join(output,route,'index.html')));}

for(const id of pages.ids) {
 const route='work/'+id+'/';
 currentRoute=route;
 const p=legacyProjects.find(p=>p.slug===id);
 writePage(route,pages.project(route,id),{title:(p?.title||'Forbidden Forest')+' | Work | Triple Down',description:founderCopy.cases[id]?.intro||(id==='daal-bass'?founderCopy.about.story.at(-1):p?.intro)||'Festival stage programming at Forbidden Forest.'});
}
// Retire generated pages from the superseded brief. Preserve old inbound links.
for(const [oldRoute,target] of [['projects/','work/'],['how-we-work/','how-i-work/'],['clients/','work/'],['experience/digin/','work/'],...pages.ids.map(id=>['experience/'+id+'/','work/'+id+'/'])]){
 const href=url(oldRoute,target), dest=path.join(input,oldRoute,'index.html');
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 fs.writeFileSync(dest,`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><link rel="canonical" href="${esc(productionURL(target))}"><meta http-equiv="refresh" content="0;url=${href}"><title>Page moved | Triple Down</title></head><body><a href="${href}">Continue to the new page</a></body></html>\n`);
}
fs.copyFileSync(path.join(root,'src/site.js'),path.join(output,'site.js'));
if(fs.existsSync(path.join(root,'src/site.css')))fs.copyFileSync(path.join(root,'src/site.css'),path.join(output,'site.css'));
for(const file of ['work-case.css','work-case.js','analytics.js','founder.css','home-figures.css','home-figures.js','orbit-opening.js','proof-motion.css','proof-motion.js','showcase.css','showcase.js','home-sections.css','services-chapter.css','services-chapter.js'])fs.copyFileSync(path.join(root,'src',file),path.join(output,file));
// The first screen otherwise waits on five independent render-blocking stylesheets.
const homeStyles = ['dist/v2/orbit.css','src/site.css','src/services-chapter.css','src/founder.css','src/home-figures.css'];
fs.writeFileSync(path.join(output,'home.css'),homeStyles.map(read).join('\n'));
execFileSync(python,[path.join(root,'scripts/december/build.py'),input,rendered],{stdio:'inherit'});
fs.cpSync(rendered,output,{recursive:true});
fs.copyFileSync(path.join(stage,'dist/404.html'),path.join(root,'dist/404.html'));
const builtPages=fs.readdirSync(rendered,{recursive:true})
 .filter(file=>path.basename(file)==='index.html').map(file=>path.join('dist/v2',file)).sort();
const rows=[...coverage].sort((a,b)=>a[0]-b[0]).map(([id,uses])=>{const change=decisions.intentionalChanges.find(item=>item.block===id);return {block:id,text:raw(id),...(change?{renderedText:change.renderedText}:{}),uses};});
const confirmations=brief.pendingConfirmations.map(item=>({...item,...decisions.confirmations.find(decision=>decision.id===item.id)}));fs.writeFileSync(path.join(root,'src/content-coverage.json'),JSON.stringify({source:brief.source,founderRevision:'November founder templates before December edits',edition:'December 2026 audiences supplement',founderTemplateRoutes:outputs,routes:builtPages,visibleBlocks:rows,heldBlocks:[369,370,371,372,373],intentionalChanges:decisions.intentionalChanges,pending:confirmations,footerLinks:decisions.footerLinks},null,2)+'\n');
console.log(JSON.stringify({edition:'December 2026',htmlRoutesIncludingAliases:builtPages.length,contactMode:'local preview'}));
