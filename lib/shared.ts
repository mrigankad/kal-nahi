'use client';
import { registerPlugin } from '@capacitor/core';
import { onPhone } from './phone';

type Given = { type?: string; data?: string };
const Android = registerPlugin<{ shown(): Promise<void>; take(): Promise<Given | undefined>; addListener(e: 'shared', f: () => void): Promise<{ remove(): Promise<void> }> }>('SharedLetter');
const OK = /^image\/|^application\/pdf$/;

/** Tells Android that the first screen is in place, so its start screen can go. */
export const firstScreenShown = () => { if (onPhone()) requestAnimationFrame(() => requestAnimationFrame(() => { Android.shown().catch(() => {}); })); };

/** True while the page is opening because a letter was shared to it. */
export const sharing = () => new URLSearchParams(window.location.search).has('shared');

/** Letters sent here from another app, such as WhatsApp or email. Each one is handed over once, so it is never paid for twice. */
export function onShared(got: (f: File) => void): () => void {
  const give = (b: Blob) => { if (OK.test(b.type)) got(new File([b], 'letter', { type: b.type })); };
  if (onPhone()) {
    const take = () => Android.take().then(async (x) => { if (x?.type && x.data) give(await (await fetch(`data:${x.type};base64,${x.data}`)).blob()); })
      .catch(() => got(new File([], 'letter', { type: 'image/jpeg' }))); // Did not open. The camera screen says so.
    const on = Android.addListener('shared', take);
    void take();
    return () => { void on.then((h) => h.remove()).catch(() => {}); };
  }
  if (!('serviceWorker' in navigator)) return () => {};
  // Only used for sharing. It does not keep pages or letters.
  if (process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/share-worker.js').catch(() => {});
  if (sharing()) {
    window.history.replaceState(null, '', '/');
    void caches.open('shared-letter').then(async (c) => {
      const r = await c.match('/letter');
      await c.delete('/letter');
      if (r) give(await r.blob());
    }).catch(() => {});
  }
  return () => {};
}
