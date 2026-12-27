'use client';
import { useState, type ReactNode } from 'react';
import { addDays, dayMonth, fullDate, today, weekdayShort } from '@/lib/dates';
import samples from '@/lib/samples.json';
import type { Both, Letter } from '@/lib/types';
import type { Go } from './app';
import * as I from './icons';
import { Example } from './beside';
import { askNow } from '@/lib/again';
import { AskCard, DrawerCard, type DrawerProps } from './drawer';
import { WatchFilm } from './film';
import { Logo, Mark } from './logo';
import { stampsOf } from '@/lib/stamps';
import { StampStrip, Taalu } from './taalu';
import { byDue, Dial, isOpen, LangButton, leftOf, nameOf, Sheet, Top, useT } from './parts';

function Tabs({ at, go }: { at: 'home' | 'all'; go: Go }) {
  const { t } = useT();
  return (
    <nav className="tabs phone-only">
      <button className={at === 'home' ? 'on' : ''} onClick={() => at !== 'home' && go({ at: 'home' })} aria-label={t('होम', 'Home')}><I.Home />{at === 'home' ? <span>{t('होम', 'Home')}</span> : <em>{t('होम', 'Home')}</em>}</button>
      <button className="shoot" onClick={() => go({ at: 'photo' })} aria-label={t('चिट्ठी की फ़ोटो लें', 'Photograph a letter')}><I.Camera /></button>
      <button className={at === 'all' ? 'on' : ''} onClick={() => at !== 'all' && go({ at: 'all' })} aria-label={t('सभी चिट्ठियाँ', 'All letters')}><I.Stack />{at === 'all' ? <span>{t('चिट्ठियाँ', 'Letters')}</span> : <em>{t('चिट्ठियाँ', 'Letters')}</em>}</button>
    </nav>
  );
}

/** The menu on a tablet (a slim rail) and on a laptop (with names). Phones use the bar at the bottom. */
export function Side({ at, waiting, go }: { at: string; waiting: number; go: Go }) {
  const { t, lang } = useT();
  const item = (to: 'home' | 'all' | 'start', icon: ReactNode, name: string, n?: number) => (
    <button className={at === to ? 'on' : ''} aria-current={at === to ? 'page' : undefined} onClick={() => at !== to && go({ at: to })}>{icon}<span>{name}</span>{!!n && <b className="num" aria-label={t(`${n} बाकी`, `${n} waiting`)}>{n}</b>}</button>
  );
  return (
    <nav className="side" aria-label={t('मेन्यू', 'Menu')}>
      <span className="mark"><Mark /></span><span className="full"><Logo lang={lang} /></span>
      <button className="btn main" onClick={() => go({ at: 'photo' })}><I.Camera /><span>{t('नई चिट्ठी', 'New letter')}</span></button>
      {item('home', <I.Home />, t('होम', 'Home'))}
      {item('all', <I.Stack />, t('चिट्ठियाँ', 'Letters'), waiting)}
      {item('start', <I.Ask />, t('कैसे चलता है', 'How it works'))}
      <span className="foot"><LangButton wide /></span>
    </nav>
  );
}

function LetterRow({ l, open }: { l: Letter; open: (l: Letter) => void }) {
  const { t, lang } = useT();
  const left = leftOf(l);
  const closed = !isOpen(l);
  const line = closed ? (askNow(l) ? t('क्या उनका जवाब आया?', 'Did they answer?') : l.status === 'sent' ? t('जवाब भेज दिया', 'Reply sent') : t('हो गया', 'Done')) : l.info.suspicious ? t('पहले जाँच लें', 'Check it first') : l.due.state === 'known' ? dayMonth(l.due.date, lang) : t('तारीख़ पक्की करनी है', 'The date needs checking');
  return (
    <button className="letter" onClick={() => open(l)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={l.info.suspicious ? '/art/hook.webp' : l.info.kind === 'other' ? '/art/pile.webp' : `/art/${l.info.kind}.webp`} alt="" />
      <span className="grow"><h3>{t(nameOf(l))}</h3><span className="small soft">{l.info.suspicious && !closed ? t(l.info.headline) : line}{l.raw.sender.value && !l.info.suspicious && !askNow(l) ? `, ${l.raw.sender.value}` : ''}</span></span>
      {closed ? <span className="done"><I.Check /></span> : <span className="pill s num">{l.info.suspicious ? t('रुकें', 'Stop') : left === null ? t('तारीख़?', 'Date?') : left < 0 ? t('निकल गई', 'Passed') : left === 0 ? t('आज', 'Today') : t(`${left} दिन`, `${left} days`)}</span>}
    </button>
  );
}

const SAMPLE_NOTE: Record<string, Both> = {
  '01': { hi: 'बीमा कंपनी ने क्लेम रोका है', en: 'An insurer has put a claim on hold' },
  '11': { hi: 'बिजली का बिल', en: 'An electricity bill' },
  '22': { hi: 'बैंक में KYC', en: 'KYC at the bank' },
  '18': { hi: 'हिंदी में लिखी चिट्ठी', en: 'A letter written in Hindi' },
  '34': { hi: 'तमिल में लिखी चिट्ठी', en: 'A letter written in Tamil' },
  '26': { hi: 'एक अंक धुंधला है', en: 'One digit is smudged' },
  '28': { hi: 'दो अलग तारीख़ें लिखी हैं', en: 'It gives two different dates' },
  '29': { hi: 'नकली नोटिस', en: 'A fake notice' },
};

export function Samples({ pick }: { pick: (id: string) => void }) {
  const { t } = useT();
  return (
    <div className="letters samples">
      {samples.map((s) => (
        <button key={s.id} className="letter" onClick={() => pick(s.id)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="doc" src={`/samples/${s.id}.webp`} alt="" loading="lazy" />
          <span className="grow"><h3>{t(SAMPLE_NOTE[s.id])}</h3><span className="small soft">{s.raw.sender.value}</span></span>
          <span className="vio"><I.Next /></span>
        </button>
      ))}
    </div>
  );
}

/** Put a file down on a laptop. On a phone this is the camera button. */
function DropHere({ go }: { go: Go }) {
  const { t } = useT();
  return (
    <button className="drop wide-only" onClick={() => go({ at: 'photo' })}>
      <span className="round w vio"><I.File /></span>
      <span><b className="b">{t('चिट्ठी की फ़ोटो या PDF यहाँ छोड़ें', 'Drop a photo or PDF of a letter here')}</b><br /><span className="small soft">{t('या दबाकर चुनें', 'Or click to choose one')}</span></span>
    </button>
  );
}

/** The film, and the tour again. On wider screens the tour is in the side menu. */
function HowItWorks({ go }: { go: Go }) {
  const { t } = useT();
  return (
    <div className="row" style={{ alignSelf: 'center', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
      <WatchFilm />
      <button className="pill phone-only" onClick={() => go({ at: 'start' })}><I.Ask />{t('कैसे चलता है', 'How it works')}</button>
    </div>
  );
}

export function Home({ letters, go, open, openSample, update, ...drawer }: { letters: Letter[]; go: Go; open: (l: Letter) => void; openSample: (id: string) => void; update: (id: string, x: Partial<Letter>) => void } & DrawerProps) {
  const { t, lang } = useT();
  const [sheet, setSheet] = useState(false);
  const now = today();
  const waiting = letters.filter(isOpen).sort(byDue);
  const first = waiting.find((l) => !l.info.suspicious && l.due.state === 'known');
  const rest = letters.filter((l) => l !== first).sort((a, b) => Number(isOpen(b)) - Number(isOpen(a)) || byDue(a, b));
  const dueOn = new Set(waiting.filter((l) => !l.info.suspicious).map((l) => (l.due.state === 'known' ? l.due.date : '')));
  const act = first && (first.info.action === 'pay' ? [<I.Card key="i" />, t('बिल देखें', 'See the bill')] : first.info.action === 'visit' ? [<I.Page key="i" />, t('चिट्ठी देखें', 'See the letter')] : first.status === 'ready' ? [<I.Send key="i" />, t('जवाब भेजें', 'Send the reply')] : [<I.Pen key="i" />, t('जवाब लिखें', 'Write the reply')]);
  const top = <header className="top phone-only"><Logo lang={lang} /><LangButton wide /></header>;

  if (!letters.length) return (
    <main className="screen home">
      {top}
      <div className="intro">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="art hello"><img src="/art/taalu-wave.webp" alt="" /></div>
        <div className="say">
          <h1 className="title">{t('जिस चिट्ठी को टाल रहे हैं, उसका जवाब आज भेजें', 'Answer the letter you keep putting off, today')}</h1>
          <p className="soft">{t('फ़ोटो लें। हम बताएँगे क्या चाहिए, कब तक, और जवाब लिखकर देंगे।', 'Take a photo. See what it wants and by when, and get a reply ready to send.')}</p>
          <button className="btn main" onClick={() => go({ at: 'photo' })}><I.Camera />{t('चिट्ठी की फ़ोटो लें', 'Photograph the letter')}</button>
          <DropHere go={go} />
        </div>
        <Example />
      </div>
      <h2 className="h2" style={{ marginTop: 4 }}>{t('या एक नमूना चिट्ठी खोलें', 'Or open a sample letter')}</h2>
      <Samples pick={openSample} />
      <HowItWorks go={go} />
    </main>
  );

  return (
    <>
      <main className="screen home">
        {top}
        <div className="board">
          <div className="drawerside"><DrawerCard {...drawer} /><StampStrip stamps={stampsOf(letters)} go={go} /></div>
          <AskCard letters={letters} go={go} update={update} />
          <section className="col week" style={{ gap: 8 }}>
            <h1 className="small soft"><b className="b" style={{ color: 'var(--ink)' }}>{t('आज', 'Today')}</b> {fullDate(now, lang)}</h1>
            <div className="days">
              {Array.from({ length: 8 }, (_, i) => addDays(now, i)).map((d, i) => (
                <div key={d} className={`day ${i === 0 ? 'now' : ''} ${dueOn.has(d) ? 'due' : ''}`}><span className="sr">{dayMonth(d, lang)}{dueOn.has(d) ? t(', आख़िरी तारीख़', ', a last date') : ''}</span><b className="num" aria-hidden="true">{+d.slice(8)}</b><span aria-hidden="true">{weekdayShort(d, lang)}</span><i /></div>
              ))}
            </div>
          </section>
          {first && (
            <section className="next row">
              <Dial left={leftOf(first)!} />
              <div className="grow">
                <h2>{t(nameOf(first))}</h2>
                <p className="soft">{t(first.info.headline)}</p>
                <button className="btn main mid" onClick={() => open(first)}>{act}</button>
              </div>
            </section>
          )}
          <DropHere go={go} />
        </div>
        <div className="row" style={{ marginTop: 4 }}><h2 className="h2 grow">{t('आपकी चिट्ठियाँ', 'Your letters')}</h2><button className="pill s" onClick={() => setSheet(true)}><I.Plus />{t('जोड़ें', 'Add')}</button></div>
        {rest.length ? <div className="letters">{rest.map((l) => <LetterRow key={l.id} l={l} open={open} />)}</div> : <p className="soft">{t('और कोई चिट्ठी बाकी नहीं है।', 'No other letters are waiting.')}</p>}
        <HowItWorks go={go} />
      </main>
      <Tabs at="home" go={go} />
      {sheet && (
        <Sheet title={t('चिट्ठी जोड़ें', 'Add a letter')} close={() => setSheet(false)}>
          <button className="btn main" style={{ flex: 'none' }} onClick={() => go({ at: 'photo' })}><I.Camera />{t('फ़ोटो लें या फ़ाइल चुनें', 'Take a photo or choose a file')}</button>
          <h3 className="soft" style={{ fontSize: 14 }}>{t('नमूना चिट्ठियाँ', 'Sample letters')}</h3>
          <Samples pick={openSample} />
        </Sheet>
      )}
    </>
  );
}

export function All({ letters, go, open, clear }: { letters: Letter[]; go: Go; open: (l: Letter) => void; clear: () => void }) {
  const { t } = useT();
  const [clearing, setClearing] = useState(false);
  const [done, setDone] = useState(false);
  const waiting = letters.filter(isOpen).sort(byDue), closed = letters.filter((l) => !isOpen(l));
  const show = done ? closed : waiting;
  return (
    <>
      <main className="screen all">
        <Top title={t('सभी चिट्ठियाँ', 'All letters')} back={() => go({ at: 'home' })} right={<button className="round" disabled={!letters.length} style={{ opacity: letters.length ? 1 : 0.35 }} onClick={() => setClearing(true)} aria-label={t('सब हटाएँ', 'Delete all')}><I.Bin /></button>} />
        <section className="art count">
          <Taalu inside={waiting.length} />
          <div className="col" style={{ position: 'relative', height: '100%', padding: 18 }}>
            <p><b className="b num" style={{ fontSize: 38, lineHeight: '44px' }}>{waiting.length}</b> <b className="h2">{t('बाकी', 'waiting')}</b></p>
            <p className="small soft">{t(`${closed.length} हो गईं`, `${closed.length} done`)}</p>
            <p className="row small soft" style={{ marginTop: 'auto', gap: 6, maxWidth: '58%' }}><span className="vio" style={{ scale: '0.75' }}><I.Lock /></span>{t('इसी डिवाइस पर सेव है', 'Saved on this device')}</p>
          </div>
        </section>
        <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
          <button className="pill" aria-pressed={!done} style={done ? undefined : { background: 'var(--violet)', color: '#fff' }} onClick={() => setDone(false)}>{t('पहले आख़िरी तारीख़', 'Soonest first')}</button>
          <button className="pill" aria-pressed={done} style={done ? { background: 'var(--violet)', color: '#fff' } : undefined} onClick={() => setDone(true)}>{t('हो गया', 'Done')}</button>
        </div>
        {done && <StampStrip stamps={stampsOf(letters)} go={go} />}
        {show.length ? <div className="letters">{show.map((l) => <LetterRow key={l.id} l={l} open={open} />)}</div> : <p className="soft">{done ? t('अभी कोई चिट्ठी पूरी नहीं हुई।', 'No letters are finished yet.') : t('कोई चिट्ठी बाकी नहीं है।', 'No letters are waiting.')}</p>}
      </main>
      <Tabs at="all" go={go} />
      {clearing && (
        <Sheet title={t('इस डिवाइस से सब हटाएँ?', 'Delete everything from this device?')} close={() => setClearing(false)}>
          <p className="soft">{t('चिट्ठियाँ, फ़ोटो और जवाब इस डिवाइस से हट जाएँगे। यह वापस नहीं आएगा। Sarvam के पास पढ़ी गई फ़ोटो 45 दिन तक रह सकती है।', 'Letters, photos and replies will go from this device. This cannot be undone. Sarvam may keep photos it has read for 45 days.')}</p>
          <div className="row" style={{ gap: 10 }}><button className="btn" onClick={() => setClearing(false)}><I.Undo />{t('रहने दें', 'Keep them')}</button><button className="btn main" onClick={() => { clear(); go({ at: 'home' }); }}><I.Bin />{t('सब हटाएँ', 'Delete all')}</button></div>
        </Sheet>
      )}
    </>
  );
}
