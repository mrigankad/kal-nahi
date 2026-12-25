import type { Lang } from './langs';

/** English sentence to the same sentence in one language. "{0} days" covers every number of days. */
export type Words = Record<string, string>;

const FILES: Partial<Record<Lang, () => Promise<{ default: Words }>>> = {
  bn: () => import('../words/bn.json'), gu: () => import('../words/gu.json'), kn: () => import('../words/kn.json'),
  ml: () => import('../words/ml.json'), mr: () => import('../words/mr.json'), or: () => import('../words/or.json'),
  pa: () => import('../words/pa.json'), ta: () => import('../words/ta.json'), te: () => import('../words/te.json'),
};
/** Hindi and English are written beside the code. The other languages are loaded when somebody chooses one. */
export const loadWords = async (l: Lang): Promise<Words> => (await FILES[l]?.().catch(() => null))?.default ?? {};

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Finds the sentence in the list. Parts that change are put back in, and are looked up themselves. Null when it is not there. */
export function finder(words: Words, also: (en: string) => string | undefined = () => undefined) {
  const shapes = Object.keys(words).filter((k) => /\{\d\}/.test(k)).sort((a, b) => b.length - a.length)
    .map((k) => ({ re: new RegExp(`^${k.split(/\{\d\}/).map(escape).join('([\\s\\S]+?)')}$`), order: [...k.matchAll(/\{(\d)\}/g)].map((m) => m[1]), to: words[k] }));
  const find = (en: string): string | null => {
    const known = words[en] ?? also(en);
    if (known) return known;
    for (const s of shapes) {
      const m = s.re.exec(en);
      if (m) return s.to.replace(/\{(\d)\}/g, (_, n: string) => { const part = m[s.order.indexOf(n) + 1]; return find(part) ?? part; });
    }
    return null;
  };
  return find;
}
