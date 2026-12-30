// Builds admin.html. The page holds no password: it saves to GitHub with a key that you paste in, kept in memory only.
import fs from 'node:fs';
const samples = [
  { id: 'sample01', status: 'waiting', kind: 'New position', title: 'Neem Valley College graduate appointed head of a public library network', link: 'https://news.example.com/library-network', text: 'Sample news item, shown only while you try the admin page.', suggest: ['public library network', 'college graduate'], date: '2026-12-28' },
  { id: 'sample02', status: 'waiting', kind: 'Fund news', title: 'Neem Valley College opens applications for travel grants', link: 'https://news.example.com/travel-grants', text: 'Sample news item, shown only while you try the admin page.', date: '2026-12-27' }];
export function adminPage({ css, preview, repo, data }) {
  const code = f => fs.readFileSync(f, 'utf8').replace(/^export /gm, '').replace(/^import .*$/gm, '');
  const rules = code('src/seo.mjs') + code('src/rules.mjs'), app = fs.readFileSync('src/admin-app.js', 'utf8') + fs.readFileSync('src/admin-seo.js', 'utf8');
  const seed = JSON.stringify({ ...data, tryInbox: samples, repo, preview }).replace(/</g, '\\u003c');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Alumni site admin</title>
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">
${preview ? '' : `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; connect-src https://api.github.com; form-action 'none'; base-uri 'none'">\n`}<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Mukta:wght@400;500;600&family=Rozha+One&display=swap">
<link rel="stylesheet" href="style.css?v=${css}">
<style>
.tabs{display:flex;flex-wrap:wrap;gap:8px}.tabs button{min-height:44px;padding:0 16px;border:1.5px solid var(--ink);border-radius:4px;background:transparent;color:var(--ink);font:500 16px Mukta,sans-serif;cursor:pointer}.tabs button[aria-pressed=true]{background:var(--ink);color:var(--sun)}
.wrap{display:grid;gap:24px;padding-bottom:140px;padding-top:36px}.row{border-top:1px solid var(--line);padding-block:18px;display:grid;gap:14px}.row header{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px 24px}.row header>div:first-child{flex:1 1 280px}.row h3{overflow-wrap:anywhere}.fields{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:16px 24px}.fields .w{grid-column:1/-1}.small{min-height:44px;padding:0 18px;font-size:16px}.tag{color:var(--act);font-weight:600}
.save{position:fixed;inset:auto 0 0;background:var(--deep);color:#fdebd0;z-index:5}.save .in{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px 24px;padding-block:14px}.save .btn{background:#ffb71b;border-color:#ffb71b;color:#2b0814}.save .btn.alt{background:transparent;color:#fdebd0;border-color:#fdebd0}.btn:disabled{opacity:.5;cursor:default}#msg{white-space:pre-line;flex:1 1 260px}.hint{color:var(--soft);font-weight:400;font-size:15px}ul,ol{margin:0;padding-left:22px;display:grid;gap:8px}
.panel{background:var(--tint);padding:20px;border-radius:4px;display:grid;gap:14px}.chips{display:flex;flex-wrap:wrap;gap:8px}.chips button,.link{min-height:44px;padding:0 14px;border:1.5px solid var(--act);border-radius:4px;background:var(--bg);color:var(--ink);font:500 16px Mukta,sans-serif;cursor:pointer;text-align:left}.big{font:400 56px/1 "Rozha One",Georgia,serif}.bars{display:grid;gap:10px}.bars>div{display:grid;grid-template-columns:100px minmax(0,1fr) 40px;gap:12px;align-items:center}.panel p{max-width:none}details.row{display:block;padding-block:4px}details.row>:not(summary){margin-block:8px 14px}summary{cursor:pointer;padding-block:9px;font-weight:600}pre{background:var(--tint);padding:16px;overflow-x:auto;font-size:14px;margin:0}.stat{font-weight:600}
</style>
</head>
<body>
<header class="top"><div class="in"><span class="logo">Site admin</span><nav><a href="index.html">View site</a></nav></div></header>
<section class="page" style="padding-block:20px 28px"><div class="in"><h1 id="h">Sign in</h1><div class="tabs" id="tabs" role="group" aria-label="Sections"></div></div></section>
<main class="in wrap" id="main"></main>
<div class="save" id="save" hidden><div class="in"><p id="msg" role="status"></p><div class="btns"><button class="btn alt small" id="drop">Discard changes</button><button class="btn small" id="go">Publish changes</button></div></div></div>
<script type="application/json" id="seed">${seed}</script>
<script>{
${rules}
${app}
}</script>
</body>
</html>
`;
}
