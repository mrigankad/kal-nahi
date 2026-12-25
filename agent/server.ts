import { randomBytes } from 'node:crypto';
import { createReadStream, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { join } from 'node:path';
import QRCode from 'qrcode';
import type { Agent } from './agent';
import type { Store } from './store';
import type { File, Task } from './types';
import type { Link } from './whatsapp';

export type Status = { mailbox: string; practice: boolean; link: Link; checkedAt?: string; trouble?: string };
const EXT: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };

/** What the screen needs. The model's own notes and the paths of files stay here. */
const forScreen = (t: Task) => ({
  id: t.id, state: t.state, source: t.item.source, from: t.item.from, subject: t.item.subject, text: t.item.text, at: t.item.at, due: t.due, remindOn: t.remindOn, ask: t.ask, pages: t.pages, steps: t.steps, signs: t.signs,
  files: t.item.files.map((f) => f.name), draft: t.draft && { ...t.draft, files: t.draft.files.map((f) => f.name) },
});

async function body(req: IncomingMessage, max: number) {
  const parts: Buffer[] = []; let n = 0;
  for await (const p of req) { n += p.length; if (n > max) throw new Error('too big'); parts.push(p as Buffer); }
  return Buffer.concat(parts);
}

/** Answers only this computer, and only the app: a web page in the browser cannot add this header by itself. */
export function serve(port: number, dir: string, agent: Agent, store: Store, status: Status, round: () => void) {
  const live = new Set<ServerResponse>();
  const state = async () => JSON.stringify({ ...status, link: { state: status.link.state, picture: status.link.qr && (await QRCode.toDataURL(status.link.qr, { margin: 1, width: 360 })) }, tasks: store.tasks.map(forScreen) });
  const tell = async () => { const s = await state(); for (const r of live) r.write(`data: ${s}\n\n`); };
  store.watch(() => void tell());
  const server = createServer(async (req, res) => {
    const u = new URL(req.url ?? '/', 'http://x');
    const done = (code: number, b: object) => { res.writeHead(code, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(b)); };
    try {
      if (req.headers['x-kal-nahi'] !== 'app' || !/^(?:127\.0\.0\.1|localhost):\d+$/.test(req.headers.host ?? '')) return done(403, {});
      if (req.method === 'GET' && u.pathname === '/live') {
        res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-store' });
        live.add(res); req.on('close', () => live.delete(res)); res.write(`data: ${await state()}\n\n`); return;
      }
      if (req.method === 'POST' && u.pathname === '/answer') {
        const { ask, text } = JSON.parse((await body(req, 20_000)).toString());
        return done(200, { said: await agent.answer(String(ask), { text: String(text ?? '').slice(0, 1000), via: 'app', at: new Date().toISOString() }) });
      }
      if (req.method === 'POST' && u.pathname === '/paper') {
        const type = req.headers['content-type'] ?? '';
        if (!EXT[type]) return done(400, {});
        const file: File = { name: 'photo', type, path: join(dir, 'files', `app-${randomBytes(6).toString('hex')}.${EXT[type]}`) };
        writeFileSync(file.path, await body(req, 10_000_000));
        return done(200, { said: await agent.answer(u.searchParams.get('ask') ?? '', { text: '', via: 'app', at: new Date().toISOString(), file }) });
      }
      if (req.method === 'POST' && u.pathname === '/check') { round(); return done(200, {}); }
      if (req.method === 'POST' && u.pathname === '/again') { const t = store.get(u.searchParams.get('task') ?? ''); if (t) void agent.again(t); return done(200, {}); }
      if (req.method === 'GET' && u.pathname === '/file') {
        const f = store.get(u.searchParams.get('task') ?? '')?.item.files[Number(u.searchParams.get('n'))];
        if (!f) return done(404, {});
        res.writeHead(200, { 'Content-Type': f.type, 'X-Content-Type-Options': 'nosniff' }); createReadStream(f.path).pipe(res); return;
      }
      done(404, {});
    } catch (e) { console.error('[server]', e instanceof Error ? e.message : e); if (!res.headersSent) done(500, {}); }
  });
  server.listen(port, '127.0.0.1');
  return { tell, close: () => server.close() };
}
