// Sends one GitHub issue for everything that happened in this run. GitHub emails it to the people named in Settings.
import fs from 'node:fs';
import { read, siteUrl } from './lib.mjs';
if (!fs.existsSync('notices.json')) process.exit(0);
const c = read('site.config.json'), n = read('notices.json'), repo = process.env.GITHUB_REPOSITORY, owner = repo?.split('/')[0], boss = n.some(x => x.to === 'superadmin');
const name = u => (u || '').replace(/^@/, '').match(/^[\w-]+$/)?.[0], people = [...new Set([name(c.adminUser) || owner, ...(boss ? [name(c.superadminUser) || owner] : [])])];
const body = `${people.map(p => '@' + p).join(' ')}\n\n${n.map(x => `### ${x.title}\n${x.lines.map(l => '- ' + l).join('\n')}`).join('\n\n')}\n\n[Open the admin page](${siteUrl(c)}admin.html)`;
const r = await fetch(`https://api.github.com/repos/${repo}/issues`, { method: 'POST', headers: { authorization: 'Bearer ' + process.env.GITHUB_TOKEN, accept: 'application/vnd.github+json' }, body: JSON.stringify({ title: `${c.shortName}: ${n[0].title}${n.length > 1 ? ` and ${n.length - 1} more` : ''}`.slice(0, 200), body: body.slice(0, 60000) }) });
if (!r.ok) { console.error('GitHub did not accept the notice: ' + r.status); process.exitCode = 1; }
