// Makes safe fixes only: spacing, repeated paragraphs, summaries and the main topic. Never changes facts, names, dates or amounts.
import { read, save, log, notice, safe } from './lib.mjs';
import { suggest, used } from '../src/seo.mjs';
const c = read('site.config.json'), stories = read('content/stories.json'), past = read('content/fixes.json'), saved = read('content/keywords.json'), done = [];
const set = (s, field, value, why) => { const old = s[field] ?? null; if (JSON.stringify(old) === JSON.stringify(value) || s.keep?.includes(field)) return; done.push({ at: new Date().toISOString(), slug: s.slug, title: s.title, field, old, new: value, why }); s[field] = value; };
const tidy = t => t.replace(/\s+/g, ' ').trim(), cut = t => t.length <= 160 ? t : t.slice(0, 157).replace(/\s+\S*$/, '').replace(/[,;:]$/, '') + '…';
if (c.autoFix) for (const s of stories) {
  for (const f of ['title', 'summary', 'person']) if (s[f]) set(s, f, tidy(s[f]), 'Removed extra spaces');
  const seen = new Set(); set(s, 'body', (s.body || []).map(tidy).filter(p => p && (p.length < 40 || (!seen.has(p) && seen.add(p)))), 'Removed repeated or empty paragraphs');
  if (!s.summary && s.body[0]) set(s, 'summary', cut(s.body[0]), 'Added a missing summary from the first paragraph');
  else if (s.summary?.length > 165) set(s, 'summary', cut(s.summary), 'Shortened the summary');
  if (c.autoTopic && !s.keywords?.main) {
    const text = s.title + '. ' + s.body.join('\n'), all = suggest(text, saved, 12).filter(k => used(k.phrase, text)), taken = stories.map(o => o.keywords?.main?.toLowerCase());
    const main = all.find(k => used(k.phrase, s.title) && used(k.phrase, s.body.join(' ')) && !taken.includes(k.phrase.toLowerCase()));
    if (main) set(s, 'keywords', { main: main.phrase, related: all.filter(k => k !== main).slice(0, 5).map(k => k.phrase) }, 'Chose a main topic from words already in the story');
  }
}
if (done.length) { save('content/stories.json', stories); save('content/fixes.json', [...done.reverse(), ...past].slice(0, 200)); notice(`${done.length} automatic fix(es)`, done.slice(0, 15).map(d => `${safe(d.title)}: ${d.why}. You can undo it in the SEO tab.`)); }
log('Automatic fixes', true, c.autoFix ? `${done.length} fix(es) made.` : 'Turned off in Settings.'); console.log(`${done.length} fix(es).`);
