import { addDays, daysBetween, isIso } from './dates';
import { DAY_WORD } from './read';
import type { Due, Field, Raw } from './types';

/**
 * A value counts as read only if both readings of the page agree on it (see read.ts) and we can point to it.
 * Sarvam's own confidence is not enough: a smudged "21 days" once came back as 2, at 99.7% sure, from both readers,
 * while a perfectly printed date came back at 28.6%. So a low score alone does not stop us, and a high one never settles it.
 */
const SURE = 0.1;

/** A lost digit makes a number shorter, so any limit this short is checked with the person first. */
export const SHORT_DAYS = 10;
export const isSure = <T>(f: Field<T>) => f.value !== null && f.confidence >= SURE && f.box !== null;

/** Works out the last date with plain sums. When anything is in doubt it says what to ask. */
export function decideDue(raw: Raw): Due {
  const printed = raw.replyDates.filter((d) => isIso(d.value));
  const dates = [...new Set(printed.map((d) => d.value as string))].sort();
  const letterDate = isSure(raw.letterDate) && isIso(raw.letterDate.value) ? raw.letterDate.value : null;
  const daysRead = raw.days.value !== null;
  const days = isSure(raw.days) && Number.isInteger(raw.days.value) && raw.days.value! > 0 && raw.days.value! <= 365 ? raw.days.value : null;
  const counted = letterDate && days && raw.countFrom !== 'receipt' ? addDays(letterDate, days) : null;

  if (dates.length > 1) return { state: 'ask', why: 'two_dates', options: dates };
  if (dates.length === 1) {
    const only = dates[0];
    if (!printed.some(isSure)) return { state: 'ask', why: 'date_unclear' };
    // "15 days after the due date" is about what happens next. It is not a second last date.
    if (counted && counted !== only && raw.countFrom !== 'other') return { state: 'ask', why: 'two_dates', options: [only, counted].sort() };
    if (letterDate && daysBetween(letterDate, only) < 0) return { state: 'ask', why: 'date_unclear' };
    return { state: 'known', date: only, how: 'printed' };
  }
  if (!daysRead) return { state: 'ask', why: raw.deadlineSentence.value && new RegExp(DAY_WORD, 'i').test(raw.deadlineSentence.value) ? 'days_unclear' : 'none' };
  if (!days) return { state: 'ask', why: 'days_unclear' };
  if (days < SHORT_DAYS) return { state: 'ask', why: 'days_short', days };
  if (raw.countFrom === 'receipt') return { state: 'ask', why: 'from_receipt', days };
  if (!letterDate) return { state: 'ask', why: raw.dateUnclear ? 'letter_date_unclear' : 'no_letter_date', days };
  return { state: 'known', date: counted!, how: 'counted', from: letterDate, days };
}
