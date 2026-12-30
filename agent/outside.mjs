// Once a day: compares each story with its source, and scores the other websites chosen in Settings (one public page each).
import { read, save, log, notice, safe, plain, hoursSince } from './lib.mjs';
import { facts, check, overlap } from '../src/seo.mjs';
const c = read('site.config.json'), st = read('content/search-status.json'), old = read('content/compare.json'), ua = { 'user-agent': 'AlumniSiteCheck/1.0' }; let bad = 0;
const get = async u => { const r = await fetch(u, { headers: ua, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error('answered ' + r.status); return r.text(); };
const allowed = async u => { try { const x = new URL(u), t = await get(x.origin + '/robots.txt'); const all = t.split(/user-agent:/i).filter(b => /^\s*\*/.test(b)).join('\n'); return ![...all.matchAll(/^\s*disallow:\s*(\S+)/gim)].some(m => x.pathname.startsWith(m[1].replace(/\*.*$/, ''))); } catch { return true; } };
for (const s of read('content/stories.json').filter(s => /^https:/.test(s.source || '') && !s.sample)) {
  const id = 'story-' + s.slug, sum = s.body.join('\n').length; if (st[id]?.compared === sum) continue;
  try { if (!await allowed(s.source)) continue; const v = overlap(s.body.join('\n'), plain((await get(s.source)).replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' '))); st[id] = { ...st[id], compared: sum, copied: Math.round(v * 100) / 100 }; if (v > .3) notice('A story is too close to its source', [`${safe(s.title)}: ${Math.round(v * 100)}% of its phrases also appear in the source. It is kept out of search until you rewrite it.`]); } catch { bad++; }
}
save('content/search-status.json', st);
if (!old.at || hoursSince(old.at) > 20 || JSON.stringify(old.sites.map(s => s.url)) !== JSON.stringify(c.competitors)) {
  const sites = []; for (const url of c.competitors.slice(0, 5)) try { if (!await allowed(url)) { sites.push({ url, error: 'This site asks automatic tools not to read the page.' }); continue; } const f = facts(await get(url)), r = check(f); sites.push({ url, title: f.title, words: f.count, score: r.score, groups: r.groups, fails: r.list.filter(k => k.ok === false).map(k => k.note) }); } catch (x) { sites.push({ url, error: `Could not read it: ${x.message}` }); bad++; }
  save('content/compare.json', { at: new Date().toISOString(), sites });
}
log('Outside checks', !bad, bad ? `${bad} page(s) could not be read.` : 'Sources and other sites checked.');
