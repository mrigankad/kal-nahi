import { randomBytes } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import makeWASocket, { Browsers, DisconnectReason, downloadMediaMessage, jidNormalizedUser, useMultiFileAuthState, type WAMessage, type WASocket } from 'baileys';
import pino from 'pino';
import { hear } from '../lib/sarvam';
import type { Incoming } from './phone';
import type { File, Item } from './types';

type Settings = { dir: string; owner: string; people: string[]; onOwner: (m: Incoming) => void; onItem: (i: Item) => void; onLink: (s: Link) => void };
export type Link = { state: 'off' | 'scan' | 'on'; qr?: string };
const digits = (jid?: string | null) => (jid?.endsWith('@s.whatsapp.net') ? jid.split(/[:@]/)[0] : '');

/**
 * WhatsApp as a linked device, through Baileys. This is not an official WhatsApp product, so use a spare number.
 * It writes only to the owner, and to people on the list after the owner says yes. Every other chat is ignored.
 */
export function whatsapp(s: Settings) {
  let sock: WASocket | null = null, closed = false;
  const mine = new Set<string>(), log = pino({ level: 'silent' });
  const send = async (to: string, text: string) => {
    if (to !== s.owner && !s.people.includes(to)) throw new Error('that number is not on the list');
    if (!sock) throw new Error('WhatsApp is not connected');
    const r = await sock.sendMessage(`${to}@s.whatsapp.net`, { text });
    if (r?.key.id) mine.add(r.key.id);
  };
  const save = async (m: WAMessage, type: string): Promise<File> => {
    const path = join(s.dir, 'files', `wa-${randomBytes(6).toString('hex')}.${type.split('/')[1].split(';')[0]}`);
    writeFileSync(path, await downloadMediaMessage(m, 'buffer', {}));
    return { name: 'photo', type, path };
  };
  async function take(m: WAMessage) {
    const c = m.message, from = digits(m.key.remoteJid) || digits(m.key.remoteJidAlt);
    if (!c || !from || mine.has(m.key.id ?? '')) return;
    const self = digits(jidNormalizedUser(sock?.user?.id)) === s.owner;
    // With a spare number the owner writes to it. With the owner's own number only the chat with themselves is read.
    const isOwner = from === s.owner && (self ? m.key.fromMe === true : !m.key.fromMe);
    if (!isOwner && (m.key.fromMe || !s.people.includes(from))) return;
    const at = Number(m.messageTimestamp ?? 0) * 1000 + 999;
    let text = c.conversation ?? c.extendedTextMessage?.text ?? c.imageMessage?.caption ?? c.documentMessage?.caption ?? '';
    const doc = c.imageMessage ?? c.documentMessage, type = doc?.mimetype?.split(';')[0] ?? '';
    const file = ['image/jpeg', 'image/png', 'application/pdf'].includes(type) && Number(doc?.fileLength ?? 0) < 10_000_000 ? await save(m, type) : undefined;
    const voice = !!c.audioMessage && (c.audioMessage.seconds ?? 0) <= 30;
    if (voice) text = (await hear(new Blob([new Uint8Array(await downloadMediaMessage(m, 'buffer', {}) as Buffer)], { type: 'audio/ogg' }), 'answer.ogg')).transcript;
    if (!text.trim() && !file) return;
    if (isOwner) return s.onOwner({ text, at, file, voice });
    s.onItem({ id: `wa-${m.key.id}`, source: 'message', from: { name: (m.pushName ?? from).slice(0, 80), address: from }, subject: '', text: text.slice(0, 4000), at: new Date(at).toISOString(), files: file ? [file] : [] });
  }
  async function open() {
    const { state, saveCreds } = await useMultiFileAuthState(join(s.dir, 'whatsapp'));
    const now = (sock = makeWASocket({ auth: state, logger: log, browser: Browsers.windows('Chrome'), syncFullHistory: false, shouldSyncHistoryMessage: () => false, markOnlineOnConnect: false }));
    now.ev.on('creds.update', saveCreds);
    now.ev.on('messages.upsert', ({ messages, type }) => { if (type === 'notify') for (const m of messages) void take(m).catch((e) => console.error('[whatsapp]', e instanceof Error ? e.message : e)); });
    now.ev.on('connection.update', ({ connection, qr, lastDisconnect }) => {
      if (qr) s.onLink({ state: 'scan', qr });
      if (connection === 'open') s.onLink({ state: 'on' });
      if (connection !== 'close' || closed) return;
      s.onLink({ state: 'off' });
      const code = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
      // Unlinked from the phone: the old sign-in is useless, so it is removed and a new code is shown.
      if (code === DisconnectReason.loggedOut) rmSync(join(s.dir, 'whatsapp'), { recursive: true, force: true });
      setTimeout(() => void open().catch((e) => console.error('[whatsapp]', e.message)), 4000);
    });
  }
  return { open, send, toOwner: (text: string) => send(s.owner, text), close: () => { closed = true; sock?.end(undefined); } };
}
