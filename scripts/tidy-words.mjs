// Gives every line the same ending as the English: a full stop where it has one, none where it has not. Then sorts the files.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { collect } from './words.mjs';
const all = collect();
for (const f of readdirSync('words')) {
  const have = JSON.parse(readFileSync(`words/${f}`, 'utf8')), stop = /^(bn|or|pa)/.test(f) ? '।' : '.';
  const tidy = (en, to) => { let s = to.trim(); if (stop === '।') s = s.replace(/\.(?=\s|$)/g, '।'); else s = s.replace(/।/g, '.'); s = s.replace(/[.।]+$/, ''); return /\.$/.test(en) && !/[?!]$/.test(s) ? s + stop : s; };
  writeFileSync(`words/${f}`, JSON.stringify(Object.fromEntries(all.filter((x) => have[x.en]).map((x) => [x.en, tidy(x.en, have[x.en])])), null, 1) + '\n');
  console.log(f, 'missing:', all.filter((x) => !have[x.en]).map((x) => x.en).join(' ; ').slice(0, 700));
}
