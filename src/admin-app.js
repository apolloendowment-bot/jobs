const $ = i => document.getElementById(i), seed = JSON.parse($('seed').textContent);
const FILES = { config: 'site.config.json', stories: 'content/stories.json', funds: 'content/funds.json', events: 'content/events.json', inbox: 'content/inbox.json', authors: 'content/authors.json', tests: 'content/tests.json', keywords: 'content/keywords.json' };
const LOOK = { report: 'content/seo-report.json', log: 'content/agent-log.json', status: 'content/search-status.json', compare: 'content/compare.json', fixes: 'content/fixes.json' };
let info = {}, panel = null;
const copy = o => JSON.parse(JSON.stringify(o));
let key = '', repo = seed.repo, head = '', trial = false, S = null, was = null, tab = 'inbox', open = null, busy = false;
const el = (t, p = {}, ...kids) => { const n = document.createElement(t); for (const [k, v] of Object.entries(p)) k in n && k !== 'list' ? n[k] = v : n.setAttribute(k, v); n.append(...kids.filter(k => k != null)); return n; };
const say = t => { $('msg').textContent = t; };
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-'); };
const changed = () => Object.keys(FILES).filter(k => JSON.stringify(S[k]) !== JSON.stringify(was[k]));

async function api(path, body, method = body ? 'POST' : 'GET') {
  const r = await fetch(`https://api.github.com/repos/${repo}${path}`, { method, cache: 'no-store', headers: { authorization: 'Bearer ' + key, accept: 'application/vnd.github+json' }, body: body && JSON.stringify(body) });
  if (!r.ok) { const x = new Error({ 401: 'GitHub did not accept the key. It may be wrong or expired.', 403: 'The key does not have the permissions it needs.', 404: 'Repository not found, or the key cannot open it.' }[r.status] || `GitHub answered ${r.status}.`); x.status = r.status; throw x; }
  return r.status === 204 ? null : r.json();
}
const getFile = async (f, sha) => { const j = await api(`/contents/${f}?ref=${sha}`); return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(j.content.replace(/\s/g, '')), c => c.charCodeAt(0)))); };
const getAll = async (set, sha) => Object.fromEntries(await Promise.all(Object.entries(set).map(async ([k, f]) => [k, await getFile(f, sha)])));
async function load() { head = (await api('/git/ref/heads/main')).object.sha; const [d, l] = await Promise.all([getAll(FILES, head), getAll(LOOK, head)]); S = d; info = l; was = copy(d); open = null; }

const F = {
  stories: [['title', 'Headline', 'text', 1], ['person', 'Alumni name'], ['classYear', 'Class year', 'year'], ['category', 'Type', ['New position', 'Achievement', 'Fund news', 'Event news'], 1], ['date', 'Date', 'date', 1], ['author', 'Author', () => S.authors.map(a => [a.slug, a.name])], ['summary', 'Short summary', 'area', 1], ['body', 'Full story (new line for each paragraph)', 'lines', 1], ['source', 'Source link', 'url'], ['faq', 'Questions and answers readers will see, one on each line: Question? | Answer', 'qa'], ['draft', 'Draft, do not publish yet', 'check'], ['share', 'Post this story on social media', 'check'], ['sample', 'This is sample content', 'check']],
  authors: [['name', 'Name', 'text', 1], ['role', 'Role or qualification (must be true)', 'text', 1], ['bio', 'Short bio', 'area', 1], ['link', 'Professional profile', 'url'], ['team', 'This is a team, not one person', 'check'], ['sample', 'This is sample content', 'check']],
  tests: [['title', 'Test title', 'text', 1], ['exam', 'Exam or section, such as GATE', 'text', 1], ['subject', 'Subject', 'text', 1], ['about', 'What the test covers', 'area', 1], ['story', 'Show it on this story', () => [['', 'None'], ...S.stories.filter(s => s.slug).map(s => [s.slug, s.title])]], ['questions', 'Questions', 'quiz', 1], ['draft', 'Draft, do not publish yet', 'check'], ['sample', 'This is sample content', 'check']],
  funds: [['name', 'Fund name', 'text', 1], ['about', 'What it pays for', 'area', 1], ['goal', 'Goal in rupees', 'number', 1], ['raised', 'Raised so far in rupees', 'number', 1], ['status', 'Status line'], ['sample', 'This is sample content', 'check']],
  events: [['name', 'Event name', 'text', 1], ['about', 'About the event', 'area', 1], ['start', 'Starts (India time)', 'when', 1], ['end', 'Ends (India time)', 'when', 1], ['place', 'Place', 'text', 1], ['city', 'City', 'text', 1], ['sample', 'This is sample content', 'check']],
  config: [['name', 'Site name', 'text', 1], ['shortName', 'Short name for the header', 'text', 1], ['heroTitle', 'Home page headline', 'text', 1], ['heroText', 'Home page text', 'area', 1], ['description', 'Description for Google', 'area', 1], ['contactEmail', 'Contact email', 'email', 1], ['url', 'Your own web address, if you have one', 'url'], ['formAction', 'Form service address (receives contact messages)', 'url'], ['newsSearch', 'Search world news every day', 'check'], ['watch', 'Names to search for, one on each line', 'lines'], ['feeds', 'Extra news feeds (RSS), one on each line', 'lines'], ['bufferChannels', 'Buffer channels, such as linkedin:ID,facebook:ID,x:ID'], ['faq', 'Questions and answers on the Funds page, one on each line: Question? | Answer', 'qa'], ['adminUser', 'GitHub username that gets the emails'], ['superadminUser', 'GitHub username of the superadmin'], ['remindHours', 'Remind the admin after this many hours', 'number', 1], ['escalateHours', 'Email the superadmin after this many hours', 'number', 1], ['autoFix', 'Make safe SEO fixes automatically', 'check'], ['autoTopic', 'Choose a main topic when a story has none', 'check'], ['holdThin', 'Keep very short stories out of search', 'check'], ['competitors', 'Other websites to compare, one full address on each line', 'lines'], ['adsenseClient', 'AdSense id, such as ca-pub-1234567890'], ['searchProperty', 'Search Console property, if it is not the site address'], ['googleVerification', 'Google Search Console code'], ['bingVerification', 'Bing Webmaster code']]
};
const inp0 = () => el('p', { className: 'stat' });
function field(o, [k, label, type = 'text', must], id) {
  const set = v => { if (v === '' && o[k] == null) return; o[k] = v; bar(); }; let n;
  if (type === 'check') { n = el('input', { type: 'checkbox', id, checked: !!o[k] }); n.onchange = () => { if (n.checked || ['newsSearch', 'autoFix', 'autoTopic', 'holdThin'].includes(k)) o[k] = n.checked; else delete o[k]; bar(); }; return el('label', { className: 'ok w', htmlFor: id }, n, el('span', {}, label)); }
  if (typeof type === 'function') { n = el('select', { id }, ...type().map(([v, t]) => el('option', { value: v }, t))); n.value = o[k] ?? n.options[0]?.value; n.onchange = () => set(n.value); }
  else if (type === 'qa') { n = el('textarea', { id, rows: 4 }); n.value = (o[k] || []).map(x => `${x.q} | ${x.a}`).join('\n'); n.oninput = () => { o[k] = n.value.split('\n').filter(l => l.trim()).map(l => { const p = l.indexOf('|'); return { q: (p < 0 ? l : l.slice(0, p)).trim(), a: p < 0 ? '' : l.slice(p + 1).trim() }; }); bar(); }; }
  else if (type === 'quiz') return quizField(o);
  else if (Array.isArray(type)) { n = el('select', { id }, ...type.map(t => el('option', {}, t))); n.value = o[k]; n.onchange = () => set(n.value); }
  else if (type === 'area' || type === 'lines') { n = el('textarea', { id, rows: k === 'body' ? 7 : 3 }); n.value = type === 'lines' ? (o[k] || []).join('\n') : o[k] ?? ''; n.oninput = () => set(type === 'lines' ? n.value.split(/\n+/).map(x => x.trim()).filter(Boolean) : n.value); }
  else if (type === 'when') { n = el('input', { type: 'datetime-local', id }); n.value = (o[k] || '').slice(0, 16); n.oninput = () => set(n.value ? n.value + ':00+05:30' : ''); }
  else { n = el('input', { type: { year: 'text' }[type] || type, id }); if (type === 'number') n.min = 0; n.value = o[k] ?? ''; n.oninput = () => set(type === 'number' || type === 'year' ? (n.value === '' ? null : Number(n.value)) : n.value.trim()); }
  return el('label', { htmlFor: id, className: ['area', 'lines', 'qa'].includes(type) ? 'w' : '' }, label + (must ? '' : ' (optional)'), n);
}
const btn = (t, f, alt = true) => { const b = el('button', { type: 'button', className: 'btn small' + (alt ? ' alt' : '') }, t); b.onclick = f; return b; };

const views = {
  inbox(m) {
    const w = S.inbox.filter(i => i.status === 'waiting');
    if (!trial) m.append(el('div', {}, btn('Search for news now', async e => { const b = e.target; b.disabled = true; try { await api('/actions/workflows/agent.yml/dispatches', { ref: 'main' }); say('Searching now. Reload this page in about three minutes to see new items.'); } catch (x) { say(x.message); b.disabled = false; } $('save').hidden = false; })));
    if (!w.length) m.append(el('p', {}, 'Nothing is waiting. The agent searches again tomorrow morning.'));
    for (const i of w) {
      const d = { title: '', text: '', person: '', classYear: '', topic: '' }, topic = inp0(), err = el('p', { role: 'alert', className: 'tag' }), p = 'n-' + i.id + '-';
      const inp = (k, label, area) => { const n = el(area ? 'textarea' : 'input', { id: p + k }); if (area) n.rows = 4; n.oninput = () => d[k] = n.value; return el('label', { htmlFor: p + k, className: area ? 'w' : '' }, label, n); };
      const a = el('a', { target: '_blank', rel: 'noopener noreferrer' }, 'Open the source'); if (/^https?:/.test(i.link)) a.href = i.link;
      m.append(el('section', { className: 'row' }, el('div', {}, el('p', { className: 'meta' }, `${i.kind}, ${i.date || 'no date'}`), el('h3', {}, i.title), el('p', {}, i.text), a),
        el('div', { className: 'fields' }, inp('title', 'Headline in your own words'), inp('person', 'Alumni name (optional)'), inp('classYear', 'Class year (optional)'), inp('text', 'Story in your own words', true)), chips('Suggested topics', suggest(`${i.title}. ${i.text}`, S.keywords, 6), k => { d.topic = k.phrase; topic.textContent = `Main topic: ${k.phrase}`; }), topic, err,
        el('div', { className: 'btns' }, btn('Approve', () => { try { const s = approveItem(i, S.stories, d, today()); if (s.draft) { tab = 'stories'; open = S.stories.indexOf(s); } draw(); if (s.draft) say('Saved as a draft. Fix the critical checks below, then untick Draft.'); } catch (x) { err.textContent = x.message; } }, false), btn('Skip', () => { i.status = 'skipped'; draw(); }))));
    }
  },
  stories: m => list(m, 'stories', 'title', 'Add a story', () => ({ title: '', person: '', classYear: null, category: 'Achievement', date: today(), summary: '', body: [], source: '' })),
  funds: m => list(m, 'funds', 'name', 'Add a fund', () => ({ name: '', about: '', goal: null, raised: 0, status: '' })),
  events: m => list(m, 'events', 'name', 'Add an event', () => ({ name: '', about: '', start: '', end: '', place: '', city: '' })),
  authors: m => list(m, 'authors', 'name', 'Add an author', () => ({ name: '', role: '', bio: '', link: '' })),
  tests: m => list(m, 'tests', 'title', 'Add a practice test', () => ({ title: '', exam: '', subject: '', about: '', story: '', questions: [], draft: true })),
  config: m => m.append(el('div', { className: 'fields' }, ...F.config.map(f => field(S.config, f, 'c-' + f[0])))),
  live(m) {
    const c = S.config, box = el('input', { type: 'checkbox', id: 'perm', checked: !!c.permissionConfirmed }); box.onchange = () => { c.permissionConfirmed = box.checked; draw(); };
    const p = liveProblems(S);
    m.append(el('p', {}, c.demo ? 'The site is in demo mode. It shows a demo notice, stays out of search engines and posts nothing.' : 'The site is live. Search engines can list it, and approved stories are posted.'),
      el('label', { className: 'ok', htmlFor: 'perm' }, box, el('span', {}, 'The institution has approved this site and the use of its name.')));
    if (c.demo && p.length) m.append(el('h2', {}, 'Before you go live'), el('ul', {}, ...p.map(x => el('li', {}, x))));
    if (!c.formAction) m.append(el('p', {}, 'The contact form does not send messages yet. Add a form service address in Settings.'));
    const b = btn(c.demo ? 'Turn off demo mode' : 'Go back to demo mode', () => { c.demo = !c.demo; draw(); }, false); b.disabled = c.demo && p.length > 0; m.append(el('div', {}, b));
  }
};
function list(m, k, name, add, blank) {
  m.append(el('div', {}, btn(add, () => { S[k].unshift(blank()); open = 0; draw(); }, false)));
  S[k].forEach((o, n) => {
    const r = el('section', { className: 'row' }, el('header', {}, el('div', {}, el('h3', {}, o[name] || 'New item'), el('p', { className: 'meta' }, o.sample ? el('span', { className: 'tag' }, 'Sample') : null, [o.sample && ', ', o.draft && 'Draft, ', o.category || o.status || o.city || o.exam || o.role || ''].filter(Boolean).join(''))),
      el('div', { className: 'btns' }, btn(open === n ? 'Close' : 'Edit', () => { open = open === n ? null : n; draw(); }), btn('Delete', () => { S[k].splice(n, 1); open = null; draw(); }))));
    if (open === n) r.append(el('div', { className: 'fields' }, ...F[k].map(f => field(o, f, `${k}-${n}-${f[0]}`))));
    if (open === n && k === 'stories') { panel = () => storyPanel(o); const box = el('div', { className: 'panel', id: 'panel' }); r.append(box); }
    m.append(r);
  });
}
function validate() {
  const bad = [], one = (o, fs, what) => fs.forEach(([k, label, type, must]) => { const v = o[k]; if (must && (v == null || v === '' || (Array.isArray(v) && !v.length))) bad.push(`${what}: add ${label.toLowerCase()}`); if (type === 'url' && v && !/^https:\/\/\S+$/.test(v)) bad.push(`${what}: ${label.toLowerCase()} must start with https://`); if (type === 'year' && v != null && !/^(19|20)\d\d$/.test(v)) bad.push(`${what}: class year must have four digits`); if (type === 'number' && v != null && !(v >= 0)) bad.push(`${what}: ${label.toLowerCase()} must be a number`); });
  for (const k of ['stories', 'funds', 'events']) S[k].forEach(o => one(o, F[k], o.title || o.name || 'New item'));
  one(S.config, F.config, 'Settings');
  for (const k of ['authors', 'tests']) S[k].forEach(o => one(o, F[k], o.title || o.name || 'New item'));
  if (!S.authors.length) bad.push('Add at least one author');
  S.stories.forEach(s => { (s.faq || []).forEach(x => { if (!x.a) bad.push(`${s.title}: the question "${x.q}" has no answer`); }); if (!s.draft && !s.sample) { const c = draftChecks(s, S.stories).filter(x => x.critical && !x.ok); if (c.length) bad.push(`${s.title}: ${c[0].note} Fix it, or tick Draft.`); } });
  S.tests.forEach(t => t.questions.forEach((q, n) => { if (!q.q || q.options.length < 2 || !q.options[q.answer] || !q.why) bad.push(`${t.title}, question ${n + 1}: add a question, at least two answers, the right answer and a reason`); }));
  S.funds.forEach(f => { if (f.goal === 0) bad.push(`${f.name}: the goal must be more than 0`); });
  S.events.forEach(v => { if (v.start && v.end && v.end <= v.start) bad.push(`${v.name}: the end must be after the start`); });
  const t = S.stories.map(s => (s.title || '').trim().toLowerCase()); if (new Set(t).size < t.length) bad.push('Two stories have the same headline');
  if (!S.config.demo) bad.push(...liveProblems(S));
  return bad;
}
async function publish() {
  const bad = validate(); if (bad.length) return say(bad.slice(0, 4).join('\n') + (bad.length > 4 ? `\nand ${bad.length - 4} more` : ''));
  for (const k of ['stories', 'funds', 'events', 'authors', 'tests']) S[k].forEach(o => { if (!o.slug || (!o.sample && was[k].some(x => x.slug === o.slug && x.sample))) { delete o.slug; } if (!o.slug) o.slug = freeSlug(o.title || o.name, S[k]); });
  if (trial) { was = copy(S); draw(); return say('This is a trial, so nothing was saved. On your own site, this button updates the pages.'); }
  busy = true; bar(); say('Saving…');
  try {
    const now = (await api('/git/ref/heads/main')).object.sha;
    if (now !== head) { if (JSON.stringify(await getAll(FILES, now)) !== JSON.stringify(was)) throw Object.assign(new Error(), { status: 422 }); head = now; }
    const base = await api('/git/commits/' + head);
    const tree = await api('/git/trees', { base_tree: base.tree.sha, tree: changed().map(k => ({ path: FILES[k], mode: '100644', type: 'blob', content: JSON.stringify(S[k], null, 2) + '\n' })) });
    const c = await api('/git/commits', { message: 'Update from the admin page', tree: tree.sha, parents: [head] });
    await api('/git/refs/heads/main', { sha: c.sha, force: false }, 'PATCH');
    head = c.sha; was = copy(S); draw(); $('save').hidden = false; say('Saved. Updating the site…'); watch(c.sha);
  } catch (x) { say(x.status === 422 ? 'The site was changed somewhere else since you opened this page. Copy anything you need, then reload and try again.' : `Not saved. ${x.message}`); }
  busy = false; bar(true);
}
async function watch(sha) {
  for (let n = 0; n < 40; n++) {
    await new Promise(r => setTimeout(r, 8000));
    try { const r = (await api(`/actions/runs?head_sha=${sha}`)).workflow_runs[0]; if (r?.status === 'completed') { try { const now = (await api('/git/ref/heads/main')).object.sha; if (now !== head && !changed().length) { await load(); draw(); } } catch { } $('save').hidden = false; return say(r.conclusion === 'success' ? 'Done. The site is updated.' : 'Saved, but the site was not updated. Open the Actions tab on GitHub to see why.'); } } catch { }
  }
  say('Saved. The update is taking longer than usual. Check the Actions tab on GitHub.');
}
function bar(quiet) { const n = changed().length; $('go').disabled = $('drop').disabled = busy || !n; if (panel && $('panel')) panel(); if (n) { $('save').hidden = false; if (!busy && !quiet) say('You have changes that are not published.'); } }
const NAMES = { inbox: 'News to approve', seo: 'SEO', stories: 'Stories', keywords: 'Keywords', tests: 'Practice tests', funds: 'Funds', events: 'Events', authors: 'Authors', config: 'Settings', live: 'Go live' };
function draw() {
  $('h').textContent = NAMES[tab];
  $('tabs').replaceChildren(...Object.entries(NAMES).map(([k, t]) => { const w = k === 'inbox' ? S.inbox.filter(i => i.status === 'waiting').length : 0, b = el('button', { type: 'button' }, t + (w ? ` (${w})` : '')); b.setAttribute('aria-pressed', k === tab); b.onclick = () => { tab = k; open = null; draw(); }; return b; }));
  const m = $('main'); panel = null; m.replaceChildren(); if (trial) m.append(el('p', { className: 'meta' }, 'Trial mode: try anything here. Nothing is saved.'));
  views[tab](m); if (!changed().length) $('save').hidden = true; bar();
}
function start(t) { trial = t; if (t) { S = copy({ config: seed.config, stories: seed.stories, funds: seed.funds, events: seed.events, inbox: seed.inbox.length ? seed.inbox : seed.tryInbox, authors: seed.authors, tests: seed.tests, keywords: seed.keywords }); info = { report: seed.report, log: seed.log, status: seed.status, compare: seed.compare, fixes: seed.fixes }; was = copy(S); } draw(); }
function signIn() {
  const r = el('input', { id: 'repo', value: repo, placeholder: 'yourname/alumni-site', autocomplete: 'username' }), k = el('input', { id: 'key', type: 'password', autocomplete: 'current-password' }), err = el('p', { role: 'alert', className: 'tag' });
  const b = el('button', { className: 'btn' }, 'Sign in'), f = el('form', {}, el('label', { htmlFor: 'repo' }, 'GitHub repository', r), el('label', { htmlFor: 'key' }, 'Access key', k), b, err);
  f.onsubmit = async e => { e.preventDefault(); repo = r.value.trim(); key = k.value.trim(); if (!/^[\w.-]+\/[\w.-]+$/.test(repo) || !key) return err.textContent = 'Enter the repository as owner/name, and the access key.'; b.disabled = true; err.textContent = ''; try { await load(); k.value = ''; start(false); } catch (x) { key = ''; err.textContent = x.message; b.disabled = false; } };
  $('main').append(el('div', { className: 'two' }, el('div', {}, f), el('div', {}, el('h2', {}, 'Get an access key'), el('ol', {}, ...['On GitHub, open Settings, Developer settings, Personal access tokens, Fine-grained tokens.', 'Create a token for only this repository, with an expiry date.', 'Under repository permissions, set Contents and Actions to Read and write.', 'Copy it and paste it here. Keep it in your password manager.'].map(t => el('li', {}, t))), el('p', { className: 'hint' }, 'The key stays in this browser tab and goes only to GitHub. Never share it.'), el('div', {}, btn('Try without signing in', () => start(true))))));
}
