'use client';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { addDays, daysBetween, monthYear, today, weekdayShort } from '@/lib/dates';
import { useSpeak } from '@/lib/client';
import { LANGS, type Lang } from '@/lib/langs';
import type { Both, Box, Letter } from '@/lib/types';
import * as I from './icons';

export type Say = (en: string, wanted?: boolean) => string;
export const LangCtx = createContext<{ lang: Lang; setLang: (l: Lang) => void; say: Say; prepare: (lines: string[]) => Promise<void> }>({ lang: 'hi', setLang: () => {}, say: (en) => en, prepare: async () => {} });
/** t('हिन्दी', 'English') or t({ hi, en }). The other languages are found by the English sentence. */
export function useT() {
  const { lang, setLang, say, prepare } = useContext(LangCtx);
  const t = (a: string | Both, b?: string) => {
    const [hi, en] = typeof a === 'string' ? [a, b!] : [a.hi, a.en];
    return lang === 'hi' ? hi : lang === 'en' ? en : say(en, typeof a !== 'string');
  };
  return { t, lang, setLang, prepare };
}

export function LangList({ done }: { done?: () => void }) {
  const { lang, setLang } = useT();
  return <>{(Object.keys(LANGS) as Lang[]).map((l) => <button key={l} lang={l} className={`choice lang ${lang === l ? 'on' : ''}`} aria-pressed={lang === l} onClick={() => { setLang(l); done?.(); }}>{LANGS[l].name}</button>)}</>;
}

export function LangButton({ wide, white }: { wide?: boolean; white?: boolean }) {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className={wide ? 'pill' : 'round v'} style={white ? { background: '#fff' } : undefined} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={`${t('भाषा', 'Language')}: ${LANGS[lang].name}`}>{wide ? <><I.Globe />{LANGS[lang].name}</> : LANGS[lang].short}</button>
      {open && createPortal(<Sheet title={t('अपनी भाषा चुनें', 'Choose your language')} close={() => setOpen(false)}><div className="langs"><LangList done={() => setOpen(false)} /></div></Sheet>, document.body)}
    </>
  );
}

export function Top({ title, back, right, white }: { title: string; back: () => void; right?: ReactNode; white?: boolean }) {
  const { t } = useT();
  return (
    <header className="top">
      <button className={white ? 'round w' : 'round'} onClick={back} aria-label={t('वापस', 'Back')}><I.Back /></button>
      <h1>{title}</h1>
      {right ?? <LangButton white={white} />}
    </header>
  );
}

export function Hear({ text, round, tint }: { text: string; round?: boolean; tint?: boolean }) {
  const { t, lang } = useT();
  const { state, toggle } = useSpeak(lang);
  const icon = state === 'wait' ? <span className="spin" /> : state === 'on' ? <I.Stop /> : <I.Sound />;
  const label = state === 'on' || state === 'wait' ? t('रोकें', 'Stop') : t('हिंदी में सुनें', 'Listen');
  if (round) return <button className={tint ? 'round v' : 'round w vio'} onClick={() => toggle(text)} aria-label={label}>{icon}</button>;
  return (
    <button className="tint row tap" style={{ minHeight: 60, padding: '10px 16px', borderRadius: 22 }} onClick={() => toggle(text)}>
      <span className="vio">{icon}</span>
      <span className="grow">{state === 'failed' ? t('आवाज़ नहीं आई। फिर दबाएँ।', 'No sound came. Tap again.') : label}</span>
    </button>
  );
}

/** 21 marks round the dial, one for each day left, so it is full at three weeks or more. */
export function Dial({ left }: { left: number }) {
  const { t } = useT();
  const n = 21, on = Math.max(0, Math.min(n, left));
  return (
    <div className="dial">
      <svg width="128" height="128" viewBox="0 0 128 128" aria-hidden="true">
        {Array.from({ length: n }, (_, i) => {
          const a = ((-200 + (220 / (n - 1)) * i) * Math.PI) / 180;
          const p = (r: number, f: (x: number) => number) => (64 + r * f(a)).toFixed(2);
          return <line key={i} x1={p(45, Math.cos)} y1={p(45, Math.sin)} x2={p(57, Math.cos)} y2={p(57, Math.sin)} stroke={i >= n - on ? '#A085FF' : '#E3E1EA'} strokeWidth="4" strokeLinecap="round" />;
        })}
      </svg>
      <div><strong className="num">{Math.max(0, left)}</strong><span className="small vio">{t('दिन बाकी', left === 1 ? 'day left' : 'days left')}</span></div>
    </div>
  );
}

/** Part of the real letter with the lines that matter marked on it. */
export function Crop({ src, marks, tall = 0.27 }: { src: string; tall?: number; marks: { box: Box | null; yellow?: boolean }[] }) {
  const { t } = useT();
  const [ratio, setRatio] = useState(0);
  const boxes = marks.filter((m): m is { box: Box; yellow?: boolean } => !!m.box);
  if (!boxes.length) return null;
  const x1 = Math.max(0, Math.min(0.09, ...boxes.map((m) => m.box[0])) - 0.03), x2 = Math.min(1, Math.max(0.88, ...boxes.map((m) => m.box[2])) + 0.03);
  // Enough of the page round the lines that a person knows where to look on the paper.
  const top = Math.min(...boxes.map((m) => m.box[1])) - 0.04, end = Math.max(...boxes.map((m) => m.box[3])) + 0.04;
  const more = Math.max(0, tall - (end - top)) / 2, y1 = Math.max(0, top - more), y2 = Math.min(1, Math.max(end + more, y1 + tall));
  const w = x2 - x1, h = y2 - y1, pc = (n: number) => `${(n * 100).toFixed(2)}%`;
  return (
    <figure className="crop">
      <div style={{ aspectRatio: ratio ? (w * ratio) / h : 2 }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={t('आपकी चिट्ठी का वह हिस्सा', 'That part of your letter')} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} style={{ width: pc(1 / w), left: pc(-x1 / w), top: pc(-y1 / h), height: 'auto' }} />
        {ratio > 0 && boxes.map((m, i) => (
          <mark key={i} className={m.yellow ? 'y' : ''} style={{ left: pc((m.box[0] - x1) / w - 0.012), top: pc((m.box[1] - y1) / h - 0.012), width: pc((m.box[2] - m.box[0]) / w + 0.024), height: pc((m.box[3] - m.box[1]) / h + 0.024) }} />
        ))}
      </div>
    </figure>
  );
}

export function Calendar({ value, pick, from, to }: { value: string | null; pick: (d: string) => void; from: string; to: string }) {
  const { t, lang } = useT();
  const now = today();
  const [month, setMonth] = useState((value ?? now).slice(0, 7));
  const first = `${month}-01`;
  const lead = new Date(`${first}T00:00:00Z`).getUTCDay();
  const step = (n: number) => setMonth(addDays(n > 0 ? addDays(first, 31) : addDays(first, -1), 0).slice(0, 7));
  const days = Array.from({ length: 31 }, (_, i) => addDays(first, i)).filter((d) => d.startsWith(month));
  return (
    <div className="card col" style={{ gap: 10 }}>
      <div className="row">
        <button className="round" onClick={() => step(-1)} disabled={first <= from} style={{ opacity: first <= from ? 0.35 : 1 }} aria-label={t('पिछला महीना', 'Previous month')}><I.Back /></button>
        <b className="grow b" style={{ textAlign: 'center' }}>{monthYear(first, lang)}</b>
        <button className="round" onClick={() => step(1)} disabled={addDays(first, 31) > to} style={{ rotate: '180deg', opacity: addDays(first, 31) > to ? 0.35 : 1 }} aria-label={t('अगला महीना', 'Next month')}><I.Back /></button>
      </div>
      <div className="cal">
        {Array.from({ length: 7 }, (_, i) => <span key={i}>{weekdayShort(addDays('2026-12-20', i), lang)}</span>)}
        {days.map((d, i) => (
          <button key={d} disabled={d < from || d > to} onClick={() => pick(d)} aria-pressed={d === value} className={`num ${d === value ? 'on' : ''} ${d === now ? 'now' : ''}`} style={{ gridColumnStart: i === 0 ? lead + 1 : undefined, opacity: d < from || d > to ? 0.35 : 1 }}>{+d.slice(8)}</button>
        ))}
      </div>
    </div>
  );
}

export function Sheet({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { t } = useT();
  const shut = useRef(close);
  shut.current = close;
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') shut.current();
      if (e.key !== 'Tab' || !ref.current) return;
      const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], input, textarea')];
      if (!f.length) return;
      if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === ref.current)) { e.preventDefault(); f.at(-1)!.focus(); }
      else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', key);
    return () => { document.removeEventListener('keydown', key); before?.focus?.(); };
  }, []);
  return (
    <>
      <div className="veil" onClick={close} />
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref} style={{ outline: 0 }}>
        <div className="row"><h2 className="h2 grow">{title}</h2><button className="round" onClick={close} aria-label={t('बंद करें', 'Close')}><I.Cross /></button></div>
        {children}
      </div>
    </>
  );
}

const KIND: Record<string, Both> = { health: { hi: 'हेल्थ क्लेम', en: 'Health claim' }, power: { hi: 'बिजली', en: 'Electricity' }, bank: { hi: 'बैंक', en: 'Bank' }, other: { hi: 'चिट्ठी', en: 'Letter' } };
export const nameOf = (l: Letter): Both => (l.info.kind === 'power' && l.info.action === 'pay' ? { hi: 'बिजली का बिल', en: 'Electricity bill' } : KIND[l.info.kind]);
export const leftOf = (l: Letter) => (l.due.state === 'known' ? daysBetween(today(), l.due.date) : null);
export const isOpen = (l: Letter) => l.status === 'new' || l.status === 'ready';
export const byDue = (a: Letter, b: Letter) => (leftOf(a) ?? -0.5) - (leftOf(b) ?? -0.5);

export const troubleText = (code: string): Both => ({
  key: { hi: 'ऐप की Sarvam चाबी काम नहीं कर रही।', en: 'The app cannot sign in to Sarvam.' },
  credit: { hi: 'पढ़ने का आज का कोटा ख़त्म है। नमूना चिट्ठी देख सकते हैं।', en: 'Reading credit has run out. You can still open a sample letter.' },
  limit: { hi: 'आज की सीमा पूरी हो गई। नमूना चिट्ठी देख सकते हैं।', en: 'Today’s limit is reached. You can still open a sample letter.' },
  busy: { hi: 'अभी भीड़ है। एक मिनट बाद फिर कोशिश करें।', en: 'It is busy right now. Try again in a minute.' },
  unreadable: { hi: 'यह फ़ोटो पढ़ी नहीं गई। पूरा पन्ना, अच्छी रोशनी में फिर लें।', en: 'This photo could not be read. Take the whole page again in good light.' },
  photo: { hi: 'यह फ़ाइल नहीं खुली। फ़ोटो या PDF चुनें।', en: 'This file did not open. Choose a photo or a PDF.' },
  bad: { hi: 'यह फ़ाइल नहीं चली। 10 MB से छोटी फ़ोटो या PDF चुनें।', en: 'This file did not work. Choose a photo or PDF under 10 MB.' },
  offline: { hi: 'इंटरनेट नहीं मिल रहा।', en: 'There is no internet connection.' },
} as Record<string, Both>)[code] ?? { hi: 'कुछ अटक गया। फिर कोशिश करें।', en: 'Something got stuck. Try again.' };
