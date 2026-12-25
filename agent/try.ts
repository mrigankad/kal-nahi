// Runs the practice mailbox with real Sarvam calls and answers made up here. Nothing leaves this computer except the reading itself.
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Agent } from './agent';
import { practice } from './mail/practice';
import { Store } from './store';
import { browser } from './web';

const dir = mkdtempSync(join(tmpdir(), 'kal-nahi-')), store = new Store(dir), web = browser(dir, false);
const agent = new Agent({ store, mailbox: practice(join(import.meta.dirname, 'practice'), join(dir, 'out')), web, owner: 'Ananya Rao' });
const PAPER = process.argv[2];
const tried = new Set<string>();
const end = Date.now() + 85_000;
void agent.round();
while (Date.now() < end) {
  await new Promise((r) => setTimeout(r, 300));
  for (const t of store.tasks) {
    const a = t.ask;
    if (t.state !== 'waiting' || !a || tried.has(a.id)) continue;
    tried.add(a.id);
    const file = a.kind === 'paper' && PAPER ? { name: 'photo.png', type: 'image/png', path: PAPER } : undefined;
    console.log(`? ${t.id} [${a.kind}] ${a.text.replace(/\n+/g, ' / ')} ${JSON.stringify(a.options)}`);
    console.log(`  -> ${await agent.answer(a.id, { text: a.kind === 'approve' ? 'send' : a.options[0] ?? 'yes', via: 'whatsapp', at: '', file })}`);
  }
  if (store.tasks.length && store.tasks.every((t) => ['sent', 'done', 'stopped', 'failed', 'later'].includes(t.state))) break;
}
for (const t of [...store.tasks].reverse()) console.log(`\n${t.id} ${t.state} due ${t.due ?? '-'}\n${t.steps.map((s) => `  ${s.what}: ${s.text.replace(/\n+/g, ' / ').slice(0, 260)}`).join('\n')}`);
console.log('\nsent files:', readdirSync(join(dir, 'out')).map((f) => { const d = JSON.parse(readFileSync(join(dir, 'out', f), 'utf8')); return `${f} to ${d.to} with ${d.files.length} file(s)`; }));
await web.close(); process.exit(0);
