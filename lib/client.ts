'use client';
import { useEffect, useRef, useState } from 'react';
import { inScript, type Lang } from './langs';
import type { Answer, Info, Letter, Paper, Raw, Reply } from './types';

// The website and its server share an address. The Android app is told where the server is when it is built.
const API = process.env.NEXT_PUBLIC_API ?? '';

export class Trouble extends Error {}

async function ask<T>(path: string, body: FormData | object): Promise<T> {
  const form = body instanceof FormData;
  let r: Response;
  try {
    r = await fetch(API + path, { method: 'POST', body: form ? body : JSON.stringify(body), headers: form ? undefined : { 'Content-Type': 'application/json' } });
  } catch { throw new Trouble('offline'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Trouble(j.trouble ?? 'down');
  return j as T;
}

/** People mostly get letters in the language they chose, so it goes along as a hint. A wrong hint still reads. */
export const readLetter = (file: Blob, lang: Lang) => { const f = new FormData(); f.append('file', file, 'letter'); f.append('lang', lang); return ask<{ raw: Raw }>('/api/read', f).then((r) => r.raw); };
export const explainLetter = (raw: Raw) => ask<{ info: Info }>('/api/explain', { raw }).then((r) => r.info);
/** The screen's language is a hint for what the person said, when the letters fit it. Marathi and Hindi look alike. */
export const getReply = (l: Letter, answer: Answer, said: string, lang: Lang) => ask<{ reply: Reply }>('/api/reply', { raw: l.raw, info: l.info, due: l.due, answer, said, spoken: said && lang !== 'en' && inScript(said, lang) ? lang : undefined }).then((r) => r.reply);
export const sayLines = (lang: Lang, lines: string[]) => ask<{ lines: (string | null)[] }>('/api/say', { lang, lines }).then((r) => r.lines);
export const understand = (question: string, names: string[], given: { audio: Blob } | { typed: string }) => {
  const f = new FormData();
  f.append('question', question);
  names.forEach((n) => f.append('name', n));
  if ('audio' in given) f.append('audio', given.audio, 'answer'); else f.append('typed', given.typed);
  return ask<{ said: string; answer: Answer | null }>('/api/listen', f);
};

export const checkPaper = (file: Blob, l: Letter) => {
  const f = new FormData();
  f.append('file', file, 'paper');
  f.append('item', `${l.info.item.en} (${l.info.item.hi})`);
  [l.info.recipientEn, l.raw.recipient.value].forEach((n) => n && f.append('name', n));
  return ask<{ paper: Paper }>('/api/paper', f).then((r) => r.paper);
};

/** Makes a phone photo small enough to send, the right way up, and a type Sarvam accepts. */
export async function preparePhoto(file: Blob): Promise<Blob> {
  if (file.type === 'application/pdf') return file;
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => { throw new Trouble('photo'); });
  const k = Math.min(1, 2200 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Trouble('photo'))), 'image/jpeg', 0.88));
}

let playing: HTMLAudioElement | null = null;
/** Stops anything being read aloud, so the microphone hears only the person. */
export const hush = () => { playing?.pause(); playing?.dispatchEvent(new Event('ended')); playing = null; };
const heard = new Map<string, string>();

/** Reads text aloud. Tap again to stop. The same text is only paid for once per visit. */
export function useSpeak(lang: Lang) {
  const [state, setState] = useState<'off' | 'wait' | 'on' | 'failed'>('off');
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; playing?.pause(); playing = null; }; }, []);
  const toggle = async (text: string) => {
    if (state === 'on' || state === 'wait') { playing?.pause(); playing = null; return setState('off'); }
    playing?.pause();
    const a = (playing = new Audio());
    setState('wait');
    try {
      const k = lang + text;
      if (!heard.has(k)) {
        const r = await fetch(`${API}/api/speak`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, lang }) });
        if (!r.ok) throw new Error();
        heard.set(k, URL.createObjectURL(await r.blob()));
      }
      if (!alive.current || playing !== a) return;
      a.src = heard.get(k)!;
      a.onended = () => alive.current && setState('off');
      await a.play();
      setState('on');
    } catch { if (alive.current) setState('failed'); }
  };
  return { state, toggle };
}

/** A reminder the phone's own calendar will ring. No permission and no server needed. */
export function saveReminder(title: string, note: string, date: string, hour: number) {
  const p = (n: number) => String(n).padStart(2, '0');
  const at = (h: number, m = 0) => `${date.replaceAll('-', '')}T${p(h)}${p(m)}00`;
  const esc = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\n/g, '\\n');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Kal Nahi//EN', 'BEGIN:VEVENT', `UID:${crypto.randomUUID()}`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`, `DTSTART:${at(hour)}`, `DTEND:${at(hour, 15)}`, `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(note)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${esc(title)}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
  a.download = 'kal-nahi.ics';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
