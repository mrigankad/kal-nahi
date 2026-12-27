// Fills words/<language>.json for sentences that have no entry yet. Sarvam 105B drafts, the checks below refuse bad lines, a person reads the result.
// node --env-file=.env.local scripts/translate-words.mjs [ta bn ...]
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { collect } from './words.mjs';

const LANGS = { bn: ['Bengali', '\u0980-\u09ff'], gu: ['Gujarati', '\u0a80-\u0aff'], kn: ['Kannada', '\u0c80-\u0cff'], ml: ['Malayalam', '\u0d00-\u0d7f'], mr: ['Marathi', '\u0900-\u097f'], or: ['Odia', '\u0b00-\u0b7f'], pa: ['Punjabi', '\u0a00-\u0a7f'], ta: ['Tamil', '\u0b80-\u0bff'], te: ['Telugu', '\u0c00-\u0c7f'] };
const want = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(LANGS);
const all = collect();
const SIZE = 28;
let used = [0, 0];

const system = (l) => `You translate the words of a phone app into ${l}. The app, Kal Nahi, helps ordinary people in India answer official letters they keep putting off: it reads a photo of the letter, shows what is wanted and the last date, asks one question, and writes a reply.
Each line has the English and the Hindi. Write the plain, standard ${l} of a well made bank or government app: correct spelling and grammar, easy words, polite "you", friendly, and SHORT. Buttons and labels are 1 to 3 words. Never write slang, chat language or spellings that copy how people talk. Write natural ${l}, never word for word.
Rules:
- Write in ${l} letters. Use the proper ${l} word for letter, reply, answer, date, sample, question, family, office, paper and reminder. Only words with no common ${l} word (photo, claim, email, bill, file, bank, camera, calendar) are English words written in ${l} letters.
- These stay in English letters: Sarvam, PDF, KYC, PIN, OTP, UPI, ID, MB, Kal Nahi.
- {0} and {1} stand for a number, a date or a name that is put in later. Keep each one exactly once. Word the line so that nothing has to be joined to it: use forms like "Last date: {0}".
- Numbers and amounts stay as they are, with 0-9 digits.
- "Letter" is a letter that comes by post, never a letter of the alphabet. "Sign" is a warning sign, never a signature. "Line" is a line of text. "The app" speaks as "we". Never show whether anyone is a man or a woman.
- "Paper" is a document the person has to send, never blank paper. "Passed" means the date is over. "From" is who sent the letter. "Set one" means choose a date. "Keep them" means do not delete. "Take it along" is a document to carry with you. "{0} waiting" counts letters not answered yet. "Not sure" is a person's answer. "Wanted" marks the document they asked for.
- "Taalu" is the name of a small friendly drawer who talks to the person: write the name in ${l} letters, the same way every time. When Taalu says "I", keep it short and warm. "Stamp" is always a postage stamp, never a rubber stamp or a ticket, and "page" is a page of the stamp book.
- Do not add a full stop that the English does not have, and keep the ones it has. If a short word exists, prefer it to a long verb form.`;

const seg = new Intl.Segmenter('en', { granularity: 'grapheme' });
/** Letters as a person counts them, with their vowel signs. */
const size = (s) => [...seg.segment(s)].length;
const tokens = (s) => (s.match(/\{\d\}|\d[\d,]*|\b(?:Sarvam|PDF|KYC|PIN|OTP|UPI|MB)\b/g) ?? []).sort().join();
export const wrong = (en, to, script) => !to?.trim() ? 'empty' : tokens(en) !== tokens(to) ? `must keep ${tokens(en) || 'no numbers or codes'}` : en !== 'Kal Nahi' && !new RegExp(`[${script}]`).test(to) ? 'wrong letters' : /[A-Za-z]{3,}/.test(to.replace(/Sarvam|PDF|KYC|PIN|OTP|UPI|Kal Nahi/g, '')) ? 'has English letters' : size(to) > Math.max(en.length * 1.5, en.length + 9) ? `too long, at most ${Math.round(Math.max(en.length * 1.3, en.length + 7))} letters` : null;

async function batch(lang, rows, notes = {}, tries = 0) {
  const [name] = LANGS[lang], keys = rows.map((_, i) => `l${i}`);
  const r = await fetch('https://api.sarvam.ai/v2/chat/completions', { method: 'POST', signal: AbortSignal.timeout(90_000), headers: { 'Content-Type': 'application/json', 'api-subscription-key': process.env.SARVAM_API_KEY.trim() }, body: JSON.stringify({
    model: 'sarvam-105b', reasoning_effort: null, temperature: 0.1, max_tokens: 6000,
    messages: [{ role: 'system', content: system(name) }, { role: 'user', content: rows.map((x, i) => `l${i}: ${x.en}\n   Hindi: ${x.hi}${notes[x.en] ? `\n   Your last try "${notes[x.en][0]}" was refused: ${notes[x.en][1]}` : ''}`).join('\n') }],
    response_format: { type: 'json_schema', json_schema: { name: 'words', strict: true, schema: { type: 'object', additionalProperties: false, required: keys, properties: Object.fromEntries(keys.map((k) => [k, { type: 'string' }])) } } },
  }) });
  if (r.status === 429 && tries < 6) { await new Promise((ok) => setTimeout(ok, 12_000)); return batch(lang, rows, notes, tries + 1); }
  if (!r.ok) throw new Error(`${r.status} ${(await r.text()).slice(0, 160)}`);
  const j = await r.json();
  used[0] += j.usage?.prompt_tokens ?? 0; used[1] += j.usage?.completion_tokens ?? 0;
  const o = JSON.parse(j.choices[0].message.content);
  return rows.map((x, i) => [x.en, o[`l${i}`]?.trim()]);
}

async function run(lang) {
  const file = `words/${lang}.json`, have = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
  const save = () => writeFileSync(file, JSON.stringify(Object.fromEntries(all.filter((x) => have[x.en]).map((x) => [x.en, have[x.en]])), null, 1) + '\n');
  let notes = {};
  for (let round = 0; round < 3; round++) {
    const todo = all.filter((x) => !have[x.en]);
    if (!todo.length) break;
    const groups = Array.from({ length: Math.ceil(todo.length / SIZE) }, (_, i) => todo.slice(i * SIZE, i * SIZE + SIZE));
    const next = {};
    await Promise.all(Array.from({ length: 2 }, async () => { for (let g; (g = groups.shift());) await batch(lang, g, notes).then((done) => done.forEach(([en, to]) => { const w = wrong(en, to, LANGS[lang][1]); if (w) next[en] = [to, w]; else have[en] = to; })).catch((e) => console.log(lang, e.message)); }));
    notes = next;
    save();
  }
  console.log(lang, Object.keys(have).length, 'of', all.length, Object.entries(notes).map(([en, [to, w]]) => `\n   ${en} -> ${to} (${w})`).join(''));
}
for (const l of want) await run(l);
console.log('tokens', used.join(' in, '), 'out, about ₹' + ((used[0] * 10 + used[1] * 25) / 1e6).toFixed(2));
