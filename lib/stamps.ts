import { today } from './dates';
import { wroteOn } from './again';
import type { Letter } from './types';

/** Six stamps fill a page of the book. */
export const PAGE = 6;
export type Stamp = { letter: Letter; day: string };

/** One stamp for every letter that is dealt with, oldest first. It is a record of what was done, so nothing in it can be lost by staying away. */
export const stampsOf = (letters: Letter[]): Stamp[] =>
  letters.filter((l) => l.status === 'sent' || l.status === 'done')
    .map((letter) => ({ letter, day: wroteOn(letter)[0] ?? today(new Date(letter.addedAt)) }))
    .sort((a, b) => a.day.localeCompare(b.day) || a.letter.addedAt.localeCompare(b.letter.addedAt));

/** The stamps page by page. There is always one page to look at. */
export const pagesOf = (s: Stamp[]) => Array.from({ length: Math.max(1, Math.ceil(s.length / PAGE)) }, (_, i) => s.slice(i * PAGE, (i + 1) * PAGE));
/** How many more fill the last page. 0 when it is full. */
export const toFill = (n: number) => (n ? (PAGE - (n % PAGE)) % PAGE : PAGE);
/** The day in a postmark: digits only, so it reads the same in every language. */
export const markOf = (day: string) => [`${+day.slice(8)}.${+day.slice(5, 7)}`, day.slice(0, 4)] as const;
