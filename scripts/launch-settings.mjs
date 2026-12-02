import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const project = fileURLToPath(new URL('../', import.meta.url));

export function configureLaunch(directory) {
  const privateFile = path.join(project, '.env.december-launch.json');
  const supplied = fs.existsSync(privateFile) ? JSON.parse(fs.readFileSync(privateFile,'utf8')) : {};
  const settings = JSON.parse(fs.readFileSync(path.join(project,'src/site-config.json'),'utf8'));
  const configuration = {
    contact: process.env.TDG_CONTACT_WEBHOOK || supplied.contact || '',
    quiz: process.env.TDG_QUIZ_WEBHOOK || supplied.quiz || '',
    measurementId: settings.ga4MeasurementId
  };
  for (const name of ['contact','quiz']) {
    let target;
    try { target = new URL(configuration[name]); } catch {
      throw new Error('The production export needs the supplied '+name+' webhook. The preview build runs without it.');
    }
    if (target.protocol !== 'https:' || !/^hook[.]([a-z0-9-]+[.])?make[.]com$/.test(target.hostname))
      throw new Error('Check the supplied '+name+' Make URL.');
  }
  fs.writeFileSync(path.join(directory,'launch-config.js'),'window.tdgLaunch = '+JSON.stringify(configuration)+';\n',{mode:0o600});
}
