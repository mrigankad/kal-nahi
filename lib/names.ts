/**
 * Is this the same name, written in two scripts? "অনির্বাণ সেন" once came back as "Aarogyam Sen", with the company's name mixed in.
 * Only the consonants are compared, in rough groups, because every script spells vowels its own way and Tamil writes k and g alike.
 */
const GROUPS = 'KKKKNSSSSNTTTTNTTTTNNPPPPN-RRLLLPSSS-'; // क to ह. The Indian scripts keep the same order at the same distance.
const EXTRA: Record<number, string> = { 0x02: 'N', 0x58: 'K', 0x59: 'K', 0x5a: 'K', 0x5b: 'S', 0x5c: 'R', 0x5d: 'R', 0x5e: 'P' };
const CHILLU = 'NNRLLK';

const sounds = (word: string): string => {
  let s = word.toLowerCase().replace(/w$/, '').replace(/ow/g, 'o').replace(/[ckgpbtds]h/g, (x) => (x === 'ch' || x === 'sh' ? 's' : x[0])).replace(/x/g, 'ks');
  s = [...s].map((c) => {
    const at = c.codePointAt(0)!;
    if (at < 0x900) return /[ckgq]/.test(c) ? 'K' : /[jsz]/.test(c) ? 'S' : /[td]/.test(c) ? 'T' : /[nm]/.test(c) ? 'N' : /[pbfvw]/.test(c) ? 'P' : c === 'r' ? 'R' : c === 'l' ? 'L' : '';
    if (at > 0xd7f) return '';
    if (at >= 0xd7a) return CHILLU[at - 0xd7a];
    if (at === 0xa70) return 'N';
    const i = at & 0x7f;
    return i >= 0x15 && i <= 0x39 ? GROUPS[i - 0x15].replace('-', '') : EXTRA[i] ?? '';
  }).join('');
  return s.replace(/(.)\1+/g, '$1');
};

/** One group may differ, or one may be missing at the end ("Singh" and "Sinha"). A sound added in the middle is another name: "Unbarban" is not "Anirban". */
const near = (a: string, b: string) => {
  if (a === b) return true;
  const [short, long] = a.length < b.length ? [a, b] : [b, a];
  if (long.length < 3) return false;
  return short.length === long.length ? [...long].filter((c, i) => c !== short[i]).length === 1 : long.length - short.length === 1 && long.startsWith(short);
};

const words = (s: string) => s.split(/[\s.,]+/).map(sounds).filter(Boolean);
export function sameName(a: string, b: string): boolean {
  const x = words(a), y = words(b);
  if (!x.length || !y.length) return false;
  return x.length === y.length ? x.every((w, i) => near(w, y[i])) : near(x.join(''), y.join(''));
}

/** "Smt. Sarita Yadav" signs as "Sarita Yadav". */
export const noTitle = (s: string) => s.trim().replace(/^(?:(?:smt|shrimati|shri|sri|mrs|mr|ms|miss|dr)\b\.?\s*)+(?=\S)/i, '');
