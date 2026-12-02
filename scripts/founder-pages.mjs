import { homeFigures } from './home-figures.mjs';
/** November copy from Nico's 18 November website brief, received 19 November. */
export function founderPages({versionedImage, search, copy, projects, display, serviceNames, servicePaths, escape, url, shared, link, field, config}) {
  const casePhotos = {
    'at-one': ['at-one-full-hero.webp', 'The crowd and balloons at At One.'],
    'wang-records': ['wang-records-full-hero.webp', 'Stelahr release artwork on Wang Records.'],
    'merchants-yard': ['merchants-summer-wide.jpg', 'The Merchants Yard courtyard filled with guests beneath England flags.'],
    beastwang: ['beastwang-crowd-wide.jpg', 'Audience facing the lights during a Beastwang show.'],
    moonshine: ['moonshine-room-wide.jpg', 'The styled and lit room at Moonshine Leicester.'],
    doppler: ['doppler-room-event.jpg', 'The crowd at an event inside Doppler.']
  };
  const clients = ['merchants-yard', 'moonshine'];
  const brands = ['audrey', 'doppler', 'daal-bass', 'beastwang', 'wang-records'];
  const earlier = ['at-one', 'sophy', 'forbidden-forest'];
  const entries = new Map(projects.map(p => [p.slug, p]));
  entries.set('forbidden-forest', {slug:'forbidden-forest', title:'Forbidden Forest', intro:'Nico programmed a 5,000-capacity festival stage that sold out all four editions.'});
  const group = id => clients.includes(id) ? 'Client' : brands.includes(id) ? 'Brand I built' : 'Earlier work';
  const para = content => '<p>'+escape(content)+'</p>';
  function figureText(value) {
    // Dates and IDs are prose. Only animate quantities in explicitly selected proof blocks.
    const figures = /\b(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?[kM]?(?:[–-](?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?[kM]?)?\+?|\b(?:three|four|five)(?=\s+(?:months|years|editions)\b)/gi;
    let last = 0, html = '';
    for (const match of value.matchAll(figures)) {
      const number = match[0];
      if (/^(?:19|20)\d\d$/.test(number)) continue;
      html += escape(value.slice(last, match.index)) +
        '<span class="figure-value" data-count><span class="metric-face">' + escape(number) + '</span></span>';
      last = match.index + number.length;
    }
    return html + escape(value.slice(last));
  }
  function statList(statements) {
    return '<ul class="stat-list">' + statements.map(statement =>
      '<li class="stat-row" data-proof-row>' + figureText(statement) + '</li>'
    ).join(' ') + '</ul>';
  }
  function serviceProof(value) {
    // Each statistic keeps its original punctuation and all of its qualifying copy.
    const statements = value.split(/(?<=\.) (?=[A-Z\d])|(?<=,) (?=\d|and [^.!?]*\d)| (?=and (?:a )?\d)/);
    return '<div class="service-proof" id="proof-figures">' + statList(statements) + '</div>';
  }
  const heading = (text, intro='', eyebrow='') => '<header class="page-hero">'+(eyebrow?'<p class="eyebrow">'+escape(eyebrow)+'</p>':'')+'<h1>'+escape(text)+'</h1>'+(intro?'<p class="page-intro">'+escape(intro)+'</p>':'')+'</header>';
  const section = (name,body,id='') => '<section class="folio-section"'+(id?' id="'+id+'"':'')+'><h2>'+escape(name)+'</h2>'+body+'</section>';
  const prose = html => '<article class="page-body">'+html+'</article>';
  const rows = (pairs, reveal=false) => '<dl class="folio-rows'+(reveal?' case-story':'')+'">'+pairs.map(([name,body])=>'<div'+(reveal?' data-story-part':'')+'><dt>'+escape(name)+'</dt><dd>'+escape(body)+'</dd></div>').join('')+'</dl>';
  function quote([words,by], portrait = '') {
    let credit = escape(by);
    if (portrait) {
      const [name, ...role] = by.split(', ');
      credit = `${image(portrait,'Nik Sharpe, General Manager of O2 Academy Leicester','width="64" height="64" loading="lazy" decoding="async"')}<span><strong>${escape(name)}</strong> ${escape(role.join(', '))}</span>`;
    }
    return `<figure class="pull"${portrait?' id="nik-sharpe"':''}><blockquote>“${escape(words)}”</blockquote><figcaption>${credit}</figcaption></figure>`;
  }
  const wrap = html => '<div class="page-wrap">'+html+'</div>';
  const cta = (route,title,label='Work with me') => section(title,link(route,'contact/',label,'primary-button'));
  const ways = () => section('Ways to start',rows(copy.ways),'venue-audit');
  const image = (src,alt,opts='') => '<img src="'+escape(src)+'" alt="'+escape(alt)+'" '+opts+'>';
  const photo = (route,p) => shared(route,p.replace(/^assets\//,''));
  const intro = id => ({
    'merchants-yard':'Courtyard launch, event programming and live operations.',
    moonshine:'Bookings, content and guest experience at a Leicester speakeasy.',
    audrey:'Booked out three months before opening. A bar I co-founded.',
    'daal-bass':'South Asian music and culture, from record releases to supermarket sets.'
  }[id] || display.find(p=>p.slug===id)?.line || entries.get(id).intro);
  function cards(route,ids) {
    return '<div class="folio-cards">'+ids.map(id=>{
      const p=entries.get(id),visual=display.find(p=>p.slug===id);
      const cardPhoto = id === 'daal-bass'
        ? ['media/aisle-performance.jpg','A live performance in the supermarket at Aisle by Aisle.']
        : id === 'merchants-yard' ? ['media/merchants-summer-card.webp',casePhotos[id][1]] : visual && [visual.image,visual.alt];
      const img = cardPhoto ? image(url(route,cardPhoto[0]),cardPhoto[1],'loading="lazy"') : '';
      return '<a class="folio-card" href="'+url(route,'work/'+id+'/')+'">'+img+'<small>'+group(id)+'</small><h3>'+escape(p.title)+'</h3>'+para(intro(id))+'</a>';
    }).join('')+'</div>';
  }
  const siteMarks = {
    moonshine: 'brand-assets/moonshine-wordmark.svg',
    'forbidden-forest': 'brand-assets/forbidden-forest.png'
  };
  const projectMark = (route,project) => siteMarks[project.slug]
    ? url(route,siteMarks[project.slug])
    : photo(route,project.cardLogo || project.logo);
  function logoEntries(route, ids) {
    return ids.map(id => {
      const project = entries.get(id);
      const mark = projectMark(route,project);
      return {href:url(route,'work/'+id+'/'), mark:image(mark,project.title,'loading="lazy" class="brand-'+id+'"')};
    });
  }
  const marks = ['bbc.png','mixmag.png','homegrown.png','mercury.svg','undrtone.jpg'];
  function pressEntries(route,indices) {
    return indices.map(i => {
      const [name,href] = copy.press[i];
      const mark = marks[i] ? image(url(route,'media/press/'+marks[i]),name,'loading="lazy" class="press-mark mark-'+i+'"') : escape(name);
      return {href,mark};
    });
  }
  const logoLink = (entry, copy = false) => '<a href="'+escape(entry.href)+'"'+(copy?' aria-hidden="true" tabindex="-1"':'')+'>'+entry.mark+'</a>';
  const logos = (route,ids) => '<div class="brand-line">'+logoEntries(route,ids).map(entry=>logoLink(entry)).join('')+'</div>';

  // Each track has two identical halves for a continuous loop. Only the first
  // occurrence of each logo participates in keyboard and screen-reader navigation.
  function marquee(title,id,entries) {
    const cycleCount = Math.ceil(5 / entries.length);
    const half = duplicate => '<div class="logo-cycle"'+(duplicate?' aria-hidden="true"':'')+'>'+
      Array.from({length:cycleCount},(_,cycle) => entries.map(entry=>logoLink(entry,duplicate || cycle>0)).join('')).join('')+'</div>';
    return '<section class="home-logo-strip" id="'+id+'" aria-labelledby="'+id+'-heading"><h2 id="'+id+'-heading">'+escape(title)+'</h2>'+
      '<div class="logo-window-strip"><div class="logo-track">'+half(false)+half(true)+'</div></div></section>';
  }

  function opening(route) {
    const roster = projects.filter(project => project.slug !== 'digin');
    const slots = roster.concat(roster);
    const cards = slots.map((project, i) => {
      const secondPass = i >= roster.length;
      const src = versionedImage(route,`media/orbit/${project.slug}-${secondPass ? 2 : 1}.webp`);
      const pose = 360 * i / slots.length;
      const logo = image(projectMark(route,project),project.title+' logo',`loading="lazy" class="client-logo" data-brand="${escape(project.slug)}" draggable="false"`);
      return `<a class="orbit-print" href="${url(route,'work/'+project.slug+'/')}" aria-label="${escape(project.title)} case study"${secondPass ? ' tabindex="-1" aria-hidden="true"' : ''} draggable="false" style="--pose:${pose}deg"><span class="orbit-print-face">${image(src,search.orbitAlt[project.slug][secondPass ? 1 : 0],'draggable="false" decoding="async" loading="lazy"')}<i></i><span class="card-caption">${logo}</span></span></a>`;
    }).join('');
    const marks = roster.map(project => {
      const mark = projectMark(route,project);
      return `<div class="intro-logo">${image(mark,project.title,`loading="lazy" class="client-logo" data-brand="${escape(project.slug)}"`)}</div>`;
    }).join('');
    const film = url(route,'media/venue-reel.mp4');
    const poster = url(route,'media/reel-poster.jpg');
    return `<div class="intro-lockup" id="intro-lockup" aria-hidden="true"><span class="intro-name">TRIPLE DOWN GROUP</span><span class="intro-cross">×</span><div class="logo-window"><div class="logo-reel">${marks}</div></div></div>
      <section class="orbit-opening" aria-labelledby="orbit-title">
      <a class="orbit-reel" aria-hidden="true" tabindex="-1" href="${film}" aria-label="Watch the full Triple Down showreel"><picture><source media="(max-width: 800px) and (prefers-reduced-motion: no-preference)" srcset="${url(route,'media/reel-opening-mobile.webp')}"><source media="(prefers-reduced-motion: no-preference)" srcset="${url(route,'media/reel-opening.jpg')}">${image(poster,'Still from the Triple Down venue showreel in Leicester','class="hero-still" fetchpriority="high"')}</picture><video class="hero-film" muted loop playsinline preload="none" aria-hidden="true" data-film="${film}" data-mobile-film="${url(route,'media/venue-reel-mobile.mp4')}"></video></a>
      <div class="orbit-proposition"><h1 id="orbit-title">${escape(copy.hero)}</h1>${para(copy.intro)}<div class="hero-actions">${link(route,'contact/','Work with me','primary-button')}${link(route,'work/','See the work','text-link')}</div></div>
      <div class="orbit-composition"><div class="orbit-scene">${cards}</div></div>
    </section>`;
  }
  function newsletter(route) {
    // A mail draft is an explicit fallback until a newsletter provider is chosen.
    return '<section class="newsletter" id="notes"><h2>Notes from the room</h2><p>A short quarterly email on what&#39;s working in hospitality, nightlife and Leicester&#39;s night-time economy.</p><p>For people running venues and places. Four emails a year, nothing else.</p>'+link(route,'notes/','Newsletter archive','text-link')+'<form class="signup" action="mailto:'+config.enquiryEmail+'" method="post" enctype="text/plain"><label>Name<input name="name" autocomplete="name" required></label><label>Email<input name="email" type="email" autocomplete="email" required></label><button type="submit" class="primary-button">Request by email</button></form><small>Opens an email to Nico to request the newsletter.</small></section>';
  }
  function home(route, services) {
    return opening(route)+
      '<div class="home-track-record">'+homeFigures(copy.proof, escape)+'</div>'+
      wrap(section('Background',para(copy.background)+link(route,'about/','About Nico','text-link'))+
      section('Selected work',cards(route,[...clients,'audrey']),'selected-work'))+
      '<div class="home-quote">'+quote(copy.nik,url(route,'media/nik-sharpe.png'))+'</div>'+
      marquee('As featured in','press',pressEntries(route,[0,1,2,3,4]))+
      marquee('Clients & past work','clients',logoEntries(route,['sophy',...clients,'at-one','forbidden-forest']))+
      services+wrap(section('Who I work with',para(copy.audience)+link(route,'places/','Places and destinations','text-link'))+audienceLinks(route)+ways()+ownerFaq()+marquee('Brands Nico has built','brands-nico-has-built',logoEntries(route,['beastwang','wang-records','doppler','daal-bass','audrey']))+cta(route,'Tell me about your venue or project.'));
  }
  function work(route) {
    return wrap(heading('Hospitality & nightlife case studies, Leicester', "Client projects, brands I've built, and earlier events and venues.")+
      [['Client work',clients],["Brands I've built",brands],['Earlier work',earlier]].map(([n,ids])=>section(n,cards(route,ids))).join(''));
  }
  const printedWork = {
    beastwang: {
      title: 'Flyer archive', file: 'beastwang-flyer',
      works: ['Hedex and Problem Central', '10 Years of Beastwang with Chase and Status and Sammy Virji', 'Beastwang Warehouse with SASASAS', 'Chase and Status sold-out show', 'Shy FX and Stamina MC', 'Hedex at Beastwang', 'Wilkinson and DJ Zinc']
    },
    'wang-records': {
      title: 'Release artwork', file: 'wang-sleeve',
      works: ['Stelahr','Tenshu · BOI EP','Drinks On Me · Exhale','Kobe · Doing It Major','Broken Promises','DEM']
    }
  };
  function archive(route,id) {
    const collection = printedWork[id];
    if (!collection) return '';
    const gallery = collection.works.map((name,index) => {
      const src = url(route,'media/'+collection.file+'-'+(index+1)+'.webp');
      return '<a href="'+src+'" aria-label="Open full image of '+escape(name)+'">'+
        image(src,name,'loading="lazy"')+'</a>';
    }).join('');
    return section(collection.title,'<div class="print-archive">'+gallery+'</div>','print-archive');
  }
  const caseHeadings = {
    'merchants-yard': 'Merchants Yard Leicester: venue launch case study',
    moonshine: 'Moonshine Leicester: bookings & content case study',
    audrey: 'Audrey Leicester: bar launch case study',
    beastwang: 'Beastwang: O2 Academy Leicester sell-out',
    'forbidden-forest': 'Forbidden Forest: festival stage programming'
  };
  const casePress = {doppler: [0], 'daal-bass': [2,4], audrey: [3], beastwang: [1,5]};
  const extraPhotos = {
    'merchants-yard': ['merchants-football-brass.jpg', 'A brass band among supporters at a Merchants Yard football screening.'],
    moonshine: ['moonshine-brunch.webp', 'Brunch at Moonshine'],
    audrey: ['audrey-pink-doors.jpg', 'The pink doors and frontage of Audrey in Leicester.'],
    doppler: ['doppler-floor.jpg', 'Light over the Doppler dance floor'],
    'daal-bass': ['aisle-performance.jpg', 'Live performance on Aisle by Aisle'],
    beastwang: ['beastwang-archive.webp', 'Beastwang event poster'],
    'at-one': ['at-one-archive.webp', 'Crowd under stage lights at At One'],
    sophy: ['sophy-archive.webp', 'Cocktail at Sophy']
  };

  function caseImages(route, project) {
    const id = project.slug;
    if (id === 'wang-records') return []; // The record sleeves have their own linked archive.
    const images = (project.images || [])
      .filter(file => id !== 'daal-bass' || !file.endsWith('session.jpg'))
      .map((file, i) => ({src: photo(route,file), alt: project.title+' project detail '+(i+1)}));
    const extra = extraPhotos[id];
    if (extra) images.push({src: url(route,'media/'+extra[0]), alt: extra[1], tall: id === 'doppler'});
    if (['merchants-yard','audrey','daal-bass'].includes(id)) {
      const visual = display.find(item => item.slug === id);
      if (visual) images.push({src: url(route,visual.image), alt: visual.alt});
    }
    return images;
  }

  function caseMedia(shot) {
    return `<figure class="a-row-media${shot.tall ? ' is-tall' : ''}" data-reveal>
      ${image(shot.src,shot.alt,'loading="lazy"')}${shot.tall ? '<figcaption>'+escape(shot.alt)+'</figcaption>' : ''}</figure>`;
  }
  function caseGallery(shots) {
    if (!shots.length) return '';
    const figures = shots.map(caseMedia);
    return `<div class="case-gallery" aria-label="Project images">${figures.join('')}</div>`;
  }
  // Distribute consecutive passages across the photographs in their reading order.
  function illustratedStory(passages, shots) {
    if (!passages.length) return caseGallery(shots);
    if (!shots.length) return '<div class="case-reading wrap">'+passages.join('')+'</div>';
    const count = Math.min(passages.length, shots.length);
    const rows = shots.slice(0,count).map((shot,i) => {
      const start = Math.floor(i * passages.length / count);
      const end = Math.floor((i+1) * passages.length / count);
      const text = '<div class="a-row-text" data-reveal style="--d:.12s">'+passages.slice(start,end).join('')+'</div>';
      const media = caseMedia(shot);
      const right = i % 2 === 1;
      return `<div class="a-row a-row--${right ? 'right' : 'left'}">${right ? text+media : media+text}</div>`;
    });
    return rows.join('')+caseGallery(shots.slice(count));
  }
  const storyPart = (title, text) => '<div class="case-passage"><h3>'+escape(title)+'</h3>'+para(text)+'</div>';
  function caseStory(route, project, details, shots) {
    const id = project.slug;
    if (details) {
      const stats = details.numbers.length ? '<div class="case-section wrap">'+section('The numbers',statList(details.numbers),'numbers')+'</div>' : '';
      const sections = details.sections.map(([title,text]) => storyPart(title,text));
      const more = id === 'moonshine' ? '<p class="case-reading wrap">'+link(route,'projects/moonshine-website/','Read the Moonshine website project','text-link')+'</p>' : '';
      return stats+'<section id="case-story"><h2 class="case-section-title wrap">'+(id === 'audrey' ? 'What it took' : 'What we did')+'</h2>'+
        illustratedStory(sections,shots)+'</section>'+more;
    }
    if (id === 'beastwang') {
      const passages = [
        storyPart('Building the audience','Nico started Beastwang in Leicester in 2012. Across more than 180 events, he booked emerging acts and headliners including Chase & Status, Shy FX, Stormzy and Sammy Virji.'),
        storyPart('The O2 Academy sell-out','The programme and promotion brought 3,000 people to a sold-out O2 Academy Leicester show and set the venue’s bar spend record.'),
        quote(copy.nik)
      ];
      return illustratedStory(passages, shots);
    }
    if (id === 'forbidden-forest') {
      return illustratedStory([
        storyPart('Programming the stage','Nico programmed a 5,000-capacity festival stage at Forbidden Forest. His work centred on the music programme for that stage across four editions.'),
        storyPart('Four editions','The stage sold out at all four editions. In 2018, the May programme included Shaun Dean and Ussy playing back to back. Beastwang returned as a stage partner that September.')
      ],shots);
    }
    const story = project.body || [];
    if (id === 'daal-bass' || !story.length) return caseGallery(shots);
    const opening = story.slice(0,2).map((t,i)=>`<p data-reveal${i ? ' style="--d:.1s"' : ''}>${escape(t)}</p>`).join('');
    const closing = story.length > 2 ? '<p class="a-statement wrap" data-reveal>'+escape(story.at(-1))+'</p>' : '';
    return '<div class="a-cols wrap">'+opening+'</div>'+illustratedStory(story.slice(2,-1).map(para),shots)+closing;
  }

  function project(route,id) {
    const project = entries.get(id), details = copy.cases[id];
    const name = project.title;
    const fullHeading = caseHeadings[id] || name;
    const lead = details?.intro || (id === 'daal-bass' ? copy.about.story.at(-1) : project.intro);
    const hero = casePhotos[id];
    const logoHero = !hero && !project.cover;
    const source = hero ? url(route,'media/'+hero[0]) : logoHero ? projectMark(route,project) : photo(route,project.cover);
    const outlets = pressEntries(route,casePress[id] || []);
    if (id === 'forbidden-forest') outlets.push({href:'https://www.skiddle.com/news/all/Forbidden-Forest-review/38557/',mark:'<span class="case-review"><strong>Skiddle</strong><span>Read the May 2018 review</span></span>' });
    const pressBlock = outlets.length ? `<section id="press" class="a-intro-press" aria-labelledby="press-heading"><h2 id="press-heading">In the press</h2>
      <div class="case-outlets">${outlets.map(item=>`<a class="press-item" href="${escape(item.href)}">${item.mark}</a>`).join('')}</div></section>` : '';
    const context = fullHeading.includes(': ') ? '<p class="case-context">'+escape(fullHeading.split(': ')[1])+'</p>' : '';
    return `<div class="work-case a">
      <nav class="a-crumbs" aria-label="Breadcrumb">${link(route,'','Triple Down')}<span aria-hidden="true">&gt;</span>${link(route,'work/','Work')}<span aria-hidden="true">&gt;</span><span aria-current="page">${escape(name)}</span></nav>
      <header class="a-hero${logoHero ? ' case-logo-hero' : ''}" data-progress="pass"><div class="a-hero-media">${image(source,hero?.[1] || (logoHero ? name+' logo' : name),'fetchpriority="high" class="a-hero-img"')}</div>
        <div class="a-hero-text"><p class="a-eyebrow">${escape(details?.meta || group(id))}</p><h1 class="a-title" aria-label="${escape(fullHeading)}"><span>${escape(name)}</span></h1></div></header>
      <div class="a-intro${pressBlock ? ' a-intro-with-press' : ''} wrap"><div class="case-lead">${context}<p class="a-lede" data-reveal>${escape(lead)}</p></div>${pressBlock}</div>
      <article class="a-body">${caseStory(route,project,details,caseImages(route,project))}</article>
      ${printedWork[id] ? '<div class="case-archive wrap">'+archive(route,id)+'</div>' : ''}
      ${caseLinks(route,id)}
      <section class="a-cta" data-progress="enter"><div class="a-cta-inner wrap"><h2>${escape(details?.cta || 'Tell me about your venue or project.')}</h2><a class="btn" href="${url(route,'contact/')}">Work with me<span class="arrow" aria-hidden="true">→</span></a></div></section>
      <p class="a-allwork wrap"><a href="${url(route,'work/')}"><span aria-hidden="true">←</span> All work</a></p></div>`;
  }
  function places(route) {
    const p=copy.places;
    return wrap(heading('Events & place activation, Leicester & East Midlands',p.intro,'Places')+image(url(route,'media/places-courtyard.jpg'),'A daytime view of the full Merchants Yard courtyard from the terrace','class="wide-photo"')+
      section('What I do for places',rows(p.services))+section('In practice',statList(p.proof),'proof-figures')+quote(copy.vijay)+section('Who this is for',para(p.audience))+cta(route,'Tell me about your site or scheme.','Talk to Nico'));
  }
  function about(route) {
    const a=copy.about;
    return wrap('<div class="founder-profile">'+heading('Nico Singh, founder of Triple Down Group, Leicester',a.intro[0])+image(url(route,'media/nico.jpg'),'Nico Singh, founder of Triple Down')+'</div>'+prose(para(a.intro[1])+'<p><a class="text-link" href="'+escape(config.founderLinkedIn)+'">Nico Singh on LinkedIn</a></p>'+section('Nico Singh, Founder',a.story.map(para).join(''))+quote([a.pull,'Nico Singh, Homegrown, August 2026'])+para(a.experience)+para(a.ending)+'<div id="proof-figures">'+statList(a.stats)+'</div>'+quote(copy.nikFull,url(route,'media/nik-sharpe.png'))+section('Safety, licensing and the night-time economy',para(a.safety)+quote(copy.vijay))+section('Roots in Leicester',para(a.roots)+'<p data-proof-row>'+figureText(a.impact)+'</p>'))+section("Brands I've built",logos(route,['beastwang','wang-records','doppler','daal-bass','audrey']))+cta(route,'Tell me about your venue or project.'));
  }
  function service(route,header,body,closing) {
    const key=route.split('/')[1], d=copy.services[key];
    const serviceImage={'brand-positioning':'audrey-cover.webp','programming-experience':'merchants-yard-dj.jpg','growth-revenue-strategy':'moonshine-room.jpg','venue-space-development':'doppler-cover.webp','community-expansion':'daal-bass-aisle.jpg'}[key];
    const special=route.includes('venue-space')?quote(copy.vijay):route.includes('programming-experience')?'<details class="faq"><summary>Do you just plan it, or are you there on the night?</summary><p>We\'re there. On event days we\'re on site, managing the details, working with the staff and feeding back on what needs to change.</p></details>':'';
    return wrap(header.replace('</h1>','</h1>'+serviceProof(d.proof))+image(shared(route,serviceImage),({'brand-positioning':'Audrey interior','programming-experience':'DJ at Merchants Yard','growth-revenue-strategy':'Guests at Moonshine','venue-space-development':'Doppler venue','community-expansion':'Aisle by Aisle performance'})[key],'class="wide-photo service-photo" loading="lazy"')+prose(body+special)+section('See it in action',cards(route,d.links),'in-action')+audienceLinks(route)+prose(closing));
  }
  function contact(route,privacy) {
    const c=copy.contact;
    function select(name,label,choices,required=false) {
      return '<div class="field"><label for="'+name+'">'+escape(label)+(required?' *':'')+'</label><select id="'+name+'" name="'+name+'"'+(required?' required':'')+' aria-describedby="'+name+'-error"><option value="">Select an option</option>'+choices.map(v=>'<option>'+escape(v)+'</option>').join('')+'</select><p class="field-error" id="'+name+'-error"></p></div>';
    }
    function part(name,inner) {return '<fieldset class="contact-part"><legend>'+name+'</legend>'+inner+'</fieldset>';}
    const services=c.services.map(s=>{
      const index=serviceNames.indexOf(s),href=index<0?'how-i-work/#venue-audit':servicePaths[index];
      return '<div class="help-choice"><label><input type="checkbox" name="services" value="'+escape(s)+'">'+escape(s)+'</label><a href="'+url(route,href)+'" target="_blank" rel="noopener" aria-label="Read about '+escape(s)+' (new tab)">Details</a></div>';
    }).join('');
    return wrap(heading('Contact Triple Down Group',c.intro)+ '<div class="contact-layout"><div class="contact-details"><p>Prefer email?</p><a class="email" href="mailto:'+config.enquiryEmail+'">'+config.enquiryEmail+'</a><p>'+escape(search.address)+'</p><div class="agency-contact-links">'+contactChannels()+'</div></div><form id="enquiry" class="enquiry-form" method="post" novalidate data-endpoint="'+escape(config.formEndpoint)+'"><div class="error-summary" id="form-errors" role="alert" tabindex="-1" hidden></div>'+
      part('About you',field(route,'name','Name',{required:true,autocomplete:'name'})+field(route,'email','Email',{required:true,type:'email',autocomplete:'email'})+field(route,'phone','Phone',{type:'tel',autocomplete:'tel'}))+
      part('About the business',field(route,'business','Business or venue name',{required:true,autocomplete:'organization'})+field(route,'profile','Website or Instagram')+select('businessType','What kind of business is it?',c.types,true)+select('stage','Where are you at?',c.stages,true))+
      part('Where do you need help?',services)+part('The detail','<div class="field"><label for="message">Tell me what\'s going on *</label><textarea id="message" name="message" required rows="6" aria-describedby="message-error"></textarea><p class="field-error" id="message-error"></p></div>'+select('timing','When do you want to start?',c.timing)+select('budget','Budget',c.budget)+select('referral','How did you hear about us?',search.referrals))+
      '<div class="form-trap" aria-hidden="true"><label>Leave empty<input name="website_confirm" tabindex="-1" autocomplete="off"></label></div>'+privacy+(config.formEndpoint?'':'<p>Sending opens your email app with your enquiry addressed to Nico.</p>')+'<button class="primary-button" type="submit" disabled>Send to Nico</button><p class="form-status" role="status"></p><noscript>Please email Nico directly.</noscript></form></div>');
  }
  function contactChannels() {
    const links = [];
    if (config.publicPhone) {
      links.push('<a href="tel:' + escape(config.publicPhone) + '">' + escape(config.publicPhoneDisplay || config.publicPhone) + '</a>');
    }
    const instagram = config.socialLinks.instagram;
    if (instagram) {
      const handle = new URL(instagram).pathname.split('/').filter(Boolean)[0];
      links.push('<a href="' + escape(instagram) + '">Instagram @' + escape(handle) + '</a>');
    }
    return links.join('');
  }
  function ownerFaq() {
    return section('Questions venue owners ask',search.faq.map(([q,a])=>'<details class="faq"><summary>'+escape(q)+'</summary>'+para(a)+'</details>').join(''),'owner-questions');
  }
  function audienceLinks(route) {
    return section('Marketing for your venue',Object.entries(search.audiences).map(([target,d])=>link(route,target,d.heading,'text-link')).join(' '),'venue-marketing');
  }
  function caseLinks(route,id) {
    const nightlife=['beastwang','forbidden-forest','doppler','daal-bass','at-one','wang-records'].includes(id);
    const group=nightlife?'nightlife-events-marketing-leicester/':'hospitality-marketing-leicester/';
    const index=nightlife?0:1;
    const links = [[group,search.audiences[group].heading], [servicePaths[index],serviceNames[index]]];
    if (id === 'merchants-yard') links.push(['nightlife-events-marketing-leicester/','Nightlife and events marketing']);
    return `<section class="a-related wrap" data-reveal><h2 class="a-mixed"><span class="h-serif">Related</span> <span class="h-display">services</span></h2>
      <div class="a-pills">${links.map(([href,text])=>`<a class="a-pill" href="${url(route,href)}">${escape(text)}<span class="arrow" aria-hidden="true">→</span></a>`).join('')}</div></section>`;
  }
  function audiencePage(route) {
    const d=search.audiences[route];
    return wrap(heading(d.heading,d.intro)+prose(d.sections.map(([h,p])=>section(h,para(p))).join('')+quote(copy[d.quote]))+
      section('See the work',cards(route,d.cases))+section('Services',d.services.map(i=>link(route,servicePaths[i],serviceNames[i],'text-link')).join(' '))+ownerFaq()+cta(route,'Tell Nico about your venue.'));
  }
  function notesPage(route) {
    return wrap(heading('Notes from the room','Quarterly writing from Nico Singh on the people, programmes and decisions behind Leicester venues.')+
      section('Quarterly editions',para('The first edition will appear here when it is published.')+'<a class="text-link" href="#notes">Request the next edition</a>'));
  }
  return {ownerFaq,audiencePage,audienceLinks,notesPage,contactChannels,serviceProof,cards,home,work,project,places,about,service,contact,newsletter,ways,wrap,prose,heading,para,section,ids:[...clients,...brands,...earlier]};
}
