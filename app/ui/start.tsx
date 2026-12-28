'use client';
import { useEffect, useRef, useState } from 'react';
import type { Both, Info } from '@/lib/types';
import * as I from './icons';
import { Logo, Opening } from './logo';
import { daysBetween, today } from '@/lib/dates';
import { onPhone } from '@/lib/phone';
import { LangList, useT } from './parts';

type Kind = Info['kind'];
const KINDS: { kind: Kind; name: Both; eg: Both; art: string; sample: string }[] = [
  { kind: 'health', name: { hi: 'हेल्थ क्लेम', en: 'Health claim' }, eg: { hi: 'काग़ज़ माँगे हैं', en: 'They want papers' }, art: 'health', sample: '01' },
  { kind: 'power', name: { hi: 'बिजली', en: 'Electricity' }, eg: { hi: 'बिल या नोटिस', en: 'A bill or notice' }, art: 'power', sample: '11' },
  { kind: 'bank', name: { hi: 'बैंक', en: 'Bank' }, eg: { hi: 'KYC या खाता', en: 'KYC or an account' }, art: 'bank', sample: '22' },
  { kind: 'other', name: { hi: 'कुछ और', en: 'Other' }, eg: { hi: 'कोई भी चिट्ठी', en: 'Any other letter' }, art: 'pile', sample: '18' },
];
const LAST = 4;
const SHOWN_DATE = '2027-01-06'; // The last date in the letter the tour shows. It is the health claim sample.

/** A short scene that plays once, or keeps going. A still takes its place if the film cannot play, or if less motion is asked for. */
function Film({ name, wait = 0, loop = false }: { name: string; wait?: number; loop?: boolean }) {
  const film = useRef<HTMLVideoElement>(null);
  const [show, setShow] = useState<'film' | 'still' | null>(null);
  useEffect(() => {
    const v = film.current;
    if (!v || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setShow('still'); return; }
    v.muted = true;
    let alive = true;
    const still = () => { if (alive) setShow('still'); };
    const start = setTimeout(() => { v.play().then(() => { if (alive) setShow('film'); }, still); }, wait);
    const slow = setTimeout(() => { if (alive && v.readyState < 3) still(); }, wait + 2500);
    return () => { alive = false; clearTimeout(start); clearTimeout(slow); };
  }, [wait]);
  return (
    <>
      <video ref={film} className={`film ${show === 'film' ? 'on' : ''}`} src={`/tour/${name}.mp4`} muted playsInline preload="auto" loop={loop} disablePictureInPicture onError={() => setShow('still')} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {show === 'still' && <img className="film on" src={`/tour/${name}.webp`} alt="" />}
    </>
  );
}

/** Words that arrive one after another, the way they are spoken. */
const Spoken = ({ text, from }: { text: string; from: number }) => <>{text.split(' ').map((w, i) => <span key={i} className="word" style={{ animationDelay: `${from + i * 0.22}s` }}>{w} </span>)}</>;

/** The short tour on the first visit: language, what it does, and the letter you have in mind. */
export function Start({ done, first = false }: { done: (then: string) => void; first?: boolean }) {
  const { t, lang } = useT();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Kind | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const from = useRef<number | null>(null);
  const [way, setWay] = useState(1);
  const [opening, setOpening] = useState(first && !onPhone()); // The Android app has its own start screen.
  const [still, setStill] = useState(onPhone);
  const move = (n: number) => { setWay(n); setOpening(false); setStill(false); setStep((s) => Math.max(0, Math.min(LAST, s + n))); };
  const stuck = step === 3 && !kind;
  const moved = useRef(false);
  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }); moved.current = true; }, [step]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !stuck) move(1); if (e.key === 'ArrowLeft') move(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [stuck]);
  const mine = KINDS.find((k) => k.kind === kind);
  const left = Math.max(0, daysBetween(today(), SHOWN_DATE));

  const words: { title: string; note: string }[] = [
    { title: t('कोई चिट्ठी टाल रहे हैं?', 'Putting off a letter?'), note: t('आज उसका जवाब भेज देते हैं। पहले भाषा चुनें।', 'Let’s send the reply today. First, choose your language.') },
    { title: t('फ़ोटो लें, बात समझ आ जाएगी', 'Take a photo and see what it wants'), note: t('क्या माँगा है और कब तक, चिट्ठी की उसी लाइन के साथ।', 'What they are asking for and by when, with the line it came from.') },
    { title: t('बोलकर जवाब दें', 'Answer by speaking'), note: t('एक ही सवाल पूछेंगे। जवाब हम लिखेंगे, भेजेंगे आप।', 'We ask one question and write the reply. You send it yourself.') },
    { title: t('आपके पास कैसी चिट्ठी है?', 'What kind of letter is it?'), note: t('उसी हिसाब से शुरू करेंगे।', 'We will start from there.') },
    { title: t('बस, चिट्ठी सामने रखें', 'Now put the letter in front of you'), note: t('अभी पास में नहीं है तो नमूना खोलकर देख लें।', 'If it is not with you, open a sample first.') },
  ];
  const tips = [
    [<I.Page key="i" />, t('पूरा पन्ना दिखे, रोशनी अच्छी हो', 'Show the whole page, in good light')],
    [<I.Lock key="i" />, t('जो निजी हो उसे पहले ढक दें', 'Cover anything private first')],
    [<I.Ask key="i" />, t('फ़ोटो पढ़ने के लिए भारत की AI कंपनी Sarvam को जाती है और वहाँ 45 दिन तक रह सकती है', 'The photo goes to Sarvam, an Indian AI company, to be read and may stay there for 45 days')],
  ] as const;

  return (
    <main className="start" data-step={step} data-way={way} data-still={still || undefined}
      onTouchStart={(e) => { from.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (from.current ?? 0); if (from.current !== null && Math.abs(d) > 60 && !(d < 0 && stuck)) move(d < 0 ? 1 : -1); from.current = null; }}>
      {opening && <Opening lang={lang} />}
      <header className="start-top">
        {step ? <button className="round w" onClick={() => move(-1)} aria-label={t('वापस', 'Back')}><I.Back /></button> : <Logo lang={lang} />}
        <div className="bits" role="img" aria-label={t(`${LAST + 1} में से ${step + 1}`, `Step ${step + 1} of ${LAST + 1}`)}>{Array.from({ length: LAST + 1 }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        {step < LAST ? <button className="pill" style={{ background: '#fff' }} onClick={() => done('home')}>{t('छोड़ें', 'Skip')}</button> : <span />}
      </header>

      <div className="scene" key={`a${step}`} aria-hidden="true">
        {step === 0 && <><Film name="taalu" wait={opening ? 1250 : 0} loop /><div className="float hi card"><b className="b">{t('नमस्ते, मैं टालू हूँ।', 'Hello, I am Taalu.')}</b><span className="soft">{t('मैं भी काम टालता हूँ। मेरे बाल देखिए।', 'I put things off too. Look at my hair.')}</span></div></>}
        {step === 1 && <Film key={lang} name={lang === 'hi' ? 'scan-hi' : 'scan-en'} />}
        {step === 2 && <Film name="voice" loop />}
        {step === LAST && <Film name="ready" />}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {step === 3 && <img key={mine?.kind ?? 'none'} src={!mine || mine.kind === 'other' ? '/art/pile.webp' : `/art/${mine.art}.webp`} alt="" className={mine && mine.kind !== 'other' ? 'photo' : 'thing'} />}
        {step === 1 && (
          <div className="float a card">
            <span className="small soft">{t('बुधवार तक का समय है', 'You have until Wednesday')}</span>
            <span className="row until"><b className="b" style={{ fontSize: 21, lineHeight: '28px' }}>{t('6 जनवरी', '6 January')}</b>{left > 0 && <b className="b small vio num">{t(`${left} दिन बाकी`, left === 1 ? '1 day left' : `${left} days left`)}</b>}</span>
            <span className="bars" style={{ height: 16, marginTop: 6 }}>{Array.from({ length: 21 }, (_, i) => <i key={i} className={i < 21 - left ? 'gone' : ''} style={{ animationDelay: `${2.5 + i * 0.03}s` }} />)}</span>
          </div>
        )}
        {step === 2 && (
          <>
            <div className="float b said"><Spoken text={t('“हाँ, है मेरे पास”', '“Yes, I have it”')} from={0.55} /></div>
            <div className="float c card"><span className="done"><I.Check n={16} /></span><span><b className="b">{t('जवाब तैयार है', 'Your reply is ready')}</b><br /><span className="small soft">{t('हर बात चिट्ठी से मिलाई गई', 'Every fact matched with the letter')}</span></span></div>
          </>
        )}
      </div>

      <section className="talk" key={`t${step}`}>
        <h1 className="title" ref={head} tabIndex={-1}>{words[step].title}</h1>
        <p className="soft">{words[step].note}</p>
        {step === 0 && (
          <div className="langs" role="group" aria-label={t('भाषा', 'Language')}>
            <LangList />
          </div>
        )}
        {step === 3 && (
          <div className="kinds">
            {KINDS.map((k) => (
              <button key={k.kind} className={`tile kind ${kind === k.kind ? 'on' : ''}`} aria-pressed={kind === k.kind} onClick={() => setKind(k.kind)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/art/${k.art}.webp`} alt="" />
                <span><b className="b">{t(k.name)}</b><br /><span className="small soft">{t(k.eg)}</span></span>
                {kind === k.kind && <span className="tick"><I.Check n={14} /></span>}
              </button>
            ))}
          </div>
        )}
        {step === LAST && <div className="card list">{tips.map(([icon, text], i) => <div key={i} className="row"><span className="vio">{icon}</span><span className="grow">{text}</span></div>)}</div>}
        <div className="start-acts">
          {step < LAST ? <button className="btn main" disabled={stuck} onClick={() => move(1)}>{step === 0 ? t('शुरू करें', 'Start') : t('आगे', 'Next')}<I.Go /></button>
            : <><button className="btn" onClick={() => done(mine?.sample ?? '01')}><I.File />{t('नमूना देखें', 'See a sample')}</button><button className="btn main" onClick={() => done('photo')}><I.Camera />{t('फ़ोटो लें', 'Take the photo')}</button></>}
        </div>
      </section>
    </main>
  );
}
