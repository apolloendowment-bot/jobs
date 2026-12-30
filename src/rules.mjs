// Shared by the agent and the admin page.
import { draftChecks } from './seo.mjs';
export const slugify = s => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60).replace(/-$/, '') || 'item';
export function freeSlug(title, list) { const root = slugify(title); let slug = root, n = 2; while (list.some(s => s.slug === slug)) slug = `${root}-${n++}`; return slug; }
export function approveItem(i, stories, { title, text, person = '', classYear = '', topic = '' }, today) {
  title = title.trim(); text = text.trim(); classYear = String(classYear).trim();
  if (title.length < 10 || text.length < 50) throw new Error('Write a headline (10 or more characters) and a summary (50 or more characters) in your own words.');
  if ((i.text || '').toLowerCase().includes(text.toLowerCase())) throw new Error('That summary is copied from the source. Please rewrite it in your own words.');
  if (classYear && !/^(19|20)\d\d$/.test(classYear)) throw new Error('Class year must have four digits.');
  const slug = freeSlug(title, stories), summary = text.length <= 155 ? text : text.slice(0, 152).replace(/\s+\S*$/, '') + '…';
  const s = { slug, title, person: person.trim(), classYear: classYear ? +classYear : null, category: i.kind, date: today, summary, body: text.split(/\n+/), source: i.link, sourceName: new URL(i.link).hostname.replace(/^www\./, ''), share: true, keywords: { main: topic.trim(), related: [] } };
  if (draftChecks(s, stories).some(c => c.critical && !c.ok)) s.draft = true;
  stories.push(s);
  i.status = 'approved'; i.slug = slug;
  return s;
}
export function liveProblems(d) {
  const p = [], n = ['stories', 'funds', 'events', 'authors', 'tests'].map(k => (d[k] || []).filter(x => x.sample).length).reduce((a, b) => a + b, 0);
  if (n) p.push(`${n} sample item(s) are still on the site. Delete each one, or replace it with real details and untick its sample box.`);
  if (/neem valley/i.test([d.config.name, d.config.shortName, d.config.description].join())) p.push('The sample college name is still in the site name, short name or description in Settings.');
  if (/@example\.(org|com)$/i.test(d.config.contactEmail)) p.push('The contact email is still the sample one.');
  if (!d.config.permissionConfirmed) p.push("Confirm that the institution has approved this site and the use of its name.");
  return p;
}
