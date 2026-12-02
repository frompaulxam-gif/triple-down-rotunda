const origin = 'https://www.tripledown.group';
export const productionURL = route => new URL('/' + route, origin).href;
export const isArticle = route => /^work\/[^/]+\/$/.test(route) || route === 'projects/moonshine-website/';

export function searchMetadata(route, search, coverage, names, paths) {
  if (search.meta[route]) {
    const [title, description] = search.meta[route];
    return {title, description};
  }
  const index = paths.indexOf(route);
  if (index !== -1) {
    return {title: names[index] + ' for Bars & Venues, Leicester | Triple Down',
      description: coverage[route.split('/')[1]].proof};
  }
}

function readable(html) {
  return html.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"')
    .replace(/&#(?:39|x27);|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
}
export function pageSchema(route, html, title, description, config) {
  const home = productionURL('');
  const org = {'@type':['Organization','LocalBusiness'],'@id':home+'#agency',name:'Triple Down Group',
    url:home, email:config.enquiryEmail, logo:productionURL('assets/triple-down.svg'),
    address:{'@type':'PostalAddress',streetAddress:'84 High Street, 3rd Floor',addressLocality:'Leicester',postalCode:'LE1 5YP',addressCountry:'GB'},
    areaServed:['Leicester','East Midlands']};
  if (config.publicPhone) org.telephone = config.publicPhone;
  const profiles = Object.values(config.socialLinks);
  if (profiles.length) org.sameAs = profiles;
  const graph = [org];
  if (route === 'about/') graph.push({'@type':'Person','@id':home+'about/#nico',name:'Nico Singh',
    jobTitle:'Founder',sameAs:[config.founderLinkedIn],worksFor:{'@id':org['@id']},url:productionURL(route),image:productionURL('media/nico.jpg')});
  if (isArticle(route)) graph.push({'@type':'Article','@id':productionURL(route)+'#story',headline:readable(html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)?.[1] || title),
    description,mainEntityOfPage:productionURL(route),author:{'@id':home+'about/#nico'},publisher:{'@id':org['@id']}});
  const questions = [...html.matchAll(/<details\b[^>]*class="faq"[^>]*>\s*<summary>([\s\S]*?)<\/summary>([\s\S]*?)<\/details>/g)]
    .map(([,question,answer])=>({'@type':'Question',name:readable(question),acceptedAnswer:{'@type':'Answer',text:readable(answer)}}));
  if (questions.length) graph.push({'@type':'FAQPage','@id':productionURL(route)+'#questions',mainEntity:questions});
  return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
}
export function sitemap(routes) {
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    routes.map(route=>'  <url><loc>'+productionURL(route)+'</loc></url>').join('\n')+'\n</urlset>\n';
}
export const robots = 'User-agent: *\nAllow: /\n\nSitemap: '+productionURL('sitemap.xml')+'\n';

