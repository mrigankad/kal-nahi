import type { Lang } from './types';

// Dates are plain YYYY-MM-DD strings, so a time zone can never move a deadline by a day.
const DAY = 86_400_000;
const toMs = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10));

export const isIso = (s: unknown): s is string =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(toMs(s)).toISOString().slice(0, 10) === s;

export const addDays = (iso: string, n: number) => new Date(toMs(iso) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((toMs(b) - toMs(a)) / DAY);

export function today(now = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

const locale = (lang: Lang) => (lang === 'hi' ? 'hi-IN-u-nu-latn' : 'en-IN');
const fmt = (iso: string, lang: Lang, o: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(locale(lang), { ...o, timeZone: 'UTC' }).format(new Date(toMs(iso)));

export const dayMonth = (iso: string, lang: Lang) => `${+iso.slice(8, 10)} ${fmt(iso, lang, { month: 'long' })}`;
export const fullDate = (iso: string, lang: Lang) => `${dayMonth(iso, lang)} ${iso.slice(0, 4)}`;
export const weekday = (iso: string, lang: Lang) => fmt(iso, lang, { weekday: 'long' });
export const weekdayShort = (iso: string, lang: Lang) => fmt(iso, lang, { weekday: 'short' });
export const monthYear = (iso: string, lang: Lang) => `${fmt(iso, lang, { month: 'long' })} ${iso.slice(0, 4)}`;
