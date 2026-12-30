import fs from 'node:fs';
import crypto from 'node:crypto';
export const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const save = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 2) + '\n');
export const storyFile = s => `story-${s.slug}.html`;
// With no address in the settings, use the free GitHub Pages address of this repository.
export const siteUrl = c => {
  const [o, r] = (process.env.GITHUB_REPOSITORY || '').toLowerCase().split('/');
  const u = c.url || (r ? `https://${o}.github.io/${r === `${o}.github.io` ? '' : r + '/'}` : 'https://example.org/');
  return u.endsWith('/') ? u : u + '/';
};
export const indexKey = c => c.indexNowKey || crypto.createHash('sha256').update('indexnow ' + siteUrl(c)).digest('hex').slice(0, 32);
const ent = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = s => s.replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (m, k) => {
  if (k[0] !== '#') return ent[k.toLowerCase()] ?? m;
  const n = /^#x/i.test(k) ? parseInt(k.slice(2), 16) : +k.slice(1);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
export const plain = s => decode(decode(String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')).replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();
export function cleanLink(l) {
  try {
    let u = new URL(plain(l));
    if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname === '/url') u = new URL(u.searchParams.get('url') || u.searchParams.get('q'));
    if (!/^https?:$/.test(u.protocol)) return '';
    [...u.searchParams.keys()].filter(k => /^(utm_|fbclid|gclid)/.test(k)).forEach(k => u.searchParams.delete(k));
    u.hash = ''; return u.href;
  } catch { return ''; }
}
export function parseFeed(xml) {
  const tag = (b, t) => (b.match(new RegExp(`<${t}(?:\\s[^>]*)?>([\\s\\S]*?)</${t}>`, 'i')) || [])[1] || '';
  return (xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) || []).map(b => {
    const d = new Date(plain(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated')));
    return { title: plain(tag(b, 'title')), link: cleanLink(tag(b, 'link') || (b.match(/<link[^>]*href=["']([^"']+)/i) || [])[1] || ''), text: plain(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')).slice(0, 300), date: isNaN(d) ? '' : d.toISOString().slice(0, 10) };
  }).filter(i => i.title && i.link);
}
export function kind(t) {
  if (/scholarship|endow|donat|\bfunds?\b|grant|\bgift/i.test(t)) return 'Fund news';
  if (/reunion|meetup|convocation|alumni (day|meet)/i.test(t)) return 'Event news';
  if (/appoint|joins|named|promoted|new (ceo|director|head|chair)|takes charge/i.test(t)) return 'New position';
  return 'Achievement';
}
// Shows each step's last result in the SEO tab.
export function log(step, ok, text) { const f = 'content/agent-log.json', d = fs.existsSync(f) ? read(f) : { steps: {} }; d.steps[step] = { at: new Date().toISOString(), ok, text }; save(f, d); }
// Collects news for the one email sent at the end of a run. to: 'admin' or 'superadmin'.
export function notice(title, lines, to = 'admin') { const f = 'notices.json', d = fs.existsSync(f) ? read(f) : []; d.push({ title, lines, to }); save(f, d); }
export const safe = s => String(s).replace(/([\\`*_{}\[\]<>()#|])/g, '\\$1').replace(/@/g, '@\u200b');
export const hoursSince = t => (Date.now() - new Date(t)) / 36e5;
