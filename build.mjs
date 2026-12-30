// Turns site.config.json and content/*.json into a finished website in dist/.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { hero } from './src/hero.mjs';
import { siteUrl, indexKey } from './agent/lib.mjs';
import { adminPage } from './src/admin.mjs';
import { facts, check, overlap, words, faqSchema, THIN } from './src/seo.mjs';
import { preview as picture } from './src/og.mjs';
const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const c = json('site.config.json');
const preview = process.argv.includes('--preview');
const stories = json('content/stories.json').filter(s => !s.draft).sort((a, b) => b.date.localeCompare(a.date));
const funds = json('content/funds.json'), authors = json('content/authors.json'), status = json('content/search-status.json'), tests = json('content/tests.json').filter(t => !t.draft && t.questions.length);
const now = process.env.BUILD_NOW ? new Date(process.env.BUILD_NOW) : new Date();
const events = json('content/events.json').filter(e => new Date(e.end) > now).sort((a, b) => a.start.localeCompare(b.start));
const base = siteUrl(c), key = indexKey(c);
for (const x of [...stories, ...funds, ...events, ...authors, ...tests]) if (!/^[a-z0-9-]+$/.test(x.slug)) throw new Error('Bad slug: ' + x.slug);
const out = 'dist';
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out);

const e = s => String(s ?? '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const day = (d, o = { day: 'numeric', month: 'long', year: 'numeric' }) => new Intl.DateTimeFormat('en-IN', { timeZone: c.timeZone, ...o }).format(new Date(d));
const rs = n => '₹' + new Intl.NumberFormat('en-IN').format(n);
const ld = o => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
const urlOf = f => base + (f === 'index.html' ? '' : f.replace(/\.html$/, ''));
const org = { '@type': 'Organization', name: c.name, url: base };
const css = crypto.createHash('sha256').update(fs.readFileSync('src/style.css')).digest('hex').slice(0, 8);
const nav = [['stories.html', 'Stories'], ['funds.html', 'Funds'], ['events.html', 'Events'], ...(tests.length ? [['tests.html', 'Practice']] : []), ['connect.html', 'Get involved']];
const top = h => h.replaceAll('<h3>', '<h2 class="h3">').replaceAll('</h3>', '</h2>');
const pages = [], ads = !c.demo && /^ca-pub-\d{10,}$/.test(c.adsenseClient || '');
const faqHtml = qa => qa?.length ? `<section class="faq"><h2>Questions and answers</h2>${qa.map(x => `<div><h3>${e(x.q)}</h3><p>${e(x.a)}</p></div>`).join('')}</section>` : '';
const authorOf = s => authors.find(a => a.slug === s.author) || authors[0];
const authorLd = a => a ? { '@type': a.team ? 'Organization' : 'Person', name: a.name, url: urlOf(`author-${a.slug}.html`), ...(a.team ? {} : { jobTitle: a.role }), ...(a.link ? { sameAs: a.link } : {}) } : org;
const textOf = s => s.body.join('\n');
const held = s => c.holdThin && words(textOf(s)).length < THIN || status[`story-${s.slug}`]?.copied > .3;

function page(file, { title, description, body, schema = [], type = 'website', date, index = true, kind = 'list', ad = false, hold = false }) {
  const noindex = c.demo || !index || hold, og = file.replace('.html', '.png');
  picture(`${out}/og-${og}`, title, c.name);
  const crumbs = file === 'index.html' || file === '404.html' ? [] : [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: base }, { '@type': 'ListItem', position: 2, name: title, item: urlOf(file) }] }];
  const search = preview ? `<meta name="claude:search" content="Demo website for a college alumni network, with alumni stories, scholarship and endowment funds, events and a get-involved form. Marigold and maroon with an illustrated campus. Also known as an alumni association or university giving site.">\n` : '';
  const both = `${title} | ${c.shortName}`, full = file === 'index.html' || both.length > 65 ? title : both;
  fs.writeFileSync(`${out}/${file}`, `<!DOCTYPE html>
<html lang="${e(c.language)}">
<head>
<meta charset="utf-8">
<title>${e(full)}</title>
${search}<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${e(description)}">
${noindex ? '<meta name="robots" content="noindex">' : '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">'}
<link rel="canonical" href="${e(urlOf(file))}">
<meta property="og:type" content="${type}"><meta property="og:site_name" content="${e(c.name)}"><meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(description)}"><meta property="og:url" content="${e(urlOf(file))}">
<meta property="og:image" content="${e(base + 'og-' + og)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${e(title)}">
<meta name="twitter:card" content="summary_large_image">
${c.googleVerification ? `<meta name="google-site-verification" content="${e(c.googleVerification)}">\n` : ''}${c.bingVerification ? `<meta name="msvalidate.01" content="${e(c.bingVerification)}">\n` : ''}<link rel="alternate" type="application/rss+xml" title="${e(c.name)}" href="feed.xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600&family=Rozha+One&display=swap">
<link rel="stylesheet" href="style.css?v=${css}">
${ad && ads && !noindex ? `<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${c.adsenseClient}" crossorigin="anonymous"></script>\n` : ''}${[...schema, ...crumbs].map(ld).join('\n')}
</head>
<body>
${c.demo ? '<div class="note"><div class="in">Unofficial demo. The people, funds, amounts and events are samples.</div></div>' : ''}
<header class="top"><div class="in"><a class="logo" href="index.html">${e(c.shortName)}</a><nav aria-label="Main">${nav.map(([h, t]) => `<a href="${h}"${h === file ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></div></header>
<main>${body}</main>
<footer><div class="in"><div><p class="h3">${e(c.name)}</p><p>Email: ${e(c.contactEmail)}</p><p>© ${now.getFullYear()} ${e(c.name)}</p></div><nav aria-label="Footer">${nav.map(([h, t]) => `<a href="${h}">${t}</a>`).join('')}<a href="about.html">About</a><a href="privacy.html">Privacy</a><a href="feed.xml">News feed</a><a href="admin.html" rel="nofollow">Admin</a></nav></div></footer>
</body>
</html>
`);
  if (file !== '404.html') pages.push({ file, date, title, kind, index, hold });
}

const link = s => `story-${s.slug}.html`;
const who = s => s.classYear ? `Class of ${s.classYear}` : '';
const storyRow = s => `<article data-cat="${e(s.category)}"><p class="meta"><b>${e(s.category)}</b>${day(s.date)}</p><div><h3><a href="${link(s)}">${e(s.title)}</a></h3><p>${e(s.summary)}</p></div></article>`;
const fundRow = f => { const p = Math.min(100, Math.round(f.raised / f.goal * 100)); return `<section class="fund" id="${e(f.slug)}"><div><h3>${e(f.name)}</h3><p>${e(f.about)}</p></div><div><p class="sum"><b>${rs(f.raised)}</b> raised of ${rs(f.goal)}</p><div class="bar" role="img" aria-label="${p}% of the goal raised"><i style="width:${p}%"></i></div><p class="meta">${e(f.status)}</p></div></section>`; };
const eventRow = v => `<article id="${e(v.slug)}"><p class="meta"><span class="date">${day(v.start, { day: 'numeric', month: 'short' })}</span><br>${day(v.start, { weekday: 'long' })}, ${day(v.start, { hour: 'numeric', minute: '2-digit' })}</p><div><h3>${e(v.name)}</h3><p>${e(v.about)}</p><p class="meta">${e(v.place)}</p><p><a href="connect.html">Tell us you're coming</a></p></div></article>`;
const [first, ...rest] = stories;

page('index.html', {
  kind: 'home',  title: c.name, description: c.description,
  schema: [{ '@context': 'https://schema.org', ...org, description: c.description, email: c.contactEmail }, { '@context': 'https://schema.org', '@type': 'WebSite', name: c.name, url: base }],
  body: `<section class="hero"><div class="in"><h1>${e(c.heroTitle)}</h1><p>${e(c.heroText)}</p><div class="btns"><a class="btn" href="connect.html">Get involved</a><a class="btn alt" href="funds.html">Support a fund</a></div></div>${hero}</section>
${first ? `<section class="lead band"><div class="in"><div class="txt"><p>${e(first.category)}</p><h2><a href="${link(first)}">${e(first.title)}</a></h2></div><div class="txt"><p>${e(first.summary)}</p><p><a class="go" href="${link(first)}">Read ${e(first.person ? first.person + "'s story" : 'the story')}</a></p></div></div></section>` : ''}
<section class="band"><div class="in"><div class="head"><h2>More from alumni</h2><a href="stories.html">All stories</a></div><div class="list">${rest.slice(0, 3).map(storyRow).join('')}</div></div></section>
<section class="band tint"><div class="in"><div class="head"><h2>Where gifts go</h2><a href="funds.html">About the funds</a></div><div class="funds">${funds.slice(0, 2).map(fundRow).join('')}</div></div></section>
<section class="band"><div class="in"><div class="head"><h2>Meet in person</h2><a href="events.html">All events</a></div><div class="list">${events.slice(0, 2).map(eventRow).join('') || '<p>No events are planned yet.</p>'}</div></div></section>`
});
const cats = [...new Set(stories.map(s => s.category))];
page('stories.html', {
  title: 'Alumni stories and news', description: `New positions, achievements and fund news from ${c.name}, each checked before it is published.`,
  body: `<section class="page"><div class="in"><h1>Alumni stories</h1><p>New positions, achievements and fund news.</p></div></section><section class="band"><div class="in"><div class="pick" role="group" aria-label="Show">${['All', ...cats].map((k, i) => `<button type="button" aria-pressed="${!i}">${e(k)}</button>`).join('')}</div><div class="list">${top(stories.map(storyRow).join(''))}</div></div></section>
<script>{const b=[...document.querySelectorAll('.pick button')];b.forEach(x=>x.onclick=()=>{b.forEach(y=>y.setAttribute('aria-pressed',y===x));document.querySelectorAll('[data-cat]').forEach(a=>a.hidden=x!==b[0]&&a.dataset.cat!==x.textContent)})}</script>`
});
for (const s of stories) page(link(s), {
  title: s.title, description: s.summary, type: 'article', date: s.updated || s.date, kind: 'story', ad: true, hold: held(s),
  schema: [{ '@context': 'https://schema.org', '@type': 'NewsArticle', headline: s.title, description: s.summary, datePublished: s.date, dateModified: s.updated || s.date, author: authorLd(authorOf(s)), ...(s.keywords?.main ? { keywords: [s.keywords.main, ...(s.keywords.related || [])] } : {}), image: [`${base}og-story-${s.slug}.png`], publisher: org, mainEntityOfPage: urlOf(link(s)), ...(s.person ? { about: { '@type': 'Person', name: s.person } } : {}) }, ...(s.faq?.length ? [faqSchema(s.faq)] : [])],
  body: `<article><header class="page"><div class="in"><p>${[s.category, who(s), day(s.date)].filter(Boolean).map(e).join(', ')}</p><h1>${e(s.title)}</h1></div></header><div class="band in story">${authorOf(s) ? `<p class="meta">By <a href="author-${authorOf(s).slug}.html">${e(authorOf(s).name)}</a>${s.updated && s.updated !== s.date ? `, updated ${day(s.updated)}` : ''}</p>` : ''}${s.body.map(p => p.startsWith('## ') ? `<h2>${e(p.slice(3))}</h2>` : `<p>${e(p)}</p>`).join('')}${tests.filter(t => t.story === s.slug).map(t => `<p><a class="btn" href="test-${t.slug}.html">Try the practice test</a></p>`).join('')}${faqHtml(s.faq)}${/^https?:/.test(s.source || '') ? `<p class="meta">Source: <a href="${e(s.source)}" rel="noopener">${e(s.sourceName || s.source)}</a></p>` : ''}<section class="more"><h2>More stories</h2>${stories.filter(o => o !== s).sort((a, b) => (b.category === s.category) - (a.category === s.category)).slice(0, 2).map(o => `<p><a href="${link(o)}">${e(o.title)}</a></p>`).join('')}<p><a href="stories.html">All stories</a></p></section></div></article>`
});
if (tests.length) {
  page('tests.html', {
    title: 'Practice tests from alumni', description: 'Free practice tests on exams, careers and campus life, with answers and reasons after each question.',
    body: `<section class="page"><div class="in"><h1>Practice tests</h1><p>Choose a test, answer at your own pace, then see the reason for every answer.</p></div></section><section class="band"><div class="in list">${tests.map(t => `<article><p class="meta"><b>${e(t.exam)}</b>${e(t.subject)}</p><div><h2 class="h3"><a href="test-${t.slug}.html">${e(t.title)}</a></h2><p>${e(t.about)}</p><p class="meta">${t.questions.length} question${t.questions.length === 1 ? '' : 's'}</p></div></article>`).join('')}</div></section><section class="band tint"><div class="in story"><h2>Make a test for others</h2><p>Send your questions, answers and reasons. The alumni office checks every test before it appears here.</p><p><a class="btn" href="connect.html">Suggest a practice test</a></p></div></section>`
  });
  for (const t of tests) page(`test-${t.slug}.html`, {
    kind: 'info', title: `${t.title} practice test`, description: `${t.about} ${t.questions.length} questions on ${t.subject}, with answers and reasons.`.slice(0, 160),
    body: `<section class="page"><div class="in"><h1>${e(t.title)}</h1><p>${e(t.about)}</p></div></section><section class="band"><form class="in quiz" id="quiz">${t.questions.map((q, i) => `<fieldset data-a="${q.answer}"><legend>${i + 1}. ${e(q.q)}</legend>${q.options.map((o, k) => `<label class="ok"><input type="radio" name="q${i}" id="q${i}-${k}" value="${k}"><span>${e(o)}</span></label>`).join('')}<p class="why" hidden><b></b> ${e(q.why)}</p></fieldset>`).join('')}<div class="btns"><button class="btn">Check my answers</button><button class="btn alt" type="reset">Start again</button></div><p id="score" role="status"></p></form></section>
<script>{const f=document.getElementById('quiz'),s=document.getElementById('score'),a=[...f.querySelectorAll('fieldset')];f.onsubmit=v=>{v.preventDefault();const left=a.findIndex(x=>!x.querySelector(':checked'));if(left>=0){s.textContent='Question '+(left+1)+' has no answer yet.';a[left].querySelector('input').focus();return}let n=0;for(const x of a){const ok=x.querySelector(':checked').value===x.dataset.a,w=x.querySelector('.why');if(ok)n++;w.hidden=false;w.firstChild.textContent=ok?'Correct.':'Not quite. The answer is '+x.querySelectorAll('label')[x.dataset.a].textContent.trim()+'.'}s.textContent='You got '+n+' of '+a.length+'.'};f.onreset=()=>{s.textContent='';a.forEach(x=>x.querySelector('.why').hidden=true)}}</script>`
  });
}
page('funds.html', {
  title: 'Scholarship and endowment funds', description: 'See what each alumni fund pays for, how much has been raised and how to support students.', schema: c.faq?.length ? [faqSchema(c.faq)] : [],
  body: `<section class="page"><div class="in"><h1>Funds that support students</h1><p>See what each fund pays for and how close it is to its goal.</p></div></section><section class="band"><div class="in funds">${top(funds.map(fundRow).join(''))}</div></section><section class="band tint"><div class="in story"><h2>Want to give?</h2><p>Tell us which fund you have in mind. The alumni office will reply with payment details and answer questions about receipts.</p><p><a class="btn" href="connect.html">Ask about giving</a></p>${faqHtml(c.faq)}</div></section>`
});
page('events.html', {
  title: 'Reunions and alumni events', description: 'Dates, times and places for the next reunions, city meetups and careers days for alumni.',
  schema: events.map(v => ({ '@context': 'https://schema.org', '@type': 'Event', name: v.name, description: v.about, startDate: v.start, endDate: v.end, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', location: { '@type': 'Place', name: v.place, address: v.city }, organizer: org, url: urlOf('events.html') + '#' + v.slug })),
  body: `<section class="page"><div class="in"><h1>Reunions and events</h1><p>Times are shown in India time.</p></div></section><section class="band"><div class="in list">${top(events.map(eventRow).join('')) || '<p>No events are planned yet.</p>'}</div></section>`
});
page('connect.html', {
  kind: 'info',  title: 'Give, mentor or join an event', description: 'Offer to mentor a student, support a fund, sponsor an event or update your alumni details.',
  body: `<section class="page"><div class="in"><h1>Get involved</h1><p>Tell us how you would like to help, or what has changed for you.</p></div></section><section class="band"><div class="in two"><form id="f" action="${e(c.formAction)}" method="post"><label for="name">Name<input id="name" name="name" autocomplete="name" required></label><label for="email">Email<input id="email" name="email" type="email" autocomplete="email" required></label><label for="year">Class year<input id="year" name="class_year" inputmode="numeric" pattern="(19|20)[0-9]{2}" title="Four-digit year, such as 2012"></label><label for="topic">I would like to<select id="topic" name="topic"><option>Support a fund</option><option>Mentor a student</option><option>Sponsor an event</option><option>Join an event</option><option>Update my details</option><option>Share some news</option><option>Suggest a practice test</option></select></label><label for="msg">Message<textarea id="msg" name="message" rows="5"></textarea></label><label class="trap" aria-hidden="true">Leave empty<input name="_gotcha" tabindex="-1" autocomplete="off"></label><label class="ok" for="ok"><input id="ok" name="consent" value="yes" type="checkbox" required><span>The alumni office may use these details to reply to me. See the <a href="privacy.html">privacy page</a>.</span></label><button class="btn">Send</button><p id="said" role="status"></p></form><div><h2>What happens next</h2><p>The alumni office reads every message and replies by email.</p><p>We publish news about you only after checking it with you or with a public source.</p><p>You can also write to ${e(c.contactEmail)}.</p></div></div></section>
<script>{const f=document.getElementById('f'),s=document.getElementById('said'),b=f.querySelector('button');f.onsubmit=async v=>{v.preventDefault();if(!f.getAttribute('action')){s.textContent='This is a demo, so your message was not sent or saved.';return}b.disabled=true;s.textContent='Sending…';try{const r=await fetch(f.action,{method:'POST',body:new FormData(f),headers:{Accept:'application/json'}});if(!r.ok)throw 0;f.reset();s.textContent='Thank you. Your message has been sent.'}catch{s.textContent='Your message was not sent. Please try again, or email us.'}b.disabled=false}}</script>`
});
for (const a of authors) page(`author-${a.slug}.html`, {
  kind: 'info', title: `${a.name}, author`, description: `${a.role}. Read about ${a.name} and the alumni stories they have written for ${c.name}.`,
  schema: [{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: { ...authorLd(a), description: a.bio } }],
  body: `<section class="page"><div class="in"><h1>${e(a.name)}</h1><p>${e(a.role)}</p></div></section><div class="band in story"><p>${e(a.bio)}</p>${/^https:/.test(a.link || '') ? `<p><a href="${e(a.link)}" rel="noopener">Professional profile</a></p>` : ''}<h2>Stories</h2>${stories.filter(s => authorOf(s) === a).slice(0, 20).map(s => `<p><a href="${link(s)}">${e(s.title)}</a></p>`).join('')}</div>`
});
page('about.html', {
  kind: 'info', title: 'About this site and how we check news', description: 'Who runs this alumni site, how stories are checked, how to ask for a correction, and who owns the content.',
  body: `<section class="page"><div class="in"><h1>About this site</h1><p>${e(c.description)}</p></div></section><div class="band in story"><h2>How we check stories</h2><p>A person reads and approves every story. We check it with the person named or with a public source, and link to that source. A daily search helps us find news, but it cannot publish anything by itself.</p><h2>Corrections</h2><p>If something is wrong, write to ${e(c.contactEmail)}. We correct the story and change its updated date.</p><h2>Copyright</h2><p>Stories on this site are written in our own words. Please ask before you republish them. If you think we have used your work without permission, write to the same address and we will review it.</p><h2>Who writes here</h2>${authors.map(a => `<p><a href="author-${a.slug}.html">${e(a.name)}</a>, ${e(a.role)}</p>`).join('')}</div>`
});
page('privacy.html', {
  kind: 'info',  title: 'Privacy', description: 'What this alumni website collects, why it is collected and how to ask for a change or removal.', index: false,
  body: `<section class="page"><div class="in"><h1>Privacy</h1></div></section><div class="band in story"><p>The form collects your name, email, class year and message so that the alumni office can reply to you.</p><p>We do not publish contact details, donation amounts or personal wealth. A gift is announced only when the donor agrees.</p>${c.adsenseClient ? '<p>Google and other companies use cookies to show ads based on your visits to this and other sites. You can turn off personalised ads in <a href="https://adssettings.google.com">Google Ads Settings</a>.</p>' : ''}<p>To correct or remove something about you, write to ${e(c.contactEmail)}.</p><p class="meta">Starter text. Have your institution review it before the site goes public.</p></div>`
});
page('404.html', { title: 'Page not found', description: 'This page is not here. Go to the home page or read the latest alumni stories.', index: false, body: `<section class="page"><div class="in"><h1>This page isn't here</h1><p><a href="index.html">Go to the home page</a></p></div></section>` });

fs.copyFileSync('src/style.css', `${out}/style.css`);
const listed = c.demo ? [] : pages.filter(p => p.index && !p.hold);
fs.writeFileSync(`${out}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${listed.map(p => `<url><loc>${e(urlOf(p.file))}</loc>${p.date ? `<lastmod>${p.date}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(`${out}/robots.txt`, `User-agent: *\nDisallow: /admin\n\nSitemap: ${base}sitemap.xml\n`);
fs.writeFileSync(`${out}/feed.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${e(c.name)}</title><link>${e(base)}</link><description>${e(c.description)}</description><language>${e(c.language.toLowerCase())}</language><copyright>${e(`© ${now.getFullYear()} ${c.name}`)}</copyright><lastBuildDate>${now.toUTCString()}</lastBuildDate><atom:link href="${e(base)}feed.xml" rel="self" type="application/rss+xml"/>\n${stories.slice(0, 20).map(s => `<item><title>${e(s.title)}</title><link>${e(urlOf(link(s)))}</link><guid isPermaLink="true">${e(urlOf(link(s)))}</guid><pubDate>${new Date(s.date).toUTCString()}</pubDate><category>${e(s.category)}</category><description>${e(s.summary)}</description></item>`).join('\n')}\n</channel></rss>\n`);
fs.writeFileSync(`${out}/${key}.txt`, key);
if (ads) fs.writeFileSync(`${out}/ads.txt`, `google.com, ${c.adsenseClient.replace('ca-', '')}, DIRECT, f08c47fec0942fa0\n`);

// Score every page with the 20-point check and save the result for the admin page.
const read = pages.map(p => ({ ...p, f: facts(fs.readFileSync(`${out}/${p.file}`, 'utf8')) })), pub = read.filter(p => p.index);
const twin = s => { const t = stories.find(o => o !== s && overlap(textOf(s), textOf(o)) > .25); return t ? `"${t.title}"` : ''; };
const report = { at: now.toISOString(), pages: pub.map(p => {
  const s = p.kind === 'story' && stories.find(o => link(o) === p.file), local = p.f.links.filter(l => !/^(https?:|mailto:|tel:|#)/.test(l)).map(l => l.split(/[?#]/)[0]);
  const r = check(p.f, { kind: p.kind, demo: c.demo, titles: pub.map(q => q.f.title), descs: pub.map(q => q.f.desc), broken: local.filter(l => l !== 'admin.html' && !fs.existsSync(`${out}/${l}`)), similar: s ? twin(s) : undefined, copied: s && s.source && status[`story-${s.slug}`]?.copied !== undefined ? status[`story-${s.slug}`].copied > .3 : undefined, count: s ? words(textOf(s)).length : p.file.startsWith('test-') ? words(JSON.stringify(tests.find(t => p.file === `test-${t.slug}.html`))).length : undefined, topic: s?.keywords?.main, source: s?.source, listed: c.demo ? undefined : !p.hold, google: status[p.file.replace('.html', '')]?.google });
  return { file: p.file, url: urlOf(p.file), title: p.title, slug: s ? s.slug : '', score: r.score, groups: r.groups, held: !!p.hold, checks: r.list.map(({ name, ok, note, critical }) => ok === false ? { name, ok, note, critical } : { name, ok }) };
}) };
report.groups = Object.fromEntries(['Technical', 'Content', 'On-page', 'Indexing', 'Trust', 'Speed'].map(g => [g, report.pages.filter(p => g in p.groups)]).filter(([, a]) => a.length).map(([g, a]) => [g, Math.round(a.reduce((n, p) => n + p.groups[g], 0) / a.length)]));
report.score = Math.round(report.pages.reduce((a, p) => a + p.score, 0) / report.pages.length);
fs.writeFileSync('content/seo-report.json', JSON.stringify(report, null, 1) + '\n');
const more = { stories: json('content/stories.json'), tests: json('content/tests.json'), keywords: json('content/keywords.json'), fixes: json('content/fixes.json'), authors, report, log: json('content/agent-log.json'), status, compare: json('content/compare.json') };
fs.writeFileSync(`${out}/admin.html`, adminPage({ css, preview, repo: process.env.GITHUB_REPOSITORY || '', data: { config: c, stories, funds, events: json('content/events.json'), inbox: json('content/inbox.json'), ...more } }));
console.log(`SEO score ${report.score}/100. Built ${pages.length} pages${c.demo ? ' (demo: search engines are told not to index)' : ''}.`);
