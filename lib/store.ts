'use client';
import { del, get, set } from 'idb-keyval';
import { useCallback, useEffect, useState } from 'react';
import { EMPTY, readDrawer, type Drawer } from './drawer';
import type { Letter } from './types';

const KEY = 'kal-nahi:letters';

/** Letters live in this browser only. There is no account and no database of ours. */
export function useLetters() {
  const [letters, setLetters] = useState<Letter[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try { setLetters(JSON.parse(localStorage.getItem(KEY) ?? '[]')); } catch { /* A damaged list starts empty. */ }
    setReady(true);
  }, []);
  const change = useCallback((f: (l: Letter[]) => Letter[]) => {
    setLetters((old) => {
      const next = f(old);
      try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* Private windows may refuse. The list still works until the tab closes. */ }
      return next;
    });
  }, []);
  const add = useCallback((l: Letter) => change((x) => [l, ...x.filter((y) => y.id !== l.id)]), [change]);
  const update = useCallback((id: string, p: Partial<Letter>) => change((x) => x.map((l) => (l.id === id ? { ...l, ...p } : l))), [change]);
  const remove = useCallback((id: string) => { change((x) => x.filter((l) => l.id !== id)); del(id).catch(() => {}); del(`${id}:paper`).catch(() => {}); }, [change]);
  return { letters, ready, add, update, remove };
}

const DRAWER = 'kal-nahi:drawer';
export function useDrawer() {
  const [drawer, setDrawer] = useState<Drawer>(EMPTY);
  useEffect(() => setDrawer(readDrawer(localStorage.getItem(DRAWER))), []);
  const change = useCallback((f: (d: Drawer) => Drawer) => setDrawer((old) => {
    const next = f(old);
    try { localStorage.setItem(DRAWER, JSON.stringify(next)); } catch { /* Not saved, still works. */ }
    return next;
  }), []);
  return [drawer, change] as const;
}

export const saveImage = (id: string, b: Blob) => set(id, b).catch(() => {});

/** The photo of the paper that goes with the reply. */
export const loadPaper = (l: Letter): Promise<Blob | undefined> =>
  l.paper?.sample ? fetch(`/samples/${l.paper.sample}.webp`).then((r) => r.blob()) : get<Blob>(`${l.id}:paper`).catch(() => undefined);

/** The picture of a letter: a sample file, or the photo kept in this browser. */
export function useImage(l: Letter | undefined) {
  const [src, setSrc] = useState<string | null>(null);
  const id = l?.id, sample = l?.sample, has = l?.hasImage;
  useEffect(() => {
    if (sample) return setSrc(`/samples/${sample}.webp`);
    if (!id || !has) return setSrc(null);
    let url = '', gone = false;
    get<Blob>(id).then((b) => { if (b && !gone) setSrc((url = URL.createObjectURL(b))); }).catch(() => {});
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [id, sample, has]);
  return src;
}
