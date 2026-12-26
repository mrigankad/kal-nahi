'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { askNow, checkOn, secondLetter, wroteOn } from '@/lib/again';
import { goalDays, type Drawer } from '@/lib/drawer';
import { addDays, dayMonth, fullDate, today } from '@/lib/dates';
import { factsFor } from '@/lib/facts';
import { mark } from '@/lib/match';
import type { Letter } from '@/lib/types';
import type { LetterProps } from './app';
import * as I from './icons';
import { Hear, nameOf, Sheet, Top, useT } from './parts';
import { canShare, give, save, SendSheet } from './send';

export type DrawerProps = { drawer: Drawer; inside: number; out: number; setDrawer: (f: (d: Drawer) => Drawer) => void };

/** The drawer with that many letters in it. When one has just been answered, it lifts out. */
export function DrawerArt({ inside, leaving }: { inside: number; leaving?: boolean }) {
  const pic = (n: number) => `/art/drawer-${Math.min(7, n)}.webp`;
  return (
    <span className={`drawer ${leaving ? 'leaving' : ''}`} aria-hidden="true">
      {/* eslint-disable @next/next/no-img-element */}
      {leaving && <img src={pic(inside + 1)} alt="" />}
      <img className="now" src={pic(inside)} alt="" />
      {leaving && <img className="one" src="/art/one.webp" alt="" />}
      {/* eslint-enable @next/next/no-img-element */}
    </span>
  );
}

/** The first thing on the home screen: what is left, and by when they want to be done. */
export function DrawerCard({ drawer, inside, out, setDrawer }: DrawerProps) {
  const { t, lang } = useT();
  const [sheet, setSheet] = useState<'goal' | 'card' | null>(null);
  const goal = drawer.by && drawer.by >= today() ? drawer.by : null;
  return (
    <section className="drawercard">
      <DrawerArt inside={inside} />
      <div className="col">
        {inside ? <><b className="b num big">{inside}</b><b className="h2">{t('बाकी', 'waiting')}</b></> : <h2 className="title">{t('आपकी दराज़ ख़ाली है', 'Your drawer is empty')}</h2>}
        {out > 0 && <p className="small soft">{t(`${out} हो गईं`, `${out} done`)}</p>}
      </div>
      {inside || !out ? <button className="pill s" onClick={() => setSheet('goal')}><I.Target c="var(--violet)" />{goal ? t(`${dayMonth(goal, lang)} तक ख़ाली`, `Empty by ${dayMonth(goal, lang)}`) : t('लक्ष्य चुनें', 'Set a goal')}</button>
        : <button className="pill s" onClick={() => setSheet('card')}><I.Share />{t('कार्ड बनाएँ', 'Make a card')}</button>}
      {sheet === 'goal' && <Goal drawer={drawer} photographed={inside - drawer.home} setDrawer={setDrawer} close={() => setSheet(null)} />}
      {sheet === 'card' && <ShareCard out={out} close={() => setSheet(null)} />}
    </section>
  );
}

function Goal({ drawer, photographed, setDrawer, close }: { drawer: Drawer; photographed: number; setDrawer: DrawerProps['setDrawer']; close: () => void }) {
  const { t, lang } = useT();
  const days = goalDays(today());
  const [home, setHome] = useState(drawer.home);
  const [by, setBy] = useState(drawer.by && days.includes(drawer.by) ? drawer.by : days[1]);
  return (
    <Sheet title={t('घर पर और कितनी चिट्ठियाँ रुकी हैं?', 'How many more letters are waiting at home?')} close={close}>
      <div className="goalart"><DrawerArt inside={photographed + home} /></div>
      <p className="soft small">{t('अंदाज़ा भी चलेगा। उन्हें अभी खोलना ज़रूरी नहीं है।', 'A guess is fine. You do not have to open them now.')}</p>
      <div className="choices" style={{ gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>{[0, 1, 2, 3, 4, 5, 6].map((n) => <button key={n} className={`choice num ${n === home ? 'on' : ''}`} style={{ paddingInline: 0 }} aria-pressed={n === home} onClick={() => setHome(n)}>{n === 6 ? '6+' : n}</button>)}</div>
      <h3 style={{ fontSize: 16 }}>{t('दराज़ कब तक ख़ाली करनी है?', 'When should the drawer be empty?')}</h3>
      <div className="choices three">{days.map((d) => <button key={d} className={`choice ${d === by ? 'on' : ''}`} aria-pressed={d === by} onClick={() => setBy(d)}>{dayMonth(d, lang)}</button>)}</div>
      <button className="btn main" style={{ flex: 'none' }} onClick={() => { setDrawer(() => ({ home, by })); close(); }}><I.Check />{t('सेव करें', 'Save')}</button>
    </Sheet>
  );
}

/** Draws the card on this device. It holds a number and a day, and nothing from any letter. */
async function draw(words: { title: string; line: string; name: string }): Promise<File> {
  const W = 1080, H = 1350, pad = 84, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!, font = getComputedStyle(document.body).fontFamily;
  const img = new Image();
  img.src = '/art/drawer-0.webp';
  await Promise.all([img.decode(), document.fonts.load(`600 100px ${font}`, words.title), document.fonts.load(`400 52px ${font}`, words.line)]);
  x.fillStyle = '#f2eefe'; x.fillRect(0, 0, W, H);
  x.drawImage(img, 0, H - 790, W, 675);
  const put = (text: string, weight: number, size: number, high: number, y: number, colour: string) => {
    x.font = `${weight} ${size}px ${font}`; x.fillStyle = colour;
    let line = '';
    for (const w of text.split(' ')) {
      if (line && x.measureText(`${line} ${w}`).width > W - pad * 2) { x.fillText(line, pad, y); y += high; line = w; } else line = line ? `${line} ${w}` : w;
    }
    x.fillText(line, pad, y);
    return y + high;
  };
  const end = put(words.title, 600, 100, 124, 190, '#1f2024');
  put(words.line, 400, 52, 74, end - 14, '#5c5c66');
  put(words.name, 600, 44, 60, H - 78, '#5430db');
  const b = await new Promise<Blob>((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error('no card'))), 'image/png'));
  return new File([b], 'kal-nahi.png', { type: 'image/png' });
}

export function ShareCard({ out, close }: { out: number; close: () => void }) {
  const { t, lang } = useT();
  const [card, setCard] = useState<{ file: File; url: string } | null>(null);
  const title = t('मेरी दराज़ ख़ाली है।', 'My drawer is empty.');
  const line = out === 1 ? t('जो चिट्ठी टल रही थी, उसका काम हो गया।', 'The letter I kept putting off is dealt with.') : t(`जो ${out} चिट्ठियाँ टल रही थीं, उन सबका काम हो गया।`, `${out} letters I kept putting off, all dealt with.`);
  const name = `${t('कल नहीं', 'Kal Nahi')}, ${fullDate(today(), lang)}`;
  useEffect(() => {
    let gone = false, url = '';
    draw({ title, line, name }).then((file) => { if (!gone) setCard({ file, url: (url = URL.createObjectURL(file)) }); }).catch(() => {});
    return () => { gone = true; if (url) URL.revokeObjectURL(url); };
  }, [title, line, name]);
  const can = canShare();
  return (
    <Sheet title={t('आपका कार्ड', 'Your card')} close={close}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <div className="sharecard">{card && <img src={card.url} alt={`${title} ${line}`} />}</div>
      <p className="soft small">{t('इसमें सिर्फ़ गिनती और तारीख़ है। किसी चिट्ठी या दफ़्तर का नाम नहीं।', 'It shows only the number and the date, with no names from your letters.')}</p>
      <button className="btn main" style={{ flex: 'none' }} disabled={!card} onClick={() => { if (!card) return; if (can) give(title, `${title} ${line} https://kal-nahi.vercel.app`, card.file).catch(() => {}); else save(card.file); }}>{can ? <I.Share /> : <I.Picture />}{can ? t('शेयर करें', 'Share') : t('कार्ड सेव करें', 'Save the card')}</button>
    </Sheet>
  );
}

/** Asks about the oldest case where an answer should have come by now. Only one at a time. */
export function AskCard({ letters, go, update }: { letters: Letter[]; go: LetterProps['go']; update: (id: string, x: Partial<Letter>) => void }) {
  const { t, lang } = useT();
  const l = letters.filter((x) => askNow(x)).sort((a, b) => checkOn(a).localeCompare(checkOn(b)))[0];
  const [yes, setYes] = useState(false);
  if (!l) return null;
  return (
    <section className="askcard">
      <div><h2 className="h2">{t('क्या उनका जवाब आया?', 'Did they answer?')}</h2><p className="small soft">{t(nameOf(l))}{l.raw.sender.value ? `, ${l.raw.sender.value}` : ''}<br />{t(`आपने ${dayMonth(wroteOn(l).at(-1)!, lang)} को लिखा था।`, `You wrote on ${dayMonth(wroteOn(l).at(-1)!, lang)}.`)}</p></div>
      <div className="row" style={{ gap: 8 }}><button className="btn mid" onClick={() => setYes(true)}><I.Check />{t('हाँ, आया', 'Yes, it came')}</button><button className="btn mid" onClick={() => go({ at: 'again', id: l.id })}><I.Pen />{t('अभी नहीं', 'Nothing yet')}</button></div>
      {yes && <Answered close={() => setYes(false)} settle={() => { update(l.id, { status: 'done' }); setYes(false); }} go={go} />}
    </section>
  );
}

export function Answered({ close, settle, go }: { close: () => void; settle: () => void; go: LetterProps['go'] }) {
  const { t } = useT();
  return (
    <Sheet title={t('उन्होंने क्या कहा?', 'What did they say?')} close={close}>
      <button className="btn main" style={{ flex: 'none' }} onClick={settle}><I.Check />{t('मामला निपट गया', 'It is settled')}</button>
      <button className="btn" onClick={() => { settle(); go({ at: 'photo' }); }}><I.Camera />{t('और कुछ माँगा है, उसकी फ़ोटो लें', 'They want more, photograph it')}</button>
    </Sheet>
  );
}

/** Nothing came back. The second letter is ready, and needs no reading by any model. */
export function Again({ letter: l, go, back, update }: LetterProps) {
  const { t } = useT();
  const [sending, setSending] = useState(false);
  const { subject, top, body } = secondLetter(l);
  const facts = factsFor(l);
  const seen = mark(top, { ...facts, dates: [...facts.dates, ...wroteOn(l)] });
  return (
    <>
      <main className="screen">
        <Top title={t('दूसरी चिट्ठी', 'Second letter')} back={back} />
        <div><h2 className="title">{t('जवाब नहीं आया? एक बार फिर लिखें', 'Nothing came back? Write once more')}</h2><p className="soft">{t('यह चिट्ठी तैयार है। पढ़ें और भेज दें।', 'This letter is ready. Read it and send it.')}</p></div>
        <section className="tint col" style={{ gap: 12 }}>
          <div className="row"><span className="round w vio"><I.Mail /></span><b className="grow b">{subject}</b></div>
          <p className="reply" lang={l.info.letterLang}>{seen.map((m, i) => (m.fact ? <b key={i}>{m.text}</b> : m.text))}</p>
          <p className="row small" style={{ gap: 8, color: 'var(--deep)' }}><I.Check />{t('हर तारीख़ और नंबर आपकी चिट्ठी और जवाब से है', 'Every date and number is from the letter and your reply')}</p>
        </section>
        <Hear text={t('इसमें लिखा है कि आप जवाब भेज चुके हैं और अभी तक इंतज़ार कर रहे हैं। यह पूछती है कि आपके मामले में क्या हो रहा है और वे कब जवाब देंगे।', 'It says that you have already replied and are still waiting. It asks what is happening with your case and when they will answer.')} />
      </main>
      <div className="acts"><button className="btn" onClick={() => { update({ check: addDays(today(), 3) }); go({ at: 'home' }); }}><I.Bell />{t('3 दिन बाद पूछें', 'Ask in 3 days')}</button><button className="btn main" onClick={() => setSending(true)}><I.Send />{t('अभी भेजें', 'Send it now')}</button></div>
      {sending && <SendSheet subject={subject} body={body} to={l.raw.senderEmail.value ?? ''} close={() => setSending(false)} sent={() => { const now = new Date().toISOString(); update({ status: 'sent', wrote: [...(l.wrote ?? (l.finishedAt ? [l.finishedAt] : [])), now], check: addDays(today(), 7) }); go({ at: 'sent', id: l.id }, true); }} />}
    </>
  );
}

export const wide: CSSProperties = { minHeight: 60, padding: '10px 16px', borderRadius: 22 };
