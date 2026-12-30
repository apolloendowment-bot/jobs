// SEO, keyword and practice test screens of the admin page.
function chips(label, items, pick) { return items.length ? el('div', {}, el('p', { className: 'stat' }, label), el('div', { className: 'chips' }, ...items.map(k => { const b = el('button', { type: 'button' }, k.phrase + (k.shown ? ` (${k.shown.toLocaleString('en-IN')})` : '')); b.onclick = () => pick(k); return b; }))) : null; }
const small = t => el('p', { className: 'hint' }, t), when = t => t ? new Date(t).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : 'not yet';
const bars = g => el('div', { className: 'bars' }, ...Object.entries(g || {}).map(([k, v]) => { const i = el('i'); i.style.width = v + '%'; return el('div', {}, el('span', {}, k), el('div', { className: 'bar' }, i), el('b', {}, String(v))); }));
async function copyText(t, b) { try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { b.textContent = 'Select the text to copy it'; } }

// Live score and one-click keywords under an open story.
function storyPanel(s) {
  const box = $('panel'), l = draftChecks(s, S.stories), bad = l.filter(c => !c.ok), text = `${s.title}. ${(s.body || []).join('\n')} ${s.summary}`, main = s.keywords?.main || '', rel = s.keywords?.related || [];
  const has = p => p.toLowerCase() === main.toLowerCase() || rel.some(r => r.toLowerCase() === p.toLowerCase()), sug = suggest(text, S.keywords, 14).filter(k => k.phrase.toLowerCase() !== main.toLowerCase());
  const redo = () => { const y = scrollY; draw(); scrollTo(0, y); bar(); };
  const topic = p => { s.keywords = { main: p, related: [...(main ? [main] : []), ...rel].filter(r => r !== p).slice(0, 8) }; bar(); };
  const kids = [el('h3', {}, `Live score: ${draftScore(l)} of 100`), bad.length ? el('ul', {}, ...bad.map(c => el('li', {}, c.critical ? el('b', { className: 'tag' }, 'Critical. ') : null, `${c.name}: ${c.note}`))) : el('p', {}, 'Every check passes.')];
  kids.push(el('p', {}, el('b', {}, 'Main topic: '), main || 'none chosen'));
  if (main) { const add = []; if (!used(main, s.title)) add.push(btn('Add topic to headline', () => { s.title = `${s.title.trim()}: ${main}`; redo(); })); if (!used(main, (s.body || []).join(' '))) add.push(btn('Add topic as a section', () => { s.body = [...(s.body || []), `## ${main[0].toUpperCase() + main.slice(1)}`]; redo(); })); if (add.length) kids.push(el('div', { className: 'btns' }, ...add)); }
  kids.push(chips('Choose a main topic', sug.filter(k => !isQuestion(k.phrase)).slice(0, 8), k => topic(k.phrase)));
  const q = sug.filter(k => isQuestion(k.phrase) && !has(k.phrase)); kids.push(chips('Questions people search. Add one, then write its answer', q, k => { const t = k.phrase.replace(/\?*$/, '?'); s.faq = [...(s.faq || []), { q: t[0].toUpperCase() + t.slice(1), a: '' }]; rel.push(k.phrase); s.keywords = { main, related: rel }; redo(); }));
  if (rel.length) kids.push(chips('Related phrases (press to remove)', rel.map(p => ({ phrase: p })), k => { s.keywords = { main, related: rel.filter(r => r !== k.phrase) }; bar(); }));
  if (!S.keywords.length) kids.push(small('Import your own search keywords in the Keywords section to get better suggestions.'));
  const keep = document.activeElement; box.replaceChildren(...kids.filter(Boolean)); if (keep && !document.contains(keep)) box.tabIndex = -1, box.focus({ preventScroll: true });
}

views.keywords = m => {
  const t = el('textarea', { id: 'k-text', rows: 6, placeholder: 'One keyword on each line' }), f = el('input', { type: 'file', id: 'k-file', accept: '.csv,.txt,.tsv' }), out = el('p', { role: 'status', className: 'stat' });
  const add = x => { const n = parseKeywords(x), have = new Map(S.keywords.map(k => [k.phrase, k])); let c = 0; for (const k of n) if (have.has(k.phrase)) Object.assign(have.get(k.phrase), k.impressions ? k : {}); else { S.keywords.push({ ...k, source: 'import' }); c++; } draw(); say(`${c} new keyword(s) added, ${n.length - c} already there. Press Publish changes to save them.`); };
  f.onchange = async () => { const b = new Uint8Array(await f.files[0].arrayBuffer()); add(new TextDecoder(b[0] === 255 && b[1] === 254 ? 'utf-16le' : 'utf-8').decode(b)); };
  m.append(el('div', { className: 'two' }, el('div', {}, el('label', { htmlFor: 'k-text' }, 'Paste search keywords', t), el('div', {}, btn('Add keywords', () => t.value.trim() ? add(t.value) : out.textContent = 'Paste at least one keyword first.', false)), out), el('div', {}, el('label', { htmlFor: 'k-file' }, 'Or choose a CSV file', f), small('Works with exports from Google Search Console and Keyword Planner. Keywords are public in the repository.'), small('When Search Console is connected, the agent adds real searches by itself.'))));
  const rows = S.keywords.map(k => ({ k, on: S.stories.filter(s => s.keywords?.main?.toLowerCase() === k.phrase), fit: S.stories.filter(s => suggest(`${s.title}. ${(s.body || []).join(' ')}`, [k], 1).some(x => x.from !== 'post')) })).sort((a, b) => (b.k.impressions || 0) - (a.k.impressions || 0));
  m.append(el('h2', {}, `${rows.length} saved keyword(s)`)); if (!rows.length) m.append(el('p', {}, 'Nothing is saved yet.'));
  for (const { k, on, fit } of rows.slice(0, 200)) {
    const use = on.length ? `Main topic of: ${on.map(s => s.title).join('; ')}` : fit.length ? `Fits: ${fit[0].title}` : 'No matching post yet. This could be a new post, if you have something useful to say.';
    m.append(el('section', { className: 'row' }, el('header', {}, el('div', {}, el('h3', {}, k.phrase), el('p', { className: 'meta' }, [k.source === 'google' ? 'From Google searches' : 'Imported', k.impressions && `shown ${k.impressions.toLocaleString('en-IN')} times`, k.position && `position ${k.position}`].filter(Boolean).join(', ')), el('p', {}, use), on.length > 1 ? el('p', { className: 'tag' }, 'Two posts compete for this topic. Combine them, or change one topic.') : null),
      el('div', { className: 'btns' }, !on.length && fit.length ? btn('Use in this post', () => { const s = fit[0]; s.keywords = { main: k.phrase, related: [...(s.keywords?.main ? [s.keywords.main] : []), ...(s.keywords?.related || [])].slice(0, 8) }; tab = 'stories'; open = S.stories.indexOf(s); draw(); }) : null, btn('Remove', () => { S.keywords.splice(S.keywords.indexOf(k), 1); draw(); })))));
  }
};

views.seo = m => {
  const r = info.report, L = info.log.steps || {}, st = info.status, on = Object.values(st).filter(s => s.google === 'indexed').length;
  m.append(el('div', { className: 'two' }, el('div', {}, el('h2', {}, 'Site score'), el('p', { className: 'big' }, `${r.score}`), small(`Out of 100, from ${r.pages.length} pages. Checked ${when(r.at)}. This is our own checklist, not a Google score.`)), el('div', {}, bars(r.groups))));
  m.append(el('h2', {}, 'Is the agent working?'), Object.keys(L).length ? el('ul', {}, ...Object.entries(L).map(([k, v]) => el('li', {}, el('b', { className: v.ok ? '' : 'tag' }, `${k}: ${v.ok ? 'working' : 'needs attention'}. `), `${v.text} Last run ${when(v.at)}.`))) : el('p', {}, 'The agent has not run yet.'));
  m.append(el('h2', {}, 'Pages'), el('p', {}, S.config.demo ? 'Demo mode is on, so search engines are told not to list the site.' : `${on} of ${r.pages.length} page(s) confirmed on Google.`));
  for (const p of [...r.pages].sort((a, b) => a.score - b.score)) {
    const s = st[p.file.replace('.html', '')], bad = p.checks.filter(c => c.ok === false), n = S.stories.findIndex(x => x.slug && x.slug === p.slug), d = el('details', { className: 'row' }, el('summary', {}, `${p.score}  ${p.title}`));
    d.append(el('p', { className: 'meta' }, [p.held ? 'Kept out of search' : 'Allowed in search', s?.google ? `Google: ${s.google}${s.reason ? ` (${s.reason})` : ''}` : 'Google: not checked'].join('. ')), bad.length ? el('ul', {}, ...bad.map(c => el('li', {}, c.critical ? el('b', { className: 'tag' }, 'Critical. ') : null, `${c.name}: ${c.note}`))) : el('p', {}, 'Every check passes.'));
    if (n >= 0) d.append(el('div', {}, btn('Open this story', () => { tab = 'stories'; open = n; draw(); }))); m.append(d);
  }
  m.append(el('h2', {}, 'Automatic fixes')); if (!info.fixes.length) m.append(el('p', {}, 'No fixes yet.'));
  const text = v => v == null || v === '' ? 'empty' : typeof v === 'string' ? v : Array.isArray(v) ? v.join(' ') : v.main || 'empty';
  for (const f of info.fixes.slice(0, 20)) { const s = S.stories.find(x => x.slug === f.slug), same = s && JSON.stringify(s[f.field] ?? null) === JSON.stringify(f.new); m.append(el('details', { className: 'row' }, el('summary', {}, `${f.title}: ${f.why}`), el('p', {}, el('b', {}, 'Before: '), text(f.old)), el('p', {}, el('b', {}, 'After: '), text(f.new)), small(when(f.at)), same ? el('div', {}, btn('Undo', () => { if (f.old === null) delete s[f.field]; else s[f.field] = copy(f.old); s.keep = [...new Set([...(s.keep || []), f.field])]; draw(); })) : null)); }
  m.append(el('h2', {}, 'Other websites')); if (!info.compare.sites.length) m.append(el('p', {}, 'Add addresses under "Other websites to compare" in Settings. The agent checks one page of each, once a day.'));
  for (const x of info.compare.sites) m.append(el('details', { className: 'row' }, el('summary', {}, x.error ? x.url : `${x.score}  ${x.url}`), x.error ? el('p', {}, x.error) : el('div', { className: 'panel' }, el('p', {}, `${x.title}. ${x.words} words.`), bars(x.groups), el('ul', {}, ...x.fails.map(t => el('li', {}, t))))));
  const faq = S.stories.filter(s => s.faq?.length); m.append(el('h2', {}, 'FAQ JSON-LD'), small('The site adds this to each post by itself. Copy it only if you need it elsewhere. Google no longer shows a special FAQ result.'));
  for (const s of faq) { const j = JSON.stringify(faqSchema(s.faq), null, 2), b = btn('Copy', () => copyText(j, b)); m.append(el('details', { className: 'row' }, el('summary', {}, s.title), el('pre', {}, j), el('div', {}, b))); } if (!faq.length) m.append(el('p', {}, 'No story has questions yet.'));
};

function quizField(t) {
  const w = el('div', { className: 'w panel' }, el('h3', {}, 'Questions'));
  t.questions.forEach((q, n) => { const id = `z-${n}-`, i = (k, label, v, set, area) => { const x = el(area ? 'textarea' : 'input', { id: id + k }); x.value = v; if (area) x.rows = 4; x.oninput = () => { set(x.value); bar(); }; return el('label', { htmlFor: id + k }, label, x); };
    w.append(el('div', { className: 'row' }, i('q', `Question ${n + 1}`, q.q, v => q.q = v.trim()), i('o', 'Answers, one on each line. Put * before the right one', q.options.map((o, k) => (k === q.answer ? '*' : '') + o).join('\n'), v => { const l = v.split('\n').map(x => x.trim()).filter(Boolean); q.answer = l.findIndex(x => x[0] === '*'); q.options = l.map(x => x.replace(/^\*\s*/, '')); }, true), i('w', 'Why it is right', q.why, v => q.why = v.trim()), el('div', {}, btn('Remove question', () => { t.questions.splice(n, 1); draw(); })))); });
  w.append(el('div', {}, btn('Add a question', () => { t.questions.push({ q: '', options: [], answer: -1, why: '' }); draw(); bar(); }))); return w;
}
$('go').onclick = publish; $('drop').onclick = () => { S = copy(was); open = null; draw(); };
addEventListener('beforeunload', e => { if (S && !trial && changed().length) e.preventDefault(); });
seed.preview ? start(true) : signIn();
