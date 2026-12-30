// Reads the feeds in site.config.json and adds matching news to content/inbox.json. Publishes nothing.
import crypto from 'node:crypto';
import { suggest } from '../src/seo.mjs';
import { read, save, parseFeed, cleanLink, plain, kind, log, notice, safe } from './lib.mjs';
const c = read('site.config.json'), inbox = read('content/inbox.json'), stories = read('content/stories.json');
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const links = new Set([...inbox.map(i => i.link), ...stories.map(s => s.source)]), titles = new Set([...inbox, ...stories].map(i => norm(i.title)));
const saved = read('content/keywords.json');
const words = c.watch.map(norm), oldest = new Date(Date.now() - 45 * 864e5).toISOString().slice(0, 10);
const fresh = []; let failed = 0;
// GDELT is a free, open index of world news. It needs no account.
const search = c.newsSearch && c.watch.length ? [`${process.env.NEWS_SEARCH_URL || 'https://api.gdeltproject.org/api/v2/doc/doc'}?${new URLSearchParams({ query: c.watch.length > 1 ? `(${c.watch.map(w => `"${w}"`).join(' OR ')})` : `"${c.watch[0]}"`, mode: 'artlist', format: 'json', maxrecords: '50', timespan: '7d', sort: 'datedesc' })}`] : [];
const sources = [...search, ...c.feeds];
if (!sources.length) console.log('News search is off and there are no feeds.');
const parseSearch = t => (JSON.parse(t).articles || []).map(a => ({ title: plain(a.title), link: cleanLink(a.url), text: 'The article mentions your institution.', date: String(a.seendate || '').replace(/^(\d{4})(\d\d)(\d\d).*/, '$1-$2-$3'), found: true })).filter(i => i.title && i.link);
for (const f of sources) {
  try {
    const r = await fetch(f, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'AlumniNewsReader/1.0' } });
    if (!r.ok) throw new Error('answered ' + r.status);
    const body = await r.text();
    for (const { found, ...i } of search.includes(f) ? parseSearch(body) : parseFeed(body)) {
      const all = norm(i.title + ' ' + i.text);
      if (!(found || words.some(w => all.includes(w))) || links.has(i.link) || titles.has(norm(i.title)) || (i.date && i.date < oldest)) continue;
      links.add(i.link); titles.add(norm(i.title));
      fresh.push({ id: crypto.createHash('sha256').update(i.link).digest('hex').slice(0, 8), status: 'waiting', foundAt: new Date().toISOString(), suggest: suggest(i.title + '. ' + i.text, saved, 6).map(k => k.phrase), kind: kind(i.title), ...i });
    }
  } catch (x) { failed++; console.log(`Could not read a feed (${new URL(f).hostname}): ${x.message}`); }
}
const add = fresh.slice(0, 20);
save('content/inbox.json', [...inbox, ...add]);
if (add.length) notice(`${add.length} news item(s) to approve`, add.map(i => `${i.kind}: ${safe(i.title)}. Source: ${i.link}${i.suggest.length ? `. Suggested topics: ${i.suggest.map(safe).join(', ')}` : ''}`));
log('Find news', failed === 0, failed ? `${failed} of ${sources.length} source(s) did not answer. ${add.length} new item(s).` : `${add.length} new item(s) from ${sources.length} source(s).`);
console.log(`${add.length} new item(s) waiting for approval.`);
if (failed && failed === sources.length) process.exitCode = 1;
