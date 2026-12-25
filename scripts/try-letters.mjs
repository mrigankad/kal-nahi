// Sends test letters through the running app and saves what comes back.
// Usage: node scripts/try-letters.mjs <folder with letters> <out folder> 01 11 18
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
const [dir, out, ...ids] = process.argv.slice(2);
const base = process.env.BASE ?? 'http://localhost:3040';
await mkdir(out, { recursive: true });
const files = await readdir(dir);
await Promise.all(ids.map(async (id) => {
  const name = files.find((f) => f.startsWith(id + '-'));
  const t = Date.now();
  const form = new FormData();
  form.append('file', new Blob([await readFile(`${dir}/${name}`)], { type: 'image/png' }), name);
  // AGAIN=1 reuses the saved reading, so only the explanation is made again.
  const r = process.env.AGAIN ? null : await fetch(base + '/api/read', { method: 'POST', body: form });
  const read = r ? await r.json() : { raw: JSON.parse(await readFile(`${out}/${id}.json`, 'utf8')).raw };
  if (!read.raw) return console.log(id, r?.status, read);
  const t1 = Date.now();
  const e = await fetch(base + '/api/explain', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(read) }).then((x) => x.json());
  await writeFile(`${out}/${id}.json`, JSON.stringify({ file: name, raw: read.raw, info: e.info }, null, 2));
  const w = read.raw;
  console.log(id, `${((t1 - t) / 1000).toFixed(1)}s+${((Date.now() - t1) / 1000).toFixed(1)}s`, JSON.stringify({ date: w.letterDate.value, days: [w.days.value, w.days.confidence], from: w.countFrom, dates: w.replyDates.map((d) => [d.value, d.confidence, !!d.box]), amount: w.amount.value, ref: w.reference.value, items: w.items, text: w.text.length }), '\n   ', e.info ? [e.info.kind, e.info.action, e.info.suspicious ? 'SUSPICIOUS ' + e.info.signs : '', ...['headline', 'todo', 'question'].map((k) => `${e.info[k].hi} = ${e.info[k].en}`)].join(' | ') : e);
}));
