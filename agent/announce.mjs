// After the site is live: notifies IndexNow of changed pages and queues posts in Buffer. Does nothing in demo mode.
import fs from 'node:fs';
import crypto from 'node:crypto';
import { read, save, storyFile, siteUrl, indexKey, log } from './lib.mjs';
const c = read('site.config.json'), base = siteUrl(c), key = indexKey(c), dry = process.argv.includes('--dry-run');
const stories = read('content/stories.json').filter(s => !s.draft), shared = read('content/shared.json'), pinged = read('content/pinged.json');
let bad = 0;
export const postText = (s, n) => {
  const l = `${base}${storyFile(s).replace('.html', '')}?utm_source=${n}&utm_medium=social&utm_campaign=alumni_stories`;
  if (n === 'x') { const room = 280 - 24 - 1; return `${s.title.length > room ? s.title.slice(0, room - 1) + '…' : s.title}\n${l}`; }
  if (n === 'facebook') return `${s.title}\n\n${s.summary}\n\nWere you in the same class? Say hello in the comments.\n${l}`;
  return `${s.title}\n\n${s.summary}\n\nRead the story: ${l}`;
};
if (c.demo && !dry) { console.log('Demo mode: nothing was sent. Set "demo" to false when the site is real.'); log('Search notices and posts', true, 'Off in demo mode.'); process.exit(0); }

const urls = {};
for (const f of fs.readdirSync('dist').filter(f => f.endsWith('.html') && !['404.html', 'privacy.html', 'admin.html'].includes(f) && !fs.readFileSync('dist/' + f, 'utf8').includes('name="robots" content="noindex"'))) urls[base + (f === 'index.html' ? '' : f.replace(/\.html$/, ''))] = crypto.createHash('sha256').update(fs.readFileSync('dist/' + f)).digest('hex').slice(0, 16);
const changed = Object.keys(urls).filter(u => pinged[u] !== urls[u]);
if (dry) console.log(`Would notify IndexNow of ${changed.length} page(s).`);
else if (changed.length) {
  try {
    for (let i = 0; i < changed.length; i += 10000) {
      const urlList = changed.slice(i, i + 10000);
      const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: new URL(base).host, key, keyLocation: `${base}${key}.txt`, urlList }) });
      if (!r.ok) throw new Error('answered ' + r.status);
      urlList.forEach(u => pinged[u] = urls[u]); save('content/pinged.json', pinged);
    }
    console.log(`IndexNow told about ${changed.length} page(s).`);
  } catch (x) { bad++; console.error('IndexNow failed: ' + x.message); }
}

const channels = (c.bufferChannels || (dry ? 'linkedin:demo,facebook:demo,x:demo' : '')).split(',').map(x => x.trim().split(':')).filter(x => x[1]);
for (const s of stories.filter(s => s.share || dry)) for (const [n, id] of channels) {
  const done = `${s.slug}/${n}`; if (shared[done]) continue;
  const text = postText(s, n);
  if (dry) { console.log(`\n--- ${n} ---\n${text}`); continue; }
  if (!process.env.BUFFER_API_KEY) break;
  // Text posts only. Instagram and YouTube need media, so post those by hand.
  const query = `mutation { createPost(input: { text: ${JSON.stringify(text)}, channelId: ${JSON.stringify(id)}, schedulingType: automatic, mode: addToQueue${n === 'facebook' ? ', metadata: { facebook: { type: post } }' : ''} }) { ... on PostActionSuccess { post { id } } ... on MutationError { message } } }`;
  try {
    const r = await fetch('https://api.buffer.com', { method: 'POST', headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.BUFFER_API_KEY }, body: JSON.stringify({ query }) });
    const j = await r.json(), id2 = j.data?.createPost?.post?.id;
    if (!id2) throw new Error(j.data?.createPost?.message || j.errors?.[0]?.message || 'answered ' + r.status);
    shared[done] = id2; save('content/shared.json', shared); console.log(`Queued ${done}`);
  } catch (x) { bad++; console.error(`Buffer did not take ${done}: ${x.message}`); }
}
if (!dry) log('Search notices and posts', !bad, bad ? `${bad} problem(s). See the run on GitHub.` : `${changed.length} changed page(s) sent to IndexNow.`);
if (bad) process.exitCode = 1;
