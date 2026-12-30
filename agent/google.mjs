// Offers the sitemap to Google, checks which pages are listed, and saves real searches as keywords. Needs GOOGLE_SERVICE_KEY.
import crypto from 'node:crypto';
import { read, save, siteUrl, log, notice, hoursSince } from './lib.mjs';
const c = read('site.config.json'), step = 'Google status', base = siteUrl(c), prop = encodeURIComponent(c.searchProperty || base);
if (c.demo) { log(step, true, 'Off in demo mode.'); process.exit(0); }
if (!process.env.GOOGLE_SERVICE_KEY) { log(step, true, 'Not connected yet.'); process.exit(0); }
try {
  const k = JSON.parse(process.env.GOOGLE_SERVICE_KEY), b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  const head = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: k.client_email, scope: 'https://www.googleapis.com/auth/webmasters', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3000 })}`;
  const jwt = `${head}.${crypto.sign('RSA-SHA256', Buffer.from(head), k.private_key).toString('base64url')}`;
  const t = await (await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) })).json();
  if (!t.access_token) throw new Error('Google did not accept the service key.');
  const call = async (u, o = {}) => { const r = await fetch(u, { method: o.body ? 'POST' : 'GET', ...o, headers: { authorization: 'Bearer ' + t.access_token, 'content-type': 'application/json' } }); if (!r.ok) throw new Error(`Google answered ${r.status}. Check that the service account can use this Search Console property.`); return r.status === 204 ? {} : r.json().catch(() => ({})); };
  await call(`https://www.googleapis.com/webmasters/v3/sites/${prop}/sitemaps/${encodeURIComponent(base + 'sitemap.xml')}`, { method: 'PUT' });
  const st = read('content/search-status.json'), pages = read('content/seo-report.json').pages.filter(p => !p.held), on = [], off = [];
  const due = pages.filter(p => { const s = st[p.file.replace('.html', '')]; return !s?.checked || hoursSince(s.checked) > (s.google === 'indexed' ? 168 : 20); }).slice(0, 200);
  for (const p of due) {
    const r = (await call('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', { body: JSON.stringify({ inspectionUrl: p.url, siteUrl: c.searchProperty || base }) })).inspectionResult?.indexStatusResult || {};
    const id = p.file.replace('.html', ''), old = st[id] || {}, google = r.verdict === 'PASS' ? 'indexed' : r.lastCrawlTime ? 'crawled' : 'not indexed';
    if (google === 'indexed' && old.google !== 'indexed') on.push(p); if (google !== 'indexed' && old.google === 'indexed') off.push(p);
    st[id] = { ...old, google, reason: r.coverageState || '', crawled: r.lastCrawlTime || '', checked: new Date().toISOString() };
  }
  save('content/search-status.json', st);
  if (on.length) notice(`Now on Google: ${on.length} page(s)`, on.map(p => `${p.title}: ${p.url}`));
  if (off.length) notice(`No longer on Google: ${off.length} page(s)`, off.map(p => `${p.title}: ${p.url}`));
  const day = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
  const q = (await call(`https://www.googleapis.com/webmasters/v3/sites/${prop}/searchAnalytics/query`, { body: JSON.stringify({ startDate: day(30), endDate: day(2), dimensions: ['query'], rowLimit: 200 }) })).rows || [];
  const words = read('content/keywords.json').filter(x => x.source !== 'google');
  save('content/keywords.json', [...words, ...q.filter(x => !words.some(w => w.phrase === x.keys[0])).map(x => ({ phrase: x.keys[0], source: 'google', impressions: x.impressions, clicks: x.clicks, position: Math.round(x.position * 10) / 10 }))]);
  log(step, true, `${Object.values(st).filter(s => s.google === 'indexed').length} of ${pages.length} page(s) listed. ${q.length} search(es) saved.`);
} catch (x) { log(step, false, x.message); console.error(x.message); process.exitCode = 1; }
