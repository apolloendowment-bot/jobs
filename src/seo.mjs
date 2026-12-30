// The 30-point check. Shared by the website builder, the agent and the admin page.
const STOP = new Set('about above after again against also among another because been before being below between both came come could does doing down during each every from further have having here himself herself into itself just like made make many more most much must only other over same should some such than that their them then there these they this those through under until upon very want well were what when where which while whom whose will with within without would your yours will years year read link the and for are was has had his her its our out who how why can not but all any new now one two you she him may per via'.split(' '));
export const words = t => String(t || '').toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu) || [];
const untag = h => h.replace(/<([s]cript|style|svg|form|noscript)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();
export function facts(html) {
  const tags = [...html.replace(/<\!--[\s\S]*?-->/g, '').replace(/(<([s]cript|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1').matchAll(/<([a-z][a-z0-9]*)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)].map(m => ({ t: m[1].toLowerCase(), a: Object.fromEntries([...m[2].matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g)].map(x => [x[1].toLowerCase(), untag(x[2] ?? x[3] ?? x[4] ?? '')])) }));
  const meta = n => tags.find(x => x.t === 'meta' && (x.a.name || x.a.property || '').toLowerCase() === n)?.a.content || '';
  let badLd = 0; const ld = [];
  for (const m of html.matchAll(/<[s]cript\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) try { const j = JSON.parse(m[1]); for (const x of [j].flat()) ld.push(...(x['@graph'] || [x])); } catch { badLd++; }
  const main = (html.match(/<main\b[\s\S]*<\/main>/i) || html.match(/<body\b[\s\S]*<\/body>/i) || [html])[0], text = untag(main);
  return { title: untag((html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || ''), desc: meta('description'), robots: meta('robots'), viewport: meta('viewport'), lang: tags.find(x => x.t === 'html')?.a.lang || '', canonical: tags.find(x => x.t === 'link' && x.a.rel === 'canonical')?.a.href || '', og: ['og:title', 'og:description', 'og:image', 'og:url'].filter(k => !meta(k)), heads: tags.filter(x => /^h[1-6]$/.test(x.t)).map(x => +x.t[1]), twitter: meta('twitter:card'), paras: [...main.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)].map(m => untag(m[1])), imgs: tags.filter(x => x.t === 'img').length, noAlt: tags.filter(x => x.t === 'img' && !('alt' in x.a)).length, links: tags.filter(x => x.t === 'a' && x.a.href).map(x => x.a.href), ld, badLd, text, count: words(text).length, size: html.length };
}
const types = f => f.ld.flatMap(x => [x['@type']].flat());
export function repeated(text) {
  const w = words(text), n = {}; if (w.length < 60) return '';
  for (const x of w) if (x.length > 3 && !STOP.has(x) && !/^\d+$/.test(x)) n[x] = (n[x] || 0) + 1;
  const [k, c] = Object.entries(n).sort((a, b) => b[1] - a[1])[0] || ['', 0];
  return c >= 6 && c / w.length > .045 ? k : '';
}
const pieces = (t, n) => { const w = words(t), s = new Set(); for (let i = 0; i + n <= w.length; i++) s.add(w.slice(i, i + n).join(' ')); return s; };
// Share of the first text (0 to 1) that also appears, word for word, in the second.
export function overlap(a, b, n = 6) { const x = pieces(a, n), y = pieces(b, n); if (!x.size) return 0; let c = 0; for (const p of x) if (y.has(p)) c++; return c / x.size; }
export function phrases(text, max = 8) {
  const n = {}; for (const part of String(text).replace(/\S+-\S+/g, ',').split(/[.!?,;:\n()"“”]+/)) { const w = words(part); for (const size of [2, 3]) for (let i = 0; i + size <= w.length; i++) { const p = w.slice(i, i + size); if ([p[0], p[size - 1]].some(x => STOP.has(x) || x.length < 3 || /^\d+$/.test(x))) continue; const k = p.join(' '); n[k] = (n[k] || 0) + 1; } }
  const out = []; for (const [k, c] of Object.entries(n).sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)) { if (out.length >= max) break; if (!out.some(o => o.includes(k) || k.includes(o))) out.push(k); }
  return out;
}
export const LONG = 250, THIN = 100;
const len = (t, a, b) => t.length >= a && t.length <= b;
// x: { kind, titles, descs, broken, similar, listed, demo, copied }. Leave a value out when it cannot be known, as for another site.
export const GROUPS = { Technical: 25, Content: 25, 'On-page': 20, Indexing: 10, Trust: 10, Speed: 10 };
export function check(f, x = {}) {
  const T = types(f), art = f.ld.find(l => [l['@type']].flat().some(t => /Article|BlogPosting/.test(t))), faq = f.ld.filter(l => l['@type'] === 'FAQPage').flatMap(l => l.mainEntity || []);
  const story = x.kind === 'story', isArt = story || !!art, need = story ? LONG : x.kind === 'info' ? 50 : x.kind ? 60 : 150, n = x.count ?? f.count, rep = repeated(f.text), low = f.text.toLowerCase();
  const skip = f.heads.some((h, i) => i && h > f.heads[i - 1] + 1), count = (a, v) => a.filter(y => y === v).length, long = f.paras.filter(p => p.length > 60), h1 = f.heads.filter(h => h === 1).length;
  const list = [], add = (g, name, ok, note, critical) => list.push({ g, name, ok, note, critical: !!critical });
  add('Technical', 'Canonical address', /^https:\/\//.test(f.canonical), 'The canonical address is missing or is not https.');
  add('Technical', 'Schema is valid', f.ld.length > 0 && !f.badLd, f.badLd ? 'Some JSON-LD cannot be read.' : 'The page has no JSON-LD.');
  add('Technical', 'Article schema', isArt ? !!(art && art.headline && art.datePublished && art.author && art.image) : null, 'Article schema needs a headline, date, author and image.');
  add('Technical', 'Breadcrumb schema', x.kind === 'home' || !x.kind ? null : T.includes('BreadcrumbList'), 'Breadcrumb schema is missing.');
  add('Technical', 'FAQ matches the page', faq.length ? faq.every(q => low.includes(String(q.name).toLowerCase().trim())) : null, 'The FAQ schema has a question that readers cannot see.');
  add('Technical', 'Links work', x.broken ? !x.broken.length : null, `Broken: ${(x.broken || []).join(', ')}`, true);
  add('Technical', 'Page language', !!f.lang, 'The page language is not set.');
  add('Content', 'Enough content', n >= need, `The page has ${n} words. Our own target is ${need}. Add useful facts, not filler.`);
  add('Content', 'Not a thin page', story ? n >= THIN : null, `Under ${THIN} words, so the page is kept out of search.`, true);
  add('Content', 'Original in this site', x.similar === undefined ? null : !x.similar, `Much of this text is also in ${x.similar}.`, true);
  add('Content', 'Different from its source', x.copied === undefined ? null : !x.copied, 'Too much of this text matches its source. Rewrite it.', true);
  add('Content', 'Repeated keywords', !rep, `The word "${rep}" is used too often.`);
  add('Content', 'Repeated paragraphs', new Set(long).size === long.length, 'A paragraph appears twice.');
  add('On-page', 'Title length', len(f.title, 25, 65), `The title has ${f.title.length} characters. Aim for 25 to 65.`);
  add('On-page', 'Title is unique', x.titles ? count(x.titles, f.title) < 2 : null, 'Another page has the same title.');
  add('On-page', 'Description length', len(f.desc, 70, 165), `The description has ${f.desc.length} characters. Aim for 70 to 165.`);
  add('On-page', 'Description is unique', x.descs ? count(x.descs, f.desc) < 2 : null, 'Another page has the same description.');
  add('On-page', 'One main heading', h1 === 1, `The page has ${h1} main headings (H1).`);
  add('On-page', 'Heading order', !skip, 'A heading level is skipped.');
  add('On-page', 'Main topic is used', x.topic ? used(x.topic, f.title) && used(x.topic, f.text) : null, `The main topic "${x.topic}" is missing from the title or the text.`);
  add('On-page', 'Internal links', f.links.length >= 3, 'The page has fewer than three links.');
  add('Indexing', 'Search engines allowed', x.demo ? null : !/noindex/i.test(f.robots), 'This page tells search engines not to list it.');
  add('Indexing', 'In the sitemap', x.listed === undefined ? null : x.listed, 'The page is not in the sitemap.');
  add('Indexing', 'Listed on Google', x.google ? x.google === 'indexed' : null, 'Google has not listed this page yet.');
  add('Trust', 'Author or contact', isArt ? !!(art?.author && [art.author].flat()[0]?.name) : f.links.some(l => /about|contact|connect|privacy/i.test(l)), isArt ? 'No author is named.' : 'There is no link to an about, contact or privacy page.');
  add('Trust', 'Source link', story ? !!x.source : null, 'No public source is linked.');
  add('Trust', 'Social preview', !f.og.length && !!f.twitter, f.og.length ? `Missing: ${f.og.join(', ')}.` : 'The X card tag is missing.');
  add('Speed', 'Works on phones', /width=device-width/.test(f.viewport), 'The viewport tag is missing.');
  add('Speed', 'Page size', f.size < 300000, `The page code is ${Math.round(f.size / 1000)} KB.`);
  add('Speed', 'Image descriptions', f.imgs ? !f.noAlt : null, `${f.noAlt} picture(s) have no alt text.`);
  // A failed critical check caps the score, so a tidy page cannot hide a serious problem.
  return { score: list.some(k => k.critical && k.ok === false) ? Math.min(59, scoreOf(list)) : scoreOf(list), groups: groupsOf(list), list };
}
export function groupsOf(l) { const o = {}; for (const g of Object.keys(GROUPS)) { const a = l.filter(c => c.g === g && c.ok !== null); if (a.length) o[g] = Math.round(a.filter(c => c.ok).length / a.length * 100); } return o; }
export function scoreOf(l) { const o = groupsOf(l), t = Object.keys(o).reduce((s, g) => s + GROUPS[g], 0); return t ? Math.round(Object.entries(o).reduce((s, [g, v]) => s + v * GROUPS[g], 0) / t) : 0; }
// True when every important word of the topic is in the text.
const keys = p => words(p).filter(w => w.length > 1 && !STOP.has(w));
export function used(topic, text) { const t = new Set(words(text)), k = keys(topic); return k.length > 0 && k.every(w => t.has(w)); }
// Ranks saved keywords for one post, then adds phrases that the post already uses.
export function suggest(text, saved = [], max = 10) {
  const t = new Set(words(text)), out = [];
  for (const k of saved) { const a = keys(k.phrase); if (!a.length) continue; const hit = a.filter(w => t.has(w)).length / a.length; if (hit < .5 || (hit < 1 && a.length < 3)) continue; out.push({ phrase: k.phrase, why: hit === 1 ? 'fits this post' : 'related', from: k.source, shown: k.impressions || 0, rank: hit * 10 + Math.log10(1 + (k.impressions || 0)) }); }
  out.sort((a, b) => b.rank - a.rank);
  for (const p of phrases(text, 6)) if (!out.some(o => o.phrase.toLowerCase() === p)) out.push({ phrase: p, why: 'from the post', from: 'post', shown: 0, rank: 0 });
  return out.slice(0, max);
}
export const isQuestion = p => /^(who|what|when|where|why|how|which|can|is|are|does|do|will|should)\b/i.test(p) || /\?$/.test(p) || /(क्या|कैसे|कब|कहाँ|कहां|कौन|क्यों)/.test(p);
// Reads a pasted list, or a CSV from Search Console, Keyword Planner or a spreadsheet.
export function parseKeywords(text) {
  const row = l => { const sep = l.includes('\t') ? '\t' : ',', o = []; let c = '', q = false; for (const ch of l) { if (ch === '"') q = !q; else if (ch === sep && !q) { o.push(c); c = ''; } else c += ch; } o.push(c); return o.map(v => v.trim()); };
  const rows = String(text).replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim()).map(row), h = rows.findIndex(r => r.some(c => /^(top queries|quer(y|ies)|keywords?|search terms?)$/i.test(c)));
  const head = h >= 0 ? rows[h].map(c => c.toLowerCase()) : [], col = re => head.findIndex(c => re.test(c)), num = v => { const n = parseFloat(String(v ?? '').replace(/[,%\s]/g, '')); return isFinite(n) ? n : 0; };
  const p = h >= 0 ? col(/quer|keyword|search term/) : 0, im = col(/impression|avg\. monthly|volume/), cl = col(/click/), po = col(/position/), seen = new Set();
  return rows.slice(h + 1).map(r => ({ phrase: (r[p] || '').toLowerCase().replace(/\s+/g, ' ').slice(0, 100), impressions: im < 0 ? 0 : num(r[im]), clicks: cl < 0 ? 0 : num(r[cl]), position: po < 0 ? 0 : num(r[po]) })).filter(k => words(k.phrase).length && !/^https?:/.test(k.phrase) && !seen.has(k.phrase) && seen.add(k.phrase));
}
export const draftScore = l => { const a = l.filter(c => c.ok !== null), t = a.reduce((x, c) => x + c.w, 0); return Math.round(a.filter(c => c.ok).reduce((x, c) => x + c.w, 0) / t * 100); };
export function draftChecks(s, stories) {
  const text = (s.body || []).join('\n'), n = words(text).length, rep = repeated(text), others = stories.filter(o => o !== s), twin = others.find(o => overlap(text, (o.body || []).join('\n')) > .25);
  return [
    { name: 'Headline', w: 15, ok: len(s.title || '', 25, 65), note: `${(s.title || '').length} characters. Aim for 25 to 65.` },
    { name: 'Summary', w: 15, ok: len(s.summary || '', 70, 160), note: `${(s.summary || '').length} characters. Aim for 70 to 160.` },
    { name: 'Length', w: 25, ok: n >= LONG, note: `${n} words. Aim for ${LONG} useful words. Under ${THIN}, the page is kept out of search.` },
    { name: 'Repeated keywords', w: 10, ok: !rep, note: `"${rep}" is used too often.` },
    { name: 'Original', w: 20, ok: !twin, note: `Too close to "${twin?.title}".`, critical: true },
    { name: 'Not a thin page', w: 10, ok: n >= THIN, note: `Under ${THIN} words.`, critical: true },
    { name: 'Main topic', w: 10, ok: s.keywords?.main ? used(s.keywords.main, s.title) && used(s.keywords.main, text) : false, note: s.keywords?.main ? `Use "${s.keywords.main}" in the headline and the story.` : 'Choose a main topic from the suggestions.' },
    { name: 'Topic is not shared', w: 5, ok: !s.keywords?.main || !others.some(o => o.keywords?.main?.toLowerCase() === s.keywords.main.toLowerCase()), note: 'Another story has the same main topic. Update that story, or choose a different topic.' },
    { name: 'Section headings', w: 5, ok: /^## /m.test(text) || n < 200, note: 'Add a heading by starting a line with ## and a space.' },
    { name: 'Source', w: 10, ok: /^https:/.test(s.source || ''), note: 'Add a link to the public source, if there is one.' }
  ];
}
export const faqSchema = qa => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qa.map(x => ({ '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } })) });
