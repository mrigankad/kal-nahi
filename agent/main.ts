import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { Agent } from './agent';
import { imap } from './mail/imap';
import { practice } from './mail/practice';
import { Phone } from './phone';
import { serve, type Status } from './server';
import { Store } from './store';
import type { Mailbox } from './types';
import { browser } from './web';
import { whatsapp } from './whatsapp';

const e = process.env, isPractice = process.argv.includes('--practice');
const need = (k: string) => { const v = e[k]?.trim(); if (!v) { console.error(`${k} is missing. See agent/README.md`); process.exit(1); } return v; };
need('SARVAM_API_KEY');
const dir = e.AGENT_DIR ?? join(homedir(), '.kal-nahi', isPractice ? 'practice' : 'mine');
mkdirSync(dir, { recursive: true });

const store = new Store(dir), web = browser(dir, e.SHOW_BROWSER === '1');
const status: Status = { mailbox: '', practice: isPractice, link: { state: 'off' } };
const owner = isPractice ? 'Ananya Rao' : need('OWNER_NAME');
const inbox: Mailbox = isPractice
  ? practice(join(import.meta.dirname, 'practice'), join(dir, 'sent'))
  : imap({ user: need('MAIL_USER'), pass: need('MAIL_APP_PASSWORD'), imap: e.MAIL_IMAP ?? 'imap.gmail.com', smtp: e.MAIL_SMTP ?? 'smtp.gmail.com', folder: e.MAIL_FOLDER ?? 'INBOX', days: Number(e.MAIL_DAYS ?? 3), files: join(dir, 'files') }, store.has);
status.mailbox = inbox.name;

const number = (v?: string) => (v ?? '').replace(/\D/g, '');
const me = number(e.WHATSAPP_ME);
let wa: ReturnType<typeof whatsapp> | null = null;
// A reply goes back the way the message came.
const mailbox: Mailbox = { name: inbox.name, fresh: () => inbox.fresh(), send: (item, d) => (item.source === 'message' ? wa!.send(item.from.address, d.body) : inbox.send(item, d)) };
const agent = new Agent({ store, mailbox, web, owner });

let going = false;
async function round() {
  if (going) return;
  going = true;
  try { await agent.round(); status.trouble = undefined; } catch (x) { console.error('[agent]', x instanceof Error ? x.message : x); status.trouble = 'I could not open the mailbox.'; }
  going = false; status.checkedAt = new Date().toISOString(); void server.tell();
}
const server = serve(Number(e.AGENT_PORT ?? 3041), dir, agent, store, status, () => void round());
if (me) {
  const phone = new Phone(agent, store, (t) => wa!.toOwner(t));
  wa = whatsapp({ dir, owner: me, people: (e.WHATSAPP_PEOPLE ?? '').split(',').map(number).filter(Boolean), onOwner: (m) => void phone.hear(m), onItem: (i) => { if (!store.has(i.id)) { agent.take(i); void round(); } }, onLink: (l) => { status.link = l; void server.tell(); if (l.state === 'on') void phone.update(); console.log(`WhatsApp: ${l.state === 'scan' ? 'scan the code on the Agent page' : l.state}`); } });
  store.watch(() => { if (status.link.state === 'on') void phone.update(); });
  await wa.open();
}
console.log(`Kal Nahi agent: ${inbox.name}. Open http://localhost:3040/agent`);
void round();
const timer = setInterval(() => void round(), Number(e.CHECK_MINUTES ?? 2) * 60_000);
const stop = async () => { clearInterval(timer); wa?.close(); server.close(); await web.close(); await inbox.close?.(); process.exit(0); };
process.on('SIGINT', () => void stop()); process.on('SIGTERM', () => void stop());
