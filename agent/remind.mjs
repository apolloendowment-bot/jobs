// Reminds the admin, then the superadmin, about news that nobody has answered. Never publishes by itself.
import { read, save, notice, log, safe, hoursSince } from './lib.mjs';
const c = read('site.config.json'), box = read('content/inbox.json'), wait = box.filter(i => i.status === 'waiting' && i.foundAt);
const late = wait.filter(i => !i.escalated && hoursSince(i.foundAt) >= c.escalateHours), slow = wait.filter(i => !i.reminded && !late.includes(i) && hoursSince(i.foundAt) >= c.remindHours);
const line = i => `${safe(i.title)}. Found ${Math.floor(hoursSince(i.foundAt))} hours ago. Source: ${i.link}`;
if (slow.length) notice(`Reminder: ${slow.length} item(s) still to approve`, slow.map(line));
if (late.length) notice(`No answer after ${c.escalateHours} hours: ${late.length} item(s)`, late.map(line), 'superadmin');
slow.forEach(i => i.reminded = true); late.forEach(i => i.reminded = i.escalated = true);
save('content/inbox.json', box); log('Reminders', true, `${wait.length} item(s) waiting.`);
