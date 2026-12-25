// Typed and spoken answers. Usage: node scripts/try-listen.mjs [audio.mp3 ...]
import { readFile } from 'node:fs/promises';
const base = process.env.BASE ?? 'http://localhost:3040';
const ask = async (label, put) => {
  const f = new FormData(); f.append('question', 'डिस्चार्ज समरी आपके पास है?'); f.append('name', 'Suraksha Health Insurance'); put(f);
  console.log(label, '=>', JSON.stringify(await fetch(base + '/api/listen', { method: 'POST', body: f }).then((r) => r.json())));
};
await Promise.all([
  ...['हाँ, है मेरे पास', 'नहीं, अस्पताल ने दिया ही नहीं', 'पता नहीं, पापा से पूछना पड़ेगा', 'haan hai', 'no I lost it', 'आज मौसम अच्छा है'].map((t) => ask(t, (f) => f.append('typed', t))),
  ...process.argv.slice(2).map(async (p) => { const b = new Blob([await readFile(p)], { type: 'audio/mpeg' }); return ask(p, (f) => f.append('audio', b, 'a.mp3')); }),
]);
