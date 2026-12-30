// Checks every built page. Errors stop the site from going live; warnings do not.
import fs from 'node:fs';
import { read, save, log, notice } from './lib.mjs';
import { liveProblems } from '../src/rules.mjs';
const errors = [], warns = [], seen = { title: {}, description: {} };
const files = fs.readdirSync('dist').filter(f => f.endsWith('.html') && f !== 'admin.html');
const config = read('site.config.json');
if (!config.demo) errors.push(...liveProblems({ config, stories: read('content/stories.json'), funds: read('content/funds.json'), events: read('content/events.json'), authors: read('content/authors.json'), tests: read('content/tests.json') }));
for (const f of files) {
  const h = fs.readFileSync('dist/' + f, 'utf8'), g = r => (h.match(r) || [])[1];
  const title = g(/<title>(.*?)<\/title>/), description = g(/<meta name="description" content="(.*?)"/);
  for (const [k, v, max] of [['title', title, 70], ['description', description, 165]]) {
    if (!v) errors.push(`${f}: no ${k}`);
    else { if (seen[k][v]) errors.push(`${f}: same ${k} as ${seen[k][v]}`); seen[k][v] = f; if (v.length > max) warns.push(`${f}: ${k} is long (${v.length})`); }
  }
  if ((h.match(/<h1[\s>]/g) || []).length !== 1) errors.push(`${f}: needs exactly one main heading`);
  if (!/rel="canonical"/.test(h)) errors.push(`${f}: no canonical address`);
  for (const m of h.matchAll(/<img (?![^>]*alt=)/g)) errors.push(`${f}: a picture has no alt text`);
  for (const m of h.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) try { JSON.parse(m[1]); } catch { errors.push(`${f}: broken schema`); }
  for (const [, l] of h.matchAll(/(?:href|src)="([^"#?:]+)(?:[?#][^":]*)?"/g)) if (!fs.existsSync('dist/' + l)) errors.push(`${f}: broken link to ${l}`);
}
warns.forEach(w => console.log('Warning: ' + w)); errors.forEach(x => console.error('Error: ' + x));
console.log(`Checked ${files.length} pages: ${errors.length} error(s), ${warns.length} warning(s).`);
const report = read('content/seo-report.json'), last = read('content/agent-log.json').score;
log('SEO check', !errors.length, errors.length ? errors.slice(0, 3).join(' ') : `Score ${report.score} of 100 on ${report.pages.length} pages.`);
if (errors.length) { notice('The site was not updated', errors.slice(0, 10)); process.exitCode = 1; }
else if (last !== undefined && last - report.score >= 5) notice(`SEO score fell from ${last} to ${report.score}`, report.pages.filter(p => p.score < 80).slice(0, 10).map(p => `${p.title}: ${p.score}. ${p.checks.filter(k => k.ok === false).map(k => k.note).slice(0, 2).join(' ')}`));
save('content/agent-log.json', { ...read('content/agent-log.json'), score: report.score });
