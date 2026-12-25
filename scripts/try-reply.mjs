// Writes replies for saved letters and prints them. Usage: node scripts/try-reply.mjs <folder> 01:yes 18:no
import { readFile } from 'node:fs/promises';
const [dir, ...jobs] = process.argv.slice(2);
const base = process.env.BASE ?? 'http://localhost:3040';
// A third part picks what was said: 01:yes:2
const SAID = ['हाँ, है', 'हाँ, अस्पताल ने 4 नवंबर को दी थी', 'I was discharged on 4 November but the hospital gave it to me only last week', 'नहीं, वह खो गई है, नई कॉपी के लिए अस्पताल से बात की है', 'शनिवार को सुबह आ सकते हैं, दोपहर में घर पर कोई नहीं होगा'];
const said = { yes: 'हाँ, अस्पताल ने 4 नवंबर को दी थी', no: '', unsure: '', tell: 'शनिवार को सुबह आ सकते हैं' };
await Promise.all(jobs.map(async (j) => {
  const [id, a, n] = j.split(':');
  const { raw, info } = JSON.parse(await readFile(`${dir}/${id}.json`, 'utf8'));
  const t = Date.now();
  const r = await fetch(base + '/api/reply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ raw, info, due: { state: 'ask', why: 'none' }, answer: a === 'tell' ? 'yes' : a, said: n ? SAID[n] : said[a] }) }).then((x) => x.json());
  console.log(`\n== ${j} ${((Date.now() - t) / 1000).toFixed(1)}s ${r.reply?.source} checked ${r.reply?.checked}\n[${r.reply?.subject}]\n${r.reply?.body}\n-- ${r.reply?.meaning?.hi}\n-- ${r.reply?.meaning?.en}`, r.trouble ?? '');
}));
