'use client';
import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { decideDue } from '@/lib/deadline';
import samples from '@/lib/samples.json';
import { today } from '@/lib/dates';
import { countDrawer, EMPTY } from '@/lib/drawer';
import { saveImage, useDrawer, useImage, useLetters } from '@/lib/store';
import { guess, isLang, type Lang } from '@/lib/langs';
import type { Info, Letter, Raw } from '@/lib/types';
import { Book } from './book';
import { All, Home, Side } from './home';
import { Question, ReplyScreen, Sent } from './reply';
import { Deadline, Line, SetDate, Warning } from './letter';
import { PaperScreen } from './paper';
import { Again } from './drawer';
import { Beside } from './beside';
import { Start } from './start';
import { Photo } from './photo';
import { onBackButton, onPhone, onReminder, unring } from '@/lib/phone';
import { firstScreenShown, onShared, sharing } from '@/lib/shared';
import { isOpen, LangCtx } from './parts';
import { useSay } from './say';

export type View = { at: 'home' | 'all' | 'photo' | 'start' | 'book' } | { at: 'letter' | 'line' | 'date' | 'question' | 'reply' | 'paper' | 'sent' | 'again'; id: string };
export type Go = (v: View, replace?: boolean) => void;

const TOURED = 'kal-nahi:start';
const fromHash = (): View => {
  const [at, id] = window.location.hash.slice(1).split('/');
  if (id && ['letter', 'line', 'date', 'question', 'reply', 'paper', 'sent', 'again'].includes(at)) return { at, id } as View;
  return { at: at === 'all' || at === 'photo' || at === 'start' || at === 'book' ? at : 'home' };
};

export function App() {
  const { letters, ready, add, update, remove } = useLetters();
  const [drawer, setDrawer] = useDrawer();
  const [view, setView] = useState<View>({ at: 'home' });
  const { lang, choose, say, prepare, forget } = useSay();

  useEffect(() => {
    const saved = localStorage.getItem('kal-nahi:lang');
    choose(isLang(saved) ? saved : guess(navigator.languages));
    const sync = () => { setView(fromHash()); window.scrollTo(0, 0); };
    sync();
    // The first visit starts with the short tour. A link to a screen skips it.
    if (!window.location.hash && !sharing() && !localStorage.getItem(TOURED)) setView({ at: 'start' });
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, [choose]);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l: Lang) => { choose(l); try { localStorage.setItem('kal-nahi:lang', l); } catch { /* Not saved, still works. */ } };

  // The phone's own back button moves between screens.
  const go: Go = useCallback((v, replace) => {
    const url = v.at === 'home' ? '#' : `#${v.at}${'id' in v ? `/${v.id}` : ''}`;
    window.history[replace ? 'replaceState' : 'pushState']({ inside: true }, '', url);
    setView(v);
    window.scrollTo(0, 0);
  }, []);
  const back = useCallback(() => (window.history.state?.inside ? window.history.back() : go({ at: 'home' }, true)), [go]);

  const open = useCallback((l: Letter, replace?: boolean) => go({ at: l.status === 'sent' ? 'sent' : 'letter', id: l.id }, replace), [go]);
  const create = async (raw: Raw, info: Info, photo: Blob | null, sample?: string) => {
    const id = sample ? `sample-${sample}` : crypto.randomUUID();
    if (photo) await saveImage(id, photo);
    await prepare([info.headline.en, info.todo.en, info.item.en, info.question.en]);
    const l: Letter = { id, addedAt: new Date().toISOString(), sample, hasImage: !!photo || !!sample, raw, info, due: decideDue(raw), status: 'new' };
    add(l);
    // It was one of the letters at home, and now it is here.
    if (!sample) setDrawer((d) => ({ ...d, home: Math.max(0, d.home - 1) }));
    open(l, true);
  };
  const openSample = (id: string) => {
    const s = samples.find((x) => x.id === id)!;
    const l: Letter = { id: `sample-${id}`, addedAt: new Date().toISOString(), sample: id, hasImage: true, raw: s.raw as Raw, info: s.info as Info, due: decideDue(s.raw as Raw), status: 'new' };
    add(l);
    open(l);
  };

  // A file put down anywhere on the window opens as a new letter.
  const at = useRef(view);
  useEffect(() => { at.current = view; }, [view]);
  useEffect(() => {
    if (onPhone()) document.documentElement.classList.add('android');
    const offBack = onBackButton(() => at.current.at === 'home' || at.current.at === 'start');
    const offRing = onReminder((id) => { window.location.hash = id.includes('/') || id === 'home' ? id : `letter/${id}`; });
    return () => { offBack(); offRing(); };
  }, []);

  const dropped = useRef<File | null>(null);
  const [over, setOver] = useState(false);
  // Counts the files handed in, so a second shared letter starts afresh even when the camera is already open.
  const [turn, setTurn] = useState(0);
  const take = useCallback((f: File) => { dropped.current = f; setTurn((n) => n + 1); go({ at: 'photo' }); }, [go]);
  useEffect(() => onShared(take), [take]);
  const drop = (e: DragEvent) => {
    e.preventDefault();
    setOver(false);
    const f = e.dataTransfer.files[0];
    if (!f || !/^image\/|pdf$/.test(f.type) || view.at === 'photo') return;
    take(f);
  };
  const finishTour = (then: 'home' | 'photo' | string) => {
    try { localStorage.setItem(TOURED, '1'); } catch { /* It shows again next time. */ }
    if (then === 'home' || then === 'photo') go({ at: then }, true); else openSample(then);
  };

  const letter = 'id' in view ? letters.find((l) => l.id === view.id) : undefined;
  const src = useImage(letter);
  useEffect(() => { if (ready && 'id' in view && !letter) go({ at: 'home' }, true); }, [ready, view, letter, go]);

  useEffect(() => { if (ready) firstScreenShown(); }, [ready]);

  // A letter that is dealt with does not ring any more.
  const counts = countDrawer(letters, drawer);
  const change = (id: string, x: Partial<Letter>) => {
    update(id, x);
    if (x.status !== 'sent' && x.status !== 'done') return;
    unring(id);
    // The last one out. Only that day brings Taalu's own stamp.
    if (counts.inside === 1 && letters.some((l) => l.id === id && isOpen(l))) setDrawer((d) => ({ ...d, emptied: today() }));
  };

  let screen = null;
  if (ready) {
    if (view.at === 'home') screen = <Home letters={letters} go={go} open={open} openSample={openSample} update={change} drawer={drawer} setDrawer={setDrawer} {...counts} />;
    else if (view.at === 'all') screen = <All letters={letters} go={go} open={open} clear={() => { letters.forEach((l) => remove(l.id)); setDrawer(() => EMPTY); forget(); }} />;
    else if (view.at === 'book') screen = <Book letters={letters} inside={counts.inside} emptied={drawer.emptied} open={open} back={back} go={go} />;
    else if (view.at === 'photo') screen = <Photo back={back} done={create} openSample={openSample} waiting={() => !!dropped.current} given={() => { const f = dropped.current; dropped.current = null; return f; }} />;
    else if (view.at === 'start') screen = <Start done={finishTour} first={!localStorage.getItem(TOURED)} />;
    else if (letter) {
      const p = { letter, src, go, back, update: (x: Partial<Letter>) => change(letter.id, x) };
      if (view.at === 'letter') screen = letter.info.suspicious ? <Warning {...p} /> : letter.due.state === 'ask' && letter.due.why !== 'none' ? <SetDate {...p} /> : <Deadline {...p} />;
      if (view.at === 'line') screen = <Line {...p} />;
      if (view.at === 'date') screen = <SetDate {...p} change />;
      if (view.at === 'question') screen = <Question {...p} />;
      if (view.at === 'reply') screen = <ReplyScreen {...p} />;
      if (view.at === 'paper') screen = <PaperScreen {...p} />;
      if (view.at === 'sent') screen = <Sent {...p} letters={letters} open={open} emptied={drawer.emptied} {...counts} />;
      if (view.at === 'again') screen = <Again {...p} />;
    }
  }
  const tour = view.at === 'start';
  const pair = !!letter && !!src && !letter.info.suspicious && view.at !== 'sent' && view.at !== 'again';
  return (
    <LangCtx.Provider value={{ lang, setLang, say, prepare }}>
      <div className={`shell ${tour ? 'tour' : pair ? 'pair' : ''}`} onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }} onDragLeave={(e) => { if (!e.relatedTarget) setOver(false); }} onDrop={drop}>
        {ready && !tour && <Side at={view.at} waiting={letters.filter(isOpen).length} go={go} />}
        <div className="stage" key={`${view.at}${'id' in view ? view.id : ''}${view.at === 'photo' ? turn : ''}`}>{screen}</div>
        {pair && <Beside letter={letter} src={src} />}
        {over && <div className="dropping" aria-hidden="true"><span>{lang === 'hi' ? 'यहाँ छोड़ें' : say('Drop it here')}</span></div>}
      </div>
    </LangCtx.Provider>
  );
}

export type LetterProps = { letter: Letter; src: string | null; go: Go; back: () => void; update: (x: Partial<Letter>) => void };
