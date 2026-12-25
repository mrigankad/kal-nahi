import { dayMonth, fullDate, isIso } from './dates';
import names from './names.json';

/** Everything a reply is allowed to mention. */
export type Facts = {
  sender: string | null;
  recipient: string | null;
  reference: string | null;
  amount: number | null;
  dates: string[];
  item: string | null;
  said: string | null;
};

// Each Indian script has its own ten digits, in the same order.
export const latin = (s: string) => s.replace(/[०-९০-৯੦-੯૦-૯୦-୯௦-௯౦-౯೦-೯൦-൯]/g, (d) => String((d.charCodeAt(0) - 0x966) % 0x80));
export const numbersIn = (s: string) => (latin(s).match(/\d[\d,]*(?:\.\d+)?/g) ?? []).map((n) => n.replace(/,/g, '').replace(/\.0+$/, '').replace(/^0+(?=\d)/, ''));

const EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const OTHERS = Object.values(names).filter((n) => n.months[0] !== 'January');
// Bengali and Odia write January with a long or a short i.
const plain = (s: string) => s.normalize('NFD').replace(/[\u093c\u200c\u200d]/g, '').replace(/\u09c0/g, '\u09bf').replace(/\u0b40/g, '\u0b3f').toLowerCase();
// Many languages join "by" or "of" to the end of the month.
const same = (month: string, w: string) => month === w || (month.length >= 4 && w.startsWith(month));
const monthNo = (w: string) => {
  const p = plain(w);
  const i = EN.findIndex((m) => m === p || (p.length >= 3 && m.startsWith(p)));
  return (i >= 0 ? i : Math.max(-1, ...OTHERS.map((n) => n.months.findIndex((m) => same(plain(m), p))))) + 1;
};
/** "16 December" and "December 16" both become "12-16". */
export function datesIn(s: string) {
  const out: string[] = [];
  const t = latin(s);
  for (const m of t.matchAll(/(\d{1,2})(?:st|nd|rd|th)?\s+([\p{L}\p{M}]+)/gu)) if (monthNo(m[2])) out.push(`${monthNo(m[2])}-${+m[1]}`);
  for (const m of t.matchAll(/([\p{L}\p{M}]+)\s+(\d{1,2})(?!\d)/gu)) if (monthNo(m[1])) out.push(`${monthNo(m[1])}-${+m[2]}`);
  return out;
}

// Ordinary words that start with a capital in a letter without being anybody's name.
const COMMON = new Set(
  ('dear sir madam team i re regarding subject claim claims number no complaint consumer account policy department customer care ' +
    'thank thanks yours sincerely faithfully regards kind best please kindly the this that my we you it as in on at for if a an and to of with ' +
    'enclosed attached could would can may rs inr kyc pan id fd ref reference letter insurance health bank ' + EN.join(' ')).split(' '),
);

/** How days are also written and said: with endings joined on, or by another name. */
const SPOKEN_DAYS = [
  ['इतवार', 'ஞாயிறு', 'ஞாயிற்று', 'ఆదివార', 'ഞായ'], ['திங்கள்', 'திங்கட்', 'సోమవార', 'തിങ്ക'], ['செவ்வாய்', 'మంగళవార', 'ചൊവ്വ'], ['புதன்', 'బుధవార', 'ബുധ'],
  ['बृहस्पतिवार', 'வியாழ', 'గురువార', 'లక్ష్మీవార', 'വ്യാഴ'], ['जुम्मा', 'வெள்ளி', 'శుక్రవార', 'വെള്ളി'], ['शनिचर', 'சனி', 'శనివార', 'ശനി', 'ਸ਼ਨਿੱਚਰ'],
].map((d) => d.map(plain));

/** Which days of the week are named, in any of our languages. Sunday is 0. */
const daysIn = (s: string) => {
  const p = plain(s);
  return names.en.days.map((_, i) => i).filter((i) => SPOKEN_DAYS[i].some((d) => p.includes(d)) || Object.values(names).some((n) => (n === names.en ? new RegExp(`\\b${plain(n.days[i])}\\b`).test(p) : p.includes(plain(n.days[i])))));
};

/** Returns what the text says that no fact supports. An empty list means the reply can be shown. */
export function strangers(text: string, f: Facts): string[] {
  const factText = [f.sender, f.recipient, f.reference, f.item, f.said, f.amount === null ? null : String(f.amount), ...f.dates.filter(isIso).flatMap((d) => [fullDate(d, 'en'), fullDate(d, 'hi')])]
    .filter(Boolean).join(' \n ');
  const okNumbers = new Set(numbersIn(factText));
  const okDates = new Set(datesIn(factText));
  const okWords = new Set((factText.match(/[A-Za-z]+/g) ?? []).map((w) => w.toLowerCase()));
  // A day of the week said in one language may be written in another.
  const okDays = new Set(daysIn(factText));
  okDays.forEach((i) => okWords.add(plain(names.en.days[i])));
  const bad = new Set<string>();
  for (const i of daysIn(text)) if (!okDays.has(i)) bad.add(names.en.days[i]);
  for (const n of numbersIn(text)) if (!okNumbers.has(n)) bad.add(n);
  for (const d of datesIn(text)) if (!okDates.has(d)) bad.add(`date ${d}`);
  for (const line of text.split(/\n|(?<=[.!?:])\s+/)) {
    const words = line.match(/[A-Za-z]+/g) ?? [];
    words.forEach((w, i) => {
      if (i > 0 && /^[A-Z]/.test(w) && !okWords.has(w.toLowerCase()) && !COMMON.has(w.toLowerCase())) bad.add(w);
    });
  }
  if (/\[[^\]]*\]|_{3,}|<[^>]+>/.test(text)) bad.add('blank to fill');
  return [...bad];
}

export const rupees = (n: number) => '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n);

/** Splits the reply so the screen can mark each fact. Longest facts first, so parts do not overlap. */
export function mark(text: string, f: Facts): { text: string; fact: boolean }[] {
  const spell = new Set<string>();
  const put = (s: string | null | undefined) => s && s.length > 2 && spell.add(s);
  [f.reference, f.sender, f.recipient, f.item].forEach(put);
  if (f.amount !== null) [rupees(f.amount), rupees(f.amount).slice(1)].forEach(put);
  for (const d of f.dates.filter(isIso)) for (const l of ['en', 'hi'] as const) [fullDate(d, l), dayMonth(d, l)].forEach(put);
  const parts = [...spell].sort((a, b) => b.length - a.length).map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!parts.length) return [{ text, fact: false }];
  return text.split(new RegExp(`(${parts.join('|')})`, 'gi')).filter(Boolean).map((t) => ({ text: t, fact: parts.some((p) => new RegExp(`^${p}$`, 'i').test(t)) }));
}

export const factCount = (text: string, f: Facts) => new Set(mark(text, f).filter((m) => m.fact).map((m) => m.text.toLowerCase())).size;
