'use client';
import { useEffect, useRef, useState } from 'react';
import type { Both, Info, Lang } from '@/lib/types';
import * as I from './icons';
import { Logo } from './logo';
import { useT } from './parts';

type Kind = Info['kind'];
const KINDS: { kind: Kind; name: Both; eg: Both; art: string; sample: string }[] = [
  { kind: 'health', name: { hi: 'हेल्थ क्लेम', en: 'Health claim' }, eg: { hi: 'काग़ज़ माँगे हैं', en: 'They want papers' }, art: 'health', sample: '01' },
  { kind: 'power', name: { hi: 'बिजली', en: 'Electricity' }, eg: { hi: 'बिल या नोटिस', en: 'A bill or notice' }, art: 'power', sample: '11' },
  { kind: 'bank', name: { hi: 'बैंक', en: 'Bank' }, eg: { hi: 'KYC या खाता', en: 'KYC or an account' }, art: 'bank', sample: '22' },
  { kind: 'other', name: { hi: 'कुछ और', en: 'Other' }, eg: { hi: 'कोई भी चिट्ठी', en: 'Any other letter' }, art: 'pile', sample: '18' },
];
const ART = ['drawer', 'scan', 'voice'];
const LAST = 4;

/** The short tour on the first visit: language, what it does, and the letter you have in mind. */
export function Start({ done }: { done: (then: string) => void }) {
  const { t, lang, setLang } = useT();
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<Kind | null>(null);
  const head = useRef<HTMLHeadingElement>(null);
  const from = useRef<number | null>(null);
  const move = (n: number) => setStep((s) => Math.max(0, Math.min(LAST, s + n)));
  const stuck = step === 3 && !kind;
  const moved = useRef(false);
  useEffect(() => { if (moved.current) head.current?.focus({ preventScroll: true }); moved.current = true; }, [step]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === 'ArrowRight' && !stuck) move(1); if (e.key === 'ArrowLeft') move(-1); };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [stuck]);
  const mine = KINDS.find((k) => k.kind === kind);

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
    [<I.Ask key="i" />, t('फ़ोटो पढ़ने के लिए Sarvam को जाती है और वहाँ 45 दिन तक रह सकती है', 'The photo goes to Sarvam to be read and may stay there for 45 days')],
  ] as const;

  return (
    <main className="start" data-step={step}
      onTouchStart={(e) => { from.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { const d = e.changedTouches[0].clientX - (from.current ?? 0); if (from.current !== null && Math.abs(d) > 60 && !(d < 0 && stuck)) move(d < 0 ? 1 : -1); from.current = null; }}>
      <header className="start-top">
        {step ? <button className="round w" onClick={() => move(-1)} aria-label={t('वापस', 'Back')}><I.Back /></button> : <Logo lang={lang} />}
        <div className="bits" role="img" aria-label={t(`${LAST + 1} में से ${step + 1}`, `Step ${step + 1} of ${LAST + 1}`)}>{Array.from({ length: LAST + 1 }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
        {step < LAST ? <button className="pill" style={{ background: '#fff' }} onClick={() => done('home')}>{t('छोड़ें', 'Skip')}</button> : <span />}
      </header>

      <div className="scene" key={`a${step}`} aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={step < 3 ? `/art/start-${ART[step]}.webp` : step === 3 || !mine ? '/art/pile.webp' : mine.kind === 'other' ? '/art/letter.webp' : `/art/${mine.art}.webp`} alt="" className={step === LAST && mine && mine.kind !== 'other' ? 'photo' : ''} />
        {step === 1 && (
          <div className="float a card">
            <span className="small soft">{t('बुधवार तक का समय है', 'You have until Wednesday')}</span>
            <span className="row" style={{ justifyContent: 'space-between' }}><b className="b" style={{ fontSize: 21, lineHeight: '28px' }}>{t('6 जनवरी', '6 January')}</b><b className="b small vio">{t('13 दिन बाकी', '13 days left')}</b></span>
            <span className="bars" style={{ height: 16, marginTop: 6 }}>{Array.from({ length: 21 }, (_, i) => <i key={i} className={i < 8 ? 'gone' : ''} />)}</span>
          </div>
        )}
        {step === 2 && (
          <>
            <div className="float b said">{t('“हाँ, है मेरे पास”', '“Yes, I have it”')}</div>
            <div className="float c card"><span className="done"><I.Check n={16} /></span><span><b className="b">{t('जवाब तैयार है', 'Your reply is ready')}</b><br /><span className="small soft">{t('हर बात चिट्ठी से मिलाई गई', 'Every fact matched with the letter')}</span></span></div>
          </>
        )}
      </div>

      <section className="talk" key={`t${step}`}>
        <h1 className="title" ref={head} tabIndex={-1}>{words[step].title}</h1>
        <p className="soft">{words[step].note}</p>
        {step === 0 && (
          <div className="langs" role="group" aria-label={t('भाषा', 'Language')}>
            {([['hi', 'हिन्दी', 'नमस्ते'], ['en', 'English', 'Hello']] as [Lang, string, string][]).map(([l, name, hello]) => (
              <button key={l} lang={l} className={`tile ${lang === l ? 'on' : ''}`} aria-pressed={lang === l} onClick={() => setLang(l)}><span><b className="b">{name}</b><br /><span className="small soft">{hello}</span></span>{lang === l && <span className="tick"><I.Check n={14} /></span>}</button>
            ))}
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
