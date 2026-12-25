import { readFileSync } from 'node:fs';
import { decideDue } from '../lib/deadline';
import { explain } from '../lib/explain';
import { lookAt } from '../lib/paper';
import { SCHEMA, toRaw } from '../lib/read';
import { decide, extract, lines, SarvamError } from '../lib/sarvam';
import type { File } from './types';

export const READABLE = ['image/jpeg', 'image/png', 'application/pdf'];
const blob = (f: File) => new Blob([readFileSync(f.path)], { type: f.type });
const named = (f: File) => `page.${f.type === 'application/pdf' ? 'pdf' : f.type === 'image/png' ? 'png' : 'jpg'}`;

/** A letter that came as an attachment goes through the same two readings and date sums as a photo in the app. */
export async function readLetter(f: File) {
  const [read, page] = await Promise.all([extract(blob(f), named(f), SCHEMA), lines(blob(f), named(f))]);
  const raw = toRaw(read.result, read.annotations, page);
  if (!raw.text) throw new SarvamError('unreadable', 'empty');
  return { raw, info: await explain(raw), due: decideDue(raw) };
}

/** Is this the paper they asked for? */
export async function checkPaper(f: File, wanted: string, names: string[]) {
  const page = await lines(blob(f), named(f));
  const seen = lookAt(page, names);
  if (!seen.readable) return { ...seen, right: false };
  const { right } = await decide({ paper_text: page.map((l) => l.text).join('\n').slice(0, 6000), wanted }, {
    right: { type: 'noul', instructions: 'Is this page itself the wanted paper, and not a different kind of paper that only mentions it?' },
  });
  return { ...seen, right: (right.noul ?? 0) >= 0.6 };
}
