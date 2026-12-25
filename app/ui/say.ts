'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import { sayLines } from '@/lib/client';
import { isMain, type Lang } from '@/lib/langs';
import { finder, loadWords, type Words } from '@/lib/words';

const KEY = 'kal-nahi:said:';
const read = (l: Lang): Map<string, string> => { try { return new Map(Object.entries(JSON.parse(localStorage.getItem(KEY + l) ?? '{}'))); } catch { return new Map(); } };

/** The app's sentences in the chosen language. Lines from the person's own letter are asked for once and then kept on the device. */
export function useSay() {
  const [lang, setLang] = useState<Lang>('hi');
  const [words, setWords] = useState<Words>({});
  const [, redraw] = useState(0);
  const said = useRef(new Map<string, string>());
  const asked = useRef(new Set<string>());
  const waiting = useRef(new Set<string>());
  const now = useRef<Lang>('hi');
  const find = useMemo(() => finder(words, (en) => said.current.get(en)), [words]);

  const choose = useCallback(async (l: Lang) => {
    now.current = l;
    const next = await loadWords(l);
    if (now.current !== l) return;
    said.current = isMain(l) ? new Map() : read(l);
    asked.current.clear();
    waiting.current.clear();
    setWords(next);
    setLang(l);
  }, []);

  const fetchLines = useCallback(async (l: Lang, lines: string[]) => {
    lines.forEach((x) => asked.current.add(x));
    const got = await sayLines(l, lines).catch(() => null);
    if (!got || now.current !== l) return;
    got.forEach((x, i) => { if (x) said.current.set(lines[i], x); });
    try { localStorage.setItem(KEY + l, JSON.stringify(Object.fromEntries([...said.current].slice(-200)))); } catch { /* Asked for again next time. */ }
    redraw((n) => n + 1);
  }, []);

  /** Shows the English until the line arrives. */
  const say = useCallback((en: string, wanted = false) => {
    const found = find(en);
    if (found) return found;
    if (wanted && !asked.current.has(en) && !waiting.current.has(en)) {
      if (!waiting.current.size) setTimeout(() => { const all = [...waiting.current]; waiting.current.clear(); for (let i = 0; i < all.length; i += 8) fetchLines(now.current, all.slice(i, i + 8)); }, 40);
      waiting.current.add(en);
    }
    return en;
  }, [find, fetchLines]);

  /** Fetches lines before a screen needs them, so the person never sees them change. Gives up after a while. */
  const prepare = useCallback(async (lines: string[]) => {
    const l = now.current;
    const need = isMain(l) ? [] : [...new Set(lines)].filter((x) => !find(x));
    if (need.length) await Promise.race([fetchLines(l, need), new Promise((r) => setTimeout(r, 12_000))]);
  }, [find, fetchLines]);

  /** The kept lines come from letters, so they go when a letter goes. */
  const forget = useCallback(() => {
    said.current = new Map();
    asked.current.clear();
    try { Object.keys(localStorage).filter((k) => k.startsWith(KEY)).forEach((k) => localStorage.removeItem(k)); } catch { /* Nothing was kept. */ }
  }, []);

  return { lang, choose, say, prepare, forget };
}
