'use client';
import { useState, type ReactNode } from 'react';
import { saveReminder } from '@/lib/client';
import { onPhone, ring, shareOut } from '@/lib/phone';
import { addDays, dayMonth, daysBetween, fullDate, isIso, today, weekday } from '@/lib/dates';
import type { Both, Due, Sign } from '@/lib/types';
import type { LetterProps } from './app';
import * as I from './icons';
import { Calendar, Crop, Hear, leftOf, nameOf, Sheet, Top, useT } from './parts';

/** The whole letter in one breath, for reading aloud. */
function useStory({ letter: l }: Pick<LetterProps, 'letter'>) {
  const { t, lang } = useT();
  const left = leftOf(l);
  const when = l.due.state !== 'known' ? t('चिट्ठी में आख़िरी तारीख़ नहीं लिखी है।', 'The letter gives no last date.')
    : left! < 0 ? t(`आख़िरी तारीख़ ${dayMonth(l.due.date, lang)} थी, वह निकल गई है।`, `The last date was ${dayMonth(l.due.date, lang)}. It has passed.`)
    : t(`आख़िरी तारीख़ ${dayMonth(l.due.date, lang)} है। ${left} दिन बाकी हैं।`, `The last date is ${dayMonth(l.due.date, lang)}. You have ${left} days.`);
  return `${t(l.info.headline)}${/[\u0900-\u0b7f]/.test(t(l.info.headline)) ? '। ' : '. '}${t(l.info.todo)} ${when}`;
}

/** The days until the last date, for one letter. */
export function Remind({ letter: l, close }: Pick<LetterProps, 'letter'> & { close: () => void }) {
  const { t, lang } = useT();
  const now = today();
  const last = l.due.state === 'known' && l.due.date >= now ? l.due.date : addDays(now, 30);
  const days = [now, addDays(now, 1), addDays(now, 2), addDays(now, 3), addDays(now, 5), addDays(now, 7)].filter((d) => d <= last);
  return <Ring id={l.id} title={t(nameOf(l))} note={`${t(l.info.todo)} ${l.due.state === 'known' ? t(`आख़िरी तारीख़ ${fullDate(l.due.date, lang)}`, `Last date ${fullDate(l.due.date, lang)}`) : ''}`} days={days} at={19} close={close} />;
}

/** Picks a day and an hour. The Android app rings itself, a browser gives a calendar file. The id says which screen the bell opens. */
export function Ring({ id, title, note, days, at, close }: { id: string; title: string; note: string; days: string[]; at: number; close: () => void }) {
  const { t, lang } = useT();
  const now = today();
  const [day, setDay] = useState(days[0] !== now || new Date().getHours() < at ? days[0] : days[1] ?? now);
  const [hour, setHour] = useState(at);
  const [saved, setSaved] = useState(false);
  const [refused, setRefused] = useState(false);
  const app = onPhone();
  const late = day === now && hour <= new Date().getHours();
  return (
    <Sheet title={t('कब याद दिलाएँ?', 'When should you be reminded?')} close={close}>
      <div className="choices three">{days.map((d) => <button key={d} className={`choice ${d === day ? 'on' : ''}`} aria-pressed={d === day} onClick={() => { setDay(d); setSaved(false); }}><span className="small soft" style={{ display: 'block', fontWeight: 400 }}>{d === now ? t('आज', 'Today') : weekday(d, lang)}</span>{dayMonth(d, lang)}</button>)}</div>
      <div className="choices three">{[9, 13, 19].map((h) => <button key={h} className={`choice ${h === hour ? 'on' : ''}`} aria-pressed={h === hour} onClick={() => { setHour(h); setSaved(false); }}>{t({ 9: 'सुबह 9', 13: 'दोपहर 1', 19: 'शाम 7' }[h]!, { 9: '9 AM', 13: '1 PM', 19: '7 PM' }[h]!)}</button>)}</div>
      <p className="soft small">{late ? t('यह समय निकल गया है। दूसरा चुनें।', 'That time has passed. Choose another.') : refused ? t('सूचना की इजाज़त नहीं मिली। फ़ोन की सेटिंग में चालू करें।', 'Notifications are off for Kal Nahi. Turn them on in your phone’s settings.') : saved && app ? t('हो गया। यह फ़ोन उस समय के आसपास याद दिलाएगा।', 'Done. This phone will remind you around then.') : app ? t('यह फ़ोन उस समय के आसपास सूचना देगा।', 'This phone will notify you around that time.') : saved ? t('फ़ाइल खोलें और कैलेंडर में सेव करें। घंटी वहीं से बजेगी।', 'Open the file and save it in your calendar. The alert comes from there.') : t('यह आपके फ़ोन के कैलेंडर में जुड़ेगा।', 'This goes into your phone’s own calendar.')}</p>
      <button className="btn main" style={{ flex: 'none' }} disabled={late} onClick={async () => { const words = [`${t('कल नहीं', 'Kal Nahi')}: ${title}`, note, day, hour] as const; if (app) { const ok = await ring(...words, id).catch(() => false); setRefused(!ok); setSaved(ok); } else { saveReminder(...words); setSaved(true); } }}><I.Bell />{app ? saved ? t('समय बदलें', 'Change the time') : t('याद दिलाएँ', 'Remind me') : saved ? t('फिर से जोड़ें', 'Add again') : t('कैलेंडर में जोड़ें', 'Add to calendar')}</button>
    </Sheet>
  );
}

const Row = ({ c, name, children }: { c: string; name: string; children: ReactNode }) => <div className="row"><I.Target c={c} /><span className="grow"><span className="first" style={{ display: 'block' }}>{name}</span></span><span style={{ fontSize: 14, textAlign: 'right', maxWidth: '60%' }} className="b soft">{children}</span></div>;

export function Deadline({ letter: l, src, go, back, update }: LetterProps) {
  const { t, lang } = useT();
  const [remind, setRemind] = useState(false);
  const { info, due, raw } = l;
  const left = leftOf(l);
  const story = useStory({ letter: l });
  const span = due.state === 'known' && due.days && due.days <= 45 ? due.days : 21;
  const write = info.action === 'send' || info.action === 'answer';
  const ref: Both = { health: { hi: 'क्लेम नंबर', en: 'Claim number' }, power: { hi: 'कंज़्यूमर नंबर', en: 'Consumer number' }, bank: { hi: 'खाता', en: 'Account' }, other: { hi: 'नंबर', en: 'Number' } }[info.kind];
  const done = l.status === 'done';
  return (
    <>
      <main className="screen">
        <div className="hero">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/art/letter.webp" alt="" />
          <Top title={t(nameOf(l))} back={back} right={<Hear text={story} round />} white />
        </div>
        <div style={{ marginTop: -8 }}><h2 className="title">{t(info.headline)}</h2><p className="soft" style={{ fontSize: 16 }}>{t(info.todo)}</p></div>
        {due.state === 'known' ? (
          <section className="tint col" style={{ gap: 12 }}>
            <div className="row until">
              <div><p className="small soft">{left! < 0 ? t('आख़िरी तारीख़ थी', 'The last date was') : info.action === 'pay' ? t(`${weekday(due.date, lang)} तक भरें`, `Pay by ${weekday(due.date, lang)}`) : t(`${weekday(due.date, lang)} तक का समय है`, `You have until ${weekday(due.date, lang)}`)}</p><p className="b num" style={{ fontSize: 26, lineHeight: '34px' }}>{dayMonth(due.date, lang)}</p></div>
              <b className="b vio num">{left! < 0 ? t(`${-left!} दिन पहले निकली`, `${-left!} days ago`) : left === 0 ? t('आज ही', 'Today') : t(`${left} दिन बाकी`, left === 1 ? '1 day left' : `${left} days left`)}</b>
            </div>
            <div className="bars" aria-hidden="true">{Array.from({ length: span }, (_, i) => <i key={i} className={i < span - Math.max(0, left!) ? 'gone' : ''} />)}</div>
          </section>
        ) : (
          <section className="warnbox row"><I.Bell /><span className="grow">{t('चिट्ठी में आख़िरी तारीख़ नहीं लिखी है।', 'The letter gives no last date.')}</span><button className="b" style={{ color: '#7a4d00' }} onClick={() => go({ at: 'date', id: l.id })}>{t('तारीख़ डालें', 'Set one')}</button></section>
        )}
        <section className="card list">
          {info.action !== 'answer' && info.action !== 'pay' && <Row c="#F0457E" name={t(info.item)}><span style={{ color: l.answer === 'yes' ? 'var(--deep)' : 'var(--pink)' }}>{l.answer === 'yes' ? t('आपके पास है', 'You have it') : info.action === 'visit' ? t('साथ ले जाएँ', 'Take it along') : t('चाहिए', 'Wanted')}</span></Row>}
          {raw.reference.value && <Row c="#2FA8F5" name={t(ref)}>{raw.reference.value}</Row>}
          <Row c="#A085FF" name={t('किसने भेजी', 'From')}>{raw.sender.value ?? t('नाम नहीं मिला', 'No name found')}</Row>
        </section>
        {!write && !done && <button className="btn" onClick={() => setRemind(true)}><I.Bell />{t('याद दिलाएँ', 'Remind me')}</button>}
      </main>
      <div className="acts">
        <button className="btn" onClick={() => go({ at: 'line', id: l.id })}><I.Find />{t('लाइन देखें', 'See the line')}</button>
        {write ? <button className="btn main" onClick={() => go({ at: l.reply ? 'reply' : 'question', id: l.id })}>{l.reply ? <I.Mail /> : <I.Pen />}{l.reply ? t('जवाब देखें', 'See the reply') : t('जवाब लिखें', 'Write the reply')}</button>
          : <button className="btn main" onClick={() => { update({ status: done ? 'new' : 'done', finishedAt: new Date().toISOString() }); if (!done) go({ at: 'home' }); }}>{done ? <I.Undo /> : <I.Check />}{done ? t('अभी बाकी है', 'Not done yet') : info.action === 'pay' ? t('बिल भर दिया', 'I have paid it') : t('काम हो गया', 'I have done it')}</button>}
      </div>
      {remind && <Remind letter={l} close={() => setRemind(false)} />}
    </>
  );
}

export function Line({ letter: l, src, go, back }: LetterProps) {
  const { t, lang } = useT();
  const { raw, due } = l;
  const story = useStory({ letter: l });
  const [whole, setWhole] = useState(false);
  const dateBox = raw.deadlineSentence.box ?? raw.replyDates[0]?.box ?? raw.days.box;
  return (
    <>
      <main className="screen">
        <Top title={t('चिट्ठी की लाइन', 'The line in the letter')} back={back} />
        {src ? <Crop src={src} marks={[{ box: raw.requestSentence.box }, { box: dateBox, yellow: true }, ...(due.state === 'known' && due.from === raw.letterDate.value ? [{ box: raw.letterDate.box, yellow: true }] : [])]} tall={0.4} /> : (
          <section className="tint col" style={{ gap: 10 }}>{raw.requestSentence.value && <p>{raw.requestSentence.value}</p>}{raw.deadlineSentence.value && <p className="b"><span style={{ background: 'var(--mark)' }}>{raw.deadlineSentence.value}</span></p>}</section>
        )}
        <h2 className="title" style={{ fontSize: 22, lineHeight: '32px' }}>{due.state !== 'known' ? t('तारीख़ नहीं लिखी है', 'No date is written') : due.how === 'counted' ? t('तारीख़ ऐसे निकली', 'How the date was counted') : due.how === 'you' ? t('यह तारीख़ आपने बताई', 'You gave this date') : t('यही तारीख़ छपी है', 'This date is printed')}</h2>
        {due.state === 'known' && (due.days && due.from ? (
          <section className="card sums num">
            <div><b>{dayMonth(due.from, lang)}</b><p className="small soft">{raw.countFrom === 'receipt' ? t('चिट्ठी मिली', 'Letter arrived') : t('चिट्ठी की तारीख़', 'Date of letter')}</p></div>
            <div><b>+ {due.days} {t('दिन', 'days')}</b><p className="small soft">{t('चिट्ठी में लिखे', 'In the letter')}</p></div>
            <div><b style={{ color: 'var(--deep)' }}>{dayMonth(due.date, lang)}</b><p className="small soft">{t('आख़िरी तारीख़', 'Last date')}</p></div>
          </section>
        ) : <section className="card"><b className="h2 num" style={{ color: 'var(--deep)' }}>{fullDate(due.date, lang)}</b><p className="small soft">{t('आख़िरी तारीख़', 'Last date')}</p></section>)}
        <Hear text={story} />
        {src && <button className="btn mid whole-letter" onClick={() => setWhole(true)}><I.Page />{t('पूरी चिट्ठी देखें', 'See the whole letter')}</button>}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {whole && src && <Sheet title={t('पूरी चिट्ठी', 'The whole letter')} close={() => setWhole(false)}><img className="letterfull" src={src} alt={raw.text} /></Sheet>}
      </main>
      <div className="acts"><button className="btn" onClick={() => go({ at: 'date', id: l.id })}><I.Cal />{t('तारीख़ बदलें', 'Change the date')}</button><button className="btn main" onClick={back}><I.Check />{t('ठीक है', 'This is right')}</button></div>
    </>
  );
}

const WHY: Record<string, { title: Both; note: Both }> = {
  no_letter_date: { title: { hi: 'चिट्ठी पर तारीख़ नहीं है', en: 'The letter has no date on it' }, note: { hi: 'यह आपको किस दिन मिली? उसी से गिनेंगे।', en: 'What day did it reach you? We will count from there.' } },
  letter_date_unclear: { title: { hi: 'इस चिट्ठी पर कौन सी तारीख़ लिखी है?', en: 'What date is on this letter?' }, note: { hi: 'यह तारीख़ पक्की नहीं पढ़ी गई। चिट्ठी देखकर चुनें।', en: 'We could not read it for sure. Check the letter and choose.' } },
  from_receipt: { title: { hi: 'यह चिट्ठी आपको कब मिली?', en: 'When did this letter reach you?' }, note: { hi: 'इसमें दिन उसी तारीख़ से गिने जाते हैं।', en: 'It counts the days from then.' } },
  days_unclear: { title: { hi: 'यहाँ कितने दिन लिखे हैं?', en: 'How many days does it say here?' }, note: { hi: 'अंक साफ़ नहीं है। हम अंदाज़ा नहीं लगाते।', en: 'The number is not clear. We do not guess.' } },
  days_short: { title: { hi: 'यहाँ कितने दिन लिखे हैं?', en: 'How many days does it say here?' }, note: { hi: 'समय बहुत कम दिख रहा है। शायद कोई अंक मिट गया हो।', en: 'The time looks very short. A digit may have been lost.' } },
  two_dates: { title: { hi: 'इसमें दो तारीख़ें हैं', en: 'It gives two dates' }, note: { hi: 'पक्का न हो तो पहले वाली मानें। वह सुरक्षित है।', en: 'If you are not sure, go with the earlier one. It is safer.' } },
  date_unclear: { title: { hi: 'आख़िरी तारीख़ क्या है?', en: 'What is the last date?' }, note: { hi: 'यह तारीख़ पक्की नहीं पढ़ी गई। चिट्ठी देखकर चुनें।', en: 'We could not read it for sure. Check the letter and choose.' } },
  none: { title: { hi: 'कब तक जवाब देना है?', en: 'When do you want to answer by?' }, note: { hi: 'चिट्ठी में तारीख़ नहीं लिखी। अपनी तारीख़ चुनें।', en: 'The letter gives no date. Choose your own.' } },
  change: { title: { hi: 'सही आख़िरी तारीख़ चुनें', en: 'Choose the right last date' }, note: { hi: 'चिट्ठी देखकर तारीख़ चुनें।', en: 'Check the letter and choose the date.' } },
};

/** Whenever the date is in doubt the app stops here and asks. It never fills in a guess. */
export function SetDate({ letter: l, src, go, back, update, change }: LetterProps & { change?: boolean }) {
  const { t, lang } = useT();
  const { due, raw } = l;
  const now = today();
  const why = change ? (due.state === 'ask' ? due.why : 'change') : due.state === 'ask' ? due.why : 'change';
  const words = WHY[why];
  const askDays = why === 'days_unclear' || why === 'days_short';
  const askStart = why === 'no_letter_date' || why === 'letter_date_unclear' || why === 'from_receipt';
  const written = isIso(raw.letterDate.value) ? raw.letterDate.value : null;
  const [picked, setPicked] = useState<string | null>(null);
  const [typed, setTyped] = useState('');
  const count = Number(typed.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x966)));
  const okDays = Number.isInteger(count) && count > 0 && count <= 365;
  const givenDays = due.state === 'ask' ? due.days ?? null : null;
  const from = askDays ? (raw.countFrom === 'receipt' ? null : written) : askStart ? picked : null;
  const days = askDays ? (okDays ? count : null) : askStart ? givenDays : null;
  const date = askDays || askStart ? (from && days ? addDays(from, days) : null) : picked;
  const left = date ? daysBetween(now, date) : null;
  const save = () => {
    const next: Due | null = date ? { state: 'known', date, how: 'you', ...(from && days ? { from, days } : {}) }
      : askDays && okDays ? { state: 'ask', why: raw.countFrom === 'receipt' ? 'from_receipt' : raw.dateUnclear ? 'letter_date_unclear' : 'no_letter_date', days: count } : null;
    if (!next) return;
    update({ due: next });
    if (next.state === 'known') { if (change) back(); else go({ at: 'letter', id: l.id }, true); }
  };
  const marks = why === 'letter_date_unclear' && raw.letterDate.box ? [{ box: raw.letterDate.box, yellow: true }] : [{ box: raw.deadlineSentence.box, yellow: true }, ...raw.replyDates.map((d) => ({ box: d.box, yellow: true }))];
  return (
    <>
      <main className="screen">
        <Top title={t(nameOf(l))} back={back} />
        {src && <Crop src={src} marks={marks} tall={askStart || why === 'change' || why === 'none' || why === 'date_unclear' ? 0.12 : why === 'two_dates' ? 0.5 : 0.36} />}
        <div><h2 className="title">{t(words.title)}</h2><p className="soft">{t(words.note)}</p></div>
        {why === 'two_dates' && due.state === 'ask' ? (
          <div className="choices">{due.options!.map((d) => <button key={d} className={`choice tall ${picked === d ? 'on' : ''}`} aria-pressed={picked === d} onClick={() => setPicked(d)}><strong className="num">{+d.slice(8)}</strong><span style={{ display: 'block' }}>{dayMonth(d, lang).replace(/^\d+ /, '')}</span><span className="small vio num">{t(`${daysBetween(now, d)} दिन बाकी`, `${daysBetween(now, d)} days left`)}</span></button>)}</div>
        ) : askDays ? (
          <><div className="choices three">{[7, 10, 15, 21, 30, 45].map((n) => <button key={n} className={`choice ${count === n ? 'on' : ''}`} aria-pressed={count === n} onClick={() => setTyped(String(n))}>{t(`${n} दिन`, `${n} days`)}</button>)}</div>
          <input className="field num" inputMode="numeric" maxLength={3} value={typed} onChange={(e) => setTyped(e.target.value.replace(/[^\d०-९]/g, ''))} onKeyDown={(e) => e.key === 'Enter' && save()} placeholder={t('या दिन लिखें', 'Or type the days')} aria-label={t(words.title)} /></>
        ) : (
          <Calendar value={picked} pick={setPicked} from={askStart ? addDays(written ?? now, written ? 0 : -120) : addDays(written ?? now, written ? 0 : -60)} to={askStart ? now : addDays(now, 365)} />
        )}
        {date && <section className="tint row"><I.Bell /><span className="grow"><b className="b">{t(`आख़िरी तारीख़ ${dayMonth(date, lang)}`, `Last date ${dayMonth(date, lang)}`)}</b><br /><span className="small soft num">{left! < 0 ? t('यह तारीख़ निकल चुकी है', 'This date has passed') : t(`${left} दिन बाकी`, `${left} days left`)}</span></span></section>}
      </main>
      <div className="acts">{!change && <button className="btn" onClick={() => go({ at: 'photo' })}><I.Camera />{t('फिर फ़ोटो लें', 'New photo')}</button>}<button className="btn main" disabled={!date && !(askDays && okDays)} onClick={save}><I.Check />{t('यही सही है', 'This is right')}</button></div>
    </>
  );
}

const SIGNS: Record<Sign, { icon: ReactNode; title: Both; note: Both }> = {
  personalPay: { icon: <I.Card />, title: { hi: 'निजी UPI ID पर पैसे माँगे', en: 'It wants money on a personal UPI ID' }, note: { hi: 'कंपनी अपने नाम के खाते में पैसे लेती है', en: 'Companies take payment in their own name' } },
  secret: { icon: <I.Lock />, title: { hi: 'PIN, OTP या कार्ड नंबर माँगा', en: 'It asks for a PIN, OTP or card number' }, note: { hi: 'बैंक यह कभी नहीं पूछता', en: 'A bank never asks for these' } },
  today: { icon: <I.Bolt />, title: { hi: 'आज ही काटने या बंद करने की धमकी', en: 'It threatens to cut you off today' }, note: { hi: 'जल्दी में डराकर पैसे निकलवाए जाते हैं', en: 'Fear and hurry are used to get money' } },
  noReference: { icon: <I.Ask />, title: { hi: 'कोई ग्राहक नंबर नहीं लिखा', en: 'There is no customer number' }, note: { hi: 'असली चिट्ठी पर आमतौर पर लिखा होता है', en: 'A real letter usually has one' } },
};

export function Warning({ letter: l, back, update }: LetterProps) {
  const { t } = useT();
  const [told, setTold] = useState(false);
  const n = l.info.signs.length;
  const text = `${t('यह चिट्ठी मुझे नकली लग रही है। पैसे भेजने से पहले मुझसे बात करें।', 'This letter looks fake to me. Please talk to me before anyone pays.')}\n${l.info.signs.map((s) => `• ${t(SIGNS[s].title)}`).join('\n')}`;
  const tell = async () => {
    try { if (onPhone()) await shareOut(t('कल नहीं', 'Kal Nahi'), text, null); else if (navigator.share) await navigator.share({ text }); else { await navigator.clipboard.writeText(text); setTold(true); } } catch { /* They closed the share box. */ }
  };
  const real = () => {
    const who = { health: { hi: 'बीमा कंपनी', en: 'Your insurer' }, power: { hi: 'बिजली विभाग', en: 'The power company' }, bank: { hi: 'बैंक', en: 'Your bank' }, other: { hi: 'दफ़्तर', en: 'The office' } }[l.info.kind];
    update({ info: { ...l.info, suspicious: false, headline: { hi: `${who.hi} ने आपको लिखा है`, en: `${who.en} wrote to you` }, todo: { hi: 'पहले उनके असली नंबर पर पूछ लें।', en: 'Ask them on their official number first.' } } });
  };
  return (
    <>
      <main className="screen">
        <Top title={t('रुककर देखें', 'Stop and check')} back={back} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="art"><img className="whole" src="/art/hook.webp" alt="" /></div>
        <div><h2 className="title">{t('अभी पैसे मत भेजिए', 'Do not send money yet')}</h2><p className="soft">{n === 1 ? t('इस चिट्ठी में 1 निशान है। यह सबूत नहीं है।', 'This letter shows 1 warning sign. It is not proof.') : t(`इस चिट्ठी में ${n} निशान हैं। ये सबूत नहीं हैं।`, `This letter shows ${n} warning signs. They are not proof.`)}</p></div>
        <section className="card list">{l.info.signs.map((s) => <div key={s} className="row"><span className="round" style={{ background: 'var(--yellow)', color: 'var(--amber)', borderRadius: 14 }}>{SIGNS[s].icon}</span><span className="grow"><b className="b">{t(SIGNS[s].title)}</b><br /><span className="small soft">{t(SIGNS[s].note)}</span></span></div>)}</section>
        <p className="tint" style={{ borderRadius: 20 }}>{t('पूछने के लिए नंबर इस चिट्ठी से नहीं, अपने पुराने बिल या कार्ड से लें।', 'To ask, take the number from an old bill or your card, not from this letter.')}</p>
        {told && <p role="status" className="b vio">{t('संदेश कॉपी हो गया। अब उन्हें भेजें।', 'The message is copied. Now send it to them.')}</p>}
      </main>
      <div className="acts"><button className="btn" onClick={real}><I.Check />{t('यह असली है', 'It is real')}</button><button className="btn main" onClick={tell}><I.Share />{t('घर वालों को बताएँ', 'Tell my family')}</button></div>
    </>
  );
}
