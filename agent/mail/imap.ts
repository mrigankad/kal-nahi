import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ImapFlow } from 'imapflow';
import nodemailer from 'nodemailer';
import PostalMime from 'postal-mime';
import { READABLE } from '../letter';
import type { File, Item, Mailbox } from '../types';

type Settings = { user: string; pass: string; imap: string; smtp: string; folder: string; days: number; files: string };

const plain = (html: string) => html.slice(0, 200_000).replace(/<(style|script|head)\b[^>]*>[^]*?<\/\1>/gi, ' ').replace(/<(?:br|\/p|\/div|\/tr|\/li)\b[^>]*>/gi, '\n').replace(/<[^>]{0,2000}>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
const when = (d?: string) => { const t = new Date(d ?? ''); return (Number.isNaN(+t) ? new Date() : t).toISOString(); };

/** One raw email in our own shape. Null when it is from the owner or nobody. Only files Sarvam can read are kept. */
export async function toItem(source: Uint8Array, s: Pick<Settings, 'user' | 'files'>, fallback: string): Promise<Item | null> {
  const p = await PostalMime.parse(source, { attachmentEncoding: 'arraybuffer' });
  const who = p.from, id = 'mail-' + createHash('sha256').update(p.messageId ?? fallback).digest('hex').slice(0, 14);
  if (!who?.address || who.address.toLowerCase() === s.user.toLowerCase()) return null;
  const files: File[] = [];
  for (const [i, a] of p.attachments.filter((x) => READABLE.includes(x.mimeType) && !x.related && (x.content as ArrayBuffer).byteLength < 10_000_000).slice(0, 3).entries()) {
    const path = join(s.files, `${id}-${i}.${a.mimeType.split('/')[1]}`);
    writeFileSync(path, Buffer.from(a.content as ArrayBuffer)); files.push({ name: (a.filename ?? 'letter').slice(0, 80), type: a.mimeType, path });
  }
  return { id, source: 'mail', from: { name: (who.name || who.address).slice(0, 80), address: who.address }, subject: (p.subject ?? '').slice(0, 200), text: (p.text || plain(p.html ?? '')).slice(0, 8000), at: when(p.date), files, thread: p.messageId };
}

/** Any mailbox that allows an app password. It only reads: nothing is marked as read, moved or deleted. */
export function imap(s: Settings, seen: (id: string) => boolean): Mailbox {
  const post = nodemailer.createTransport({ host: s.smtp, port: 465, secure: true, auth: { user: s.user, pass: s.pass } });
  return {
    name: s.user,
    async fresh() {
      const box = new ImapFlow({ host: s.imap, port: 993, secure: true, auth: { user: s.user, pass: s.pass }, logger: false });
      const out: Item[] = [];
      await box.connect();
      try {
        const lock = await box.getMailboxLock(s.folder, { readOnly: true });
        try {
          const uids = (await box.search({ seen: false, since: new Date(Date.now() - s.days * 864e5) }, { uid: true })) || [];
          for (const uid of uids.slice(-15)) {
            const m = await box.fetchOne(String(uid), { source: { maxLength: 12_000_000 } }, { uid: true });
            if (!m || !m.source) continue;
            const item = await toItem(m.source, s, `${s.folder}-${uid}`);
            if (item && !seen(item.id)) out.push(item);
          }
        } finally { lock.release(); }
      } finally { await box.logout().catch(() => {}); }
      return out;
    },
    async send(item, d) {
      await post.sendMail({ from: s.user, to: d.to, subject: d.subject, text: d.body, inReplyTo: item.thread, references: item.thread, attachments: d.files.map((f) => ({ filename: f.name, path: f.path, contentType: f.type })) });
    },
    close: async () => post.close(),
  };
}
