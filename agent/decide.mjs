// Approves or skips one inbox item without the admin page. Reads ITEM, DECISION, HEADLINE, SUMMARY, PERSON and CLASS_YEAR.
import { read, save } from './lib.mjs';
import { approveItem } from '../src/rules.mjs';
const v = process.env, stop = m => { console.error(m); process.exit(1); };
const inbox = read('content/inbox.json'), stories = read('content/stories.json');
const i = inbox.find(x => x.id === (v.ITEM || '').trim());
if (!i) stop('No inbox item has that id.');
if (i.status !== 'waiting') stop(`That item is already ${i.status}.`);
if (v.DECISION === 'skip') i.status = 'skipped';
else if (v.DECISION === 'approve') try { const s = approveItem(i, stories, { title: v.HEADLINE || '', text: v.SUMMARY || '', person: v.PERSON, classYear: v.CLASS_YEAR, topic: v.TOPIC }, new Date().toISOString().slice(0, 10)); if (s.draft) console.log('Saved as a draft. Add more detail in the admin page before it can go live.'); } catch (x) { stop(x.message); }
else stop('Decision must be approve or skip.');
save('content/inbox.json', inbox); save('content/stories.json', stories);
console.log(`${i.id}: ${i.status}`);
