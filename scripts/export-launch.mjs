import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {productionURL, robots} from './search-pages.mjs';
import {configureLaunch} from './launch-settings.mjs';

const project = fileURLToPath(new URL('../', import.meta.url));
const input = path.join(project,'dist/v2');
const destination = process.argv[2] && path.resolve(process.argv[2]);
if (!destination || fs.existsSync(destination)) throw new Error('Supply a new output path for the launch export.');
const settings = JSON.parse(fs.readFileSync(path.join(project,'src/site-config.json'),'utf8'));
const previewHome = new URL(settings.previewBase,settings.previewOrigin);
const sharedHome = new URL('../assets/',previewHome);
const staging = fs.mkdtempSync(path.join(path.dirname(destination),'.orbit-export-'));

function attribute(tag,name) {
  return tag.match(new RegExp('\\b'+name+'\\s*=\\s*(["\'])(.*?)\\1','i'))?.[2];
}
function refreshPath(html) {
  const tag = html.match(/<meta\b[^>]*>/gi)?.find(tag=>attribute(tag,'http-equiv')?.toLowerCase()==='refresh');
  return tag && attribute(tag,'content')?.match(/^\s*0\s*;\s*url\s*=\s*(.*)$/i)?.[1];
}
function convertReferences(text, depth) {
  // Shared assets sit above v2 on Pages, and inside the site on the production host.
  return text.replaceAll(sharedHome.href,productionURL('assets/'))
    .replaceAll(previewHome.href,productionURL(''))
    .replaceAll(sharedHome.pathname,'/assets/')
    .replaceAll(previewHome.pathname,'/')
    .replace(/(?:\.\.\/)+assets\//g, ref => ref==='../'.repeat(depth+1)+'assets/' ? ref.slice(3) || 'assets/' : ref);
}
function indexing(html,allow) {
  const tags=/<meta\b[^>]*>/gi;
  const value=allow?'index,follow':'noindex,nofollow';
  const replacement='<meta name="robots" content="'+value+'">';
  if ([...html.matchAll(tags)].some(([tag])=>attribute(tag,'name')?.toLowerCase()==='robots')) {
    return html.replace(tags,tag=>attribute(tag,'name')?.toLowerCase()==='robots'?replacement:tag);
  }
  return html.replace('</head>',replacement+'</head>');
}
try {
  // Clone unchanged media on compatible volumes; Node falls back to copying elsewhere.
  const copy = {recursive:true,mode:fs.constants.COPYFILE_FICLONE};
  fs.cpSync(input,staging,copy);
  fs.cpSync(path.join(project,'dist/assets'),path.join(staging,'assets'),copy);
  configureLaunch(staging);
  const redirects = ['https://tripledown.group/* https://www.tripledown.group/:splat 301!'];
  const oldSite = {home:'', beastwang:'work/beastwang/', audrey:'work/audrey/', 'wang-records':'work/wang-records/',
    sophy:'work/sophy/', 'at-one':'work/at-one/', doppler:'work/doppler/', daalandbassagcm:'work/daal-and-bass/'};
  for (const [oldPath,newPath] of Object.entries(oldSite)) redirects.push('/'+oldPath+' /'+newPath+' 301!');
  function convert(directory) {
    const route=path.relative(staging,directory).split(path.sep).join('/');
    const depth=route?route.split('/').length:0;
    for (const entry of fs.readdirSync(directory,{withFileTypes:true})) {
      const file=path.join(directory,entry.name);
      if (entry.isDirectory()) {convert(file);continue;}
      if (!/\.(css|js|html)$/.test(entry.name)) continue;
      let text=convertReferences(fs.readFileSync(file,'utf8'),depth);
      if (entry.name==='index.html') {
        const redirect=refreshPath(text);
        if (redirect) {
          const target=new URL(redirect,productionURL(route+'/'));
          if (target.origin!==new URL(productionURL('')).origin) throw new Error('Unexpected cross-site alias: '+route);
          redirects.push('/'+route+'/ '+target.pathname+' 301!');
        }
        text=indexing(text,!redirect && route!=='404' && route!=='contact/thanks' && !route.startsWith('thanks/'));
        if (!route) {
          for (const [name,value] of [['google-site-verification',settings.googleSiteVerification],['msvalidate.01',settings.bingSiteVerification]]) {
            if (value && !text.includes('name="'+name+'"')) text=text.replace('</head>','<meta name="'+name+'" content="'+value+'"></head>');
          }
        }
      }
      fs.writeFileSync(file,text);
    }
  }
  convert(staging);
  const notFound=convertReferences(fs.readFileSync(path.join(project,'dist/404.html'),'utf8'),0);
  fs.writeFileSync(path.join(staging,'404.html'),indexing(notFound,false));
  fs.writeFileSync(path.join(staging,'robots.txt'),robots);
  fs.writeFileSync(path.join(staging,'_redirects'),redirects.join('\n')+'\n');
  fs.renameSync(staging,destination);
} catch (error) {
  fs.rmSync(staging,{recursive:true,force:true});
  throw error;
}
