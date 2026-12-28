'use client';
import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { explainLetter, preparePhoto, readLetter, Trouble } from '@/lib/client';
import type { Info, Raw } from '@/lib/types';
import { Bubble } from './taalu';
import * as I from './icons';
import { Samples } from './home';
import { Sheet, Top, troubleText, useT } from './parts';

const Corners = () => <span className="corner"><i /><i /><i /><i /></span>;

/** Live camera with photo and PDF choices. Used for the letter and for the paper that goes with the reply. */
export function Camera({ title, back, take, children }: { title: string; back: () => void; take: (file: Blob) => void; children?: ReactNode }) {
  const { t } = useT();
  const video = useRef<HTMLVideoElement>(null);
  const gallery = useRef<HTMLInputElement>(null), pdf = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState<'wait' | 'on' | 'off'>('wait');
  useEffect(() => {
    if (!navigator.mediaDevices) return setCam('off');
    let stream: MediaStream | null = null, gone = false;
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 2560 }, height: { ideal: 1920 } } }).then((s) => {
      if (gone) return s.getTracks().forEach((x) => x.stop());
      stream = s;
      if (video.current) { video.current.srcObject = s; video.current.play().catch(() => {}); }
      setCam('on');
    }).catch(() => !gone && setCam('off'));
    return () => { gone = true; stream?.getTracks().forEach((x) => x.stop()); };
  }, []);
  const snap = () => {
    const v = video.current;
    if (!v?.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d')!.drawImage(v, 0, 0);
    c.toBlob((b) => b && take(b), 'image/jpeg', 0.92);
  };
  const chosen = (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) take(f); };
  return (
    <main className="screen tinted">
      <Top title={title} back={back} white />
      <div className="shot">
        <video ref={video} playsInline muted style={{ opacity: cam === 'on' ? 1 : 0 }} />
        {cam === 'off' && <p style={{ position: 'relative', padding: 32, fontSize: 17 }}>{t('कैमरा नहीं खुला। नीचे से फ़ोटो या PDF चुनें।', 'The camera did not open. Choose a photo or PDF below.')}</p>}
        <Corners />
      </div>
      <p className="soft" style={{ textAlign: 'center', fontSize: 14, lineHeight: '21px' }}>{t('पढ़ने के लिए फ़ोटो भारत की AI कंपनी Sarvam को जाएगी। वहाँ 45 दिन तक रह सकती है।', 'The photo goes to Sarvam, an Indian AI company, to be read. It may stay there for 45 days.')}</p>
      <div className="row picks">
        <button className="pick" onClick={() => gallery.current?.click()}><span><I.Picture /></span>{t('गैलरी', 'Gallery')}</button>
        <button className="shutter" disabled={cam !== 'on'} onClick={snap} aria-label={t('फ़ोटो लें', 'Take the photo')} />
        <button className="pick" onClick={() => pdf.current?.click()}><span><I.File /></span>PDF</button>
      </div>
      <input ref={gallery} type="file" accept="image/*" hidden onChange={chosen} />
      <input ref={pdf} type="file" accept="application/pdf" hidden onChange={chosen} />
      {children}
    </main>
  );
}

/** The page being read, with a line moving down it. */
export function Reading({ title, back, url, children }: { title: string; back: () => void; url: string | null; children: ReactNode }) {
  const { t } = useT();
  return (
    <main className="screen tinted">
      <Top title={title} back={back} white />
      <div className="shot" style={{ background: 'var(--l4)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {url ? <img className="page" src={url} alt={t('आपकी फ़ोटो', 'Your photo')} /> : <span className="vio" style={{ scale: '3' }}><I.Page /></span>}
        <span className="sweep" /><Corners />
      </div>
      <div className="reads">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/taalu-read.webp" alt="" />
        <Bubble side="left">{t('एक मिनट। सब कुछ दो बार पढ़ना है।', 'Give me a moment. I read everything twice.')}</Bubble>
      </div>
      <div className="card list" role="status">{children}</div>
    </main>
  );
}

/** Keeps a picture address for as long as it is shown, then lets it go. */
export function useUrl() {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return [url, (b: Blob | null) => setUrl(b && b.type !== 'application/pdf' ? URL.createObjectURL(b) : null)] as const;
}

export function Photo({ back, done, openSample, given, waiting }: { given?: () => File | null; waiting?: () => boolean; back: () => void; done: (raw: Raw, info: Info, photo: Blob | null) => Promise<void>; openSample: (id: string) => void }) {
  const { t, lang } = useT();
  const alive = useRef(true);
  const [url, setUrl] = useUrl();
  const [step, setStep] = useState<'camera' | 'read' | 'explain'>(() => (waiting?.() ? 'read' : 'camera')); // With a letter in hand, the camera is never asked for.
  const [trouble, setTrouble] = useState<string | null>(null);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const start = async (file: Blob) => {
    setTrouble(null);
    try {
      if (file.size > 30_000_000) throw new Trouble('bad');
      // The photo shows at once. Making it ready to send can take a few seconds on a slow phone.
      setUrl(file);
      setStep('read');
      const ready = await preparePhoto(file);
      const raw = await readLetter(ready, lang);
      if (!alive.current) return;
      setStep('explain');
      const info = await explainLetter(raw);
      if (alive.current) await done(raw, info, ready.type === 'application/pdf' ? null : ready);
    } catch (e) {
      if (!alive.current) return;
      setStep('camera');
      setTrouble(e instanceof Trouble ? e.message : 'down');
    }
  };

  // A file dropped on the window is read straight away. It is handed over once, so it is never paid for twice.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { const f = given?.(); if (f) start(f); }, []);

  if (step !== 'camera') return (
    <Reading title={t('चिट्ठी पढ़ रहे हैं', 'Reading the letter')} back={back} url={url}>
      <div className="row"><span className="vio">{step === 'read' ? <span className="spin" /> : <I.Check n={20} />}</span><span className="grow">{t('दो बार पढ़कर मिला रहे हैं', 'Reading it twice and comparing')}</span></div>
      <div className="row" style={{ opacity: step === 'read' ? 0.5 : 1 }}><span className="vio">{step === 'explain' ? <span className="spin" /> : <I.Page />}</span><span className="grow">{t('आसान शब्दों में लिख रहे हैं', 'Putting it in simple words')}</span></div>
    </Reading>
  );
  return (
    <Camera title={t('चिट्ठी की फ़ोटो', 'Photo of the letter')} back={back} take={start}>
      <button className="pill sample" onClick={() => openSample('01')}><I.File />{t('नमूना देखें', 'See a sample')}</button>
      {trouble && (
        <Sheet title={t('चिट्ठी नहीं पढ़ी गई', 'The letter was not read')} close={() => setTrouble(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <div className="row oops"><img src="/art/taalu-oops.webp" alt="" /><p>{t(troubleText(trouble))}</p></div>
          <button className="btn main" style={{ flex: 'none' }} onClick={() => setTrouble(null)}><I.Camera />{t('फिर कोशिश करें', 'Try again')}</button>
          {['credit', 'limit', 'key', 'busy', 'down'].includes(trouble) && <Samples pick={openSample} />}
        </Sheet>
      )}
    </Camera>
  );
}
