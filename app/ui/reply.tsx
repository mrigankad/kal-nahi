'use client';
import { useEffect, useRef, useState } from 'react';
import { hush, getReply, Trouble, understand } from '@/lib/client';
import { checkAfter, checkOn, wroteOn } from '@/lib/again';
import { addDays, dayMonth, daysBetween, fullDate, today } from '@/lib/dates';
import { factsFor } from '@/lib/facts';
import { signer } from '@/lib/frame';
import { mark, rupees, strangers } from '@/lib/match';
import { paperFine } from '@/lib/paper';
import { isMain } from '@/lib/langs';
import { loadPaper } from '@/lib/store';
import type { Answer, Letter } from '@/lib/types';
import type { LetterProps } from './app';
import * as I from './icons';
import { stampsOf } from '@/lib/stamps';
import { Answered, ShareCard, wide } from './drawer';
import { Bubble, Stamp, StampStrip, Taalu, useWords } from './taalu';
import { Remind, Ring } from './letter';
import { byDue, Hear, isOpen, leftOf, nameOf, Sheet, Top, troubleText, useT } from './parts';
import { SendSheet } from './send';

const SHAPE = [0.25, 0.42, 0.7, 0.5, 0.86, 1, 0.64, 0.9, 0.55, 0.74, 0.38, 0.25];

/** What the reply says, in the person's own language. Built from fixed sentences, so only what they added has to be translated. */
function useMeaning({ raw, info, answer = 'yes', said, reply }: Letter): string {
  const { t, lang } = useT();
  if (!reply) return '';
  const changed = reply.changed ? t('आपने जवाब बदला है। पहले उसमें यह लिखा था:', 'You changed this reply. Before that it said:') : '';
  if (isMain(lang)) return [changed, reply.meaning[lang]].filter(Boolean).join(' ');
  const day = raw.letterDate.value ? fullDate(raw.letterDate.value, lang) : '';
  const item = t(info.item), telling = info.action === 'answer' && said;
  return [
    changed,
    day ? t(`यह आपकी ${day} की चिट्ठी के बारे में है।`, `This is about your letter dated ${day}.`) : t('यह आपकी चिट्ठी के बारे में है।', 'This is about your letter.'),
    raw.reference.value && t(`संख्या ${raw.reference.value}।`, `Reference ${raw.reference.value}.`),
    raw.amount.value !== null && t(`रकम ${rupees(raw.amount.value)}।`, `Amount ${rupees(raw.amount.value)}.`),
    telling ? said
      : answer === 'yes' ? t(`आपने जो माँगा था, वह साथ में है: ${item}। कृपया इसे देखकर मेरे मामले को आगे बढ़ाएँ।`, `I have attached what you asked for: ${item}. Please check it and continue with my case.`)
      : answer === 'no' ? t(`आपने जो माँगा था, वह अभी मेरे पास नहीं है: ${item}। कृपया बताएँ कि इसकी जगह क्या भेजूँ।`, `I do not have what you asked for yet: ${item}. Please tell me what I can send instead.`)
      : t(`आपने यह माँगा है: ${item}। कृपया साफ़ बताएँ कि क्या चाहिए और कहाँ से मिलेगा।`, `You have asked for this: ${item}. Please tell me exactly what you need and who can give it to me.`),
    !telling && reply.extra && t(reply.extra),
  ].filter(Boolean).join(' ');
}

export function Question({ letter: l, go, back, update }: LetterProps) {
  const { t, lang, prepare } = useT();
  const [state, setState] = useState<'idle' | 'on' | 'think' | 'heard' | 'write'>('idle');
  const [level, setLevel] = useState(0);
  const [said, setSaid] = useState(l.said ?? '');
  const [answer, setAnswer] = useState<Answer | null>(l.answer ?? null);
  const [typing, setTyping] = useState(false);
  const [draft, setDraft] = useState('');
  const [note, setNote] = useState('');
  const stop = useRef<(keep: boolean) => void>(() => {});
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; stop.current(false); }; }, []);
  const telling = l.info.action === 'answer';
  const question = t(l.info.question);
  const notHeard = t('आवाज़ नहीं सुनाई दी। फिर बोलें या नीचे चुनें।', 'We could not hear you. Speak again or choose below.');

  const take = async (given: { audio: Blob } | { typed: string }) => {
    setState('think');
    setNote('');
    try {
      const r = await understand(l.info.question.en, [l.raw.sender.value ?? '', lang === 'hi' ? l.info.item.hi : l.info.item.en], given);
      if (!alive.current) return;
      if (!r.said) { setState('idle'); return setNote(notHeard); }
      setSaid(r.said);
      setAnswer(telling ? 'yes' : r.answer);
      setState('heard');
      if (!telling && !r.answer) setNote(t('ठीक से समझ नहीं आया। नीचे से एक चुनें।', 'That was not clear. Choose one below.'));
    } catch (e) {
      if (!alive.current) return;
      setState('idle');
      setNote(t(troubleText(e instanceof Trouble ? e.message : 'down')));
    }
  };

  const listen = async () => {
    setNote('');
    hush();
    let stream: MediaStream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); } catch { return setNote(t('माइक नहीं खुला। टाइप करें या नीचे चुनें।', 'The microphone did not open. Type or choose below.')); }
    const off = () => stream.getTracks().forEach((x) => x.stop());
    if (!alive.current) return off();
    const type = ['audio/webm;codecs=opus', 'audio/mp4'].find((x) => MediaRecorder.isTypeSupported(x));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    let keep = true, frame = 0;
    const ctx = new AudioContext(), ear = ctx.createAnalyser(), wave = new Uint8Array(256);
    ear.fftSize = 512;
    ctx.createMediaStreamSource(stream).connect(ear);
    let heardAt = 0, peak = 0;
    const began = performance.now();
    const look = () => {
      ear.getByteTimeDomainData(wave);
      const loud = Math.min(1, Math.sqrt(wave.reduce((a, x) => a + (x - 128) ** 2, 0) / wave.length) / 22);
      setLevel(loud);
      peak = Math.max(peak, loud);
      const at = performance.now();
      if (loud > 0.12) heardAt = at;
      // Stops by itself after two quiet seconds, and always before Sarvam's 30 second limit.
      if ((heardAt && at - heardAt > 2000) || at - began > 25_000) return stop.current(true);
      frame = requestAnimationFrame(look);
    };
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => {
      off();
      ctx.close();
      if (!keep || !alive.current) return;
      // A muted microphone records pure silence, and a speech model can hear a "yes" in it. So silence is never sent.
      if (peak < 0.04) { setState('idle'); return setNote(notHeard); }
      take({ audio: new Blob(parts, { type: (rec.mimeType || 'audio/webm').split(';')[0] }) });
    };
    stop.current = (k) => { if (rec.state === 'inactive') return; keep = k; cancelAnimationFrame(frame); setLevel(0); if (!k && alive.current) setState('idle'); rec.stop(); };
    rec.start();
    setState('on');
    look();
  };

  const write = async (a: Answer, words = said) => {
    setAnswer(a);
    setState('write');
    setNote('');
    try {
      const reply = await getReply(l, a, words, lang);
      await prepare(reply.extra ? [reply.extra.en] : []);
      if (!alive.current) return;
      update({ answer: a, said: words, reply, status: 'ready' });
      go({ at: 'reply', id: l.id }, true);
    } catch (e) {
      if (!alive.current) return;
      setState('heard');
      setNote(t(troubleText(e instanceof Trouble ? e.message : 'down')));
    }
  };

  const busy = state === 'think' || state === 'write';
  const opts: [Answer, string][] = [['yes', t('हाँ, है', 'Yes')], ['no', t('नहीं है', 'No')], ['unsure', t('पता नहीं', 'Not sure')]];
  return (
    <>
      <main className="screen" style={{ gap: 10 }}>
        <Top title={t('एक सवाल', 'One question')} back={back} right={<Hear text={question} round tint />} />
        <h2 className="title big" style={{ padding: '6px 12px 0' }}>{question}</h2>
        <div className="ask">
        <button className={`orb ${state === 'on' || busy ? 'on' : ''}`} style={{ ['--level' as string]: level }} disabled={busy} onClick={() => (state === 'on' ? stop.current(true) : listen())} aria-label={state === 'on' ? t('बोलना पूरा हुआ', 'Finish speaking') : t('बोलकर जवाब दें', 'Answer by speaking')}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span><img src="/art/orb.webp" alt="" /></span>
          {state !== 'on' && <em>{busy ? <span className="spin" /> : <I.Mic />}</em>}
        </button>
        <div style={{ textAlign: 'center', minHeight: 88, width: '100%' }} role="status">
          {state === 'on' && <div className="wave" aria-hidden="true">{SHAPE.map((s, i) => <i key={i} style={{ height: 6 + s * 40 * Math.max(0.12, level) }} />)}</div>}
          <p className="soft" style={{ fontSize: 14 }}>{state === 'on' ? t('सुन रहे हैं', 'Listening') : state === 'think' ? t('समझ रहे हैं', 'Understanding') : state === 'write' ? t('जवाब लिखकर जाँच रहे हैं', 'Writing and checking the reply') : state === 'heard' ? t('आपने कहा', 'You said') : t('दबाकर अपनी भाषा में बोलें', 'Tap and speak in your own language')}</p>
          {said && state !== 'on' && <p style={{ fontSize: 19, lineHeight: '29px', fontWeight: 500 }}>“{said}”</p>}
          {state === 'idle' && !note && <p className="small soft">{t('आवाज़ समझने के लिए Sarvam को जाती है।', 'Your voice goes to Sarvam to be understood.')}</p>}
          {note && <p style={{ color: 'var(--pink)' }}>{note}</p>}
        </div>
        </div>
        {!telling && <div className="choices three">{opts.map(([a, label]) => <button key={a} className={`choice ${answer === a ? 'on' : ''}`} aria-pressed={answer === a} disabled={busy} onClick={() => { stop.current(false); if (state === 'heard') setAnswer(a); else write(a, ''); }}>{a === 'yes' ? <I.Check /> : a === 'no' ? <I.Cross /> : <I.Ask />}{label}</button>)}</div>}
      </main>
      <div className="acts">
        <button className="btn" disabled={busy} onClick={() => { stop.current(false); setDraft(said); setTyping(true); }}><I.Keys />{t('टाइप करें', 'Type')}</button>
        {state === 'on' ? <button className="btn main" onClick={() => stop.current(true)}><I.Check />{t('बोल लिया', 'Done')}</button>
          : <button className="btn main" disabled={busy || !answer || (telling && !said)} onClick={() => answer && write(answer)}><I.Pen />{t('जवाब बनाएँ', 'Make the reply')}</button>}
      </div>
      {typing && (
        <Sheet title={question} close={() => setTyping(false)}>
          <textarea className="field" rows={3} maxLength={400} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder={t('अपने शब्दों में लिखें', 'In your own words')} aria-label={question} />
          <button className="btn main" style={{ flex: 'none' }} disabled={!draft.trim()} onClick={() => { setTyping(false); take({ typed: draft.trim() }); }}><I.Check />{t('हो गया', 'Done')}</button>
        </Sheet>
      )}
    </>
  );
}

export function ReplyScreen({ letter: l, go, back, update }: LetterProps) {
  const { t, lang } = useT();
  const meaning = useMeaning(l);
  const [sheet, setSheet] = useState<'send' | 'edit' | 'remind' | null>(null);
  const [text, setText] = useState(l.reply?.body ?? '');
  useEffect(() => { if (!l.reply) go({ at: 'question', id: l.id }, true); }, [l, go]);
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    let gone = false;
    if (l.paper) loadPaper(l).then((b) => { if (b && !gone) setFile(new File([b], `${l.info.item.en.replace(/[^a-z0-9]+/gi, '-').toLowerCase() || 'paper'}.${b.type.split('/')[1] ?? 'jpg'}`, { type: b.type })); }).catch(() => {});
    return () => { gone = true; };
  }, [l]);
  if (!l.reply) return null;
  const { reply } = l;
  const facts = factsFor(l);
  const name = signer(l);
  const edit = () => { setText(reply.body); setSheet('edit'); };
  const odd = strangers(text, { ...facts, recipient: [facts.recipient, l.raw.recipient.value].filter(Boolean).join(' ') }).filter((x) => /\d|blank/.test(x)).map((x) => (x.startsWith('date ') ? t('एक तारीख़', 'a date') : x));
  const item = t(l.info.item);
  const attach = l.answer === 'yes' && l.info.action !== 'answer';
  return (
    <>
      <main className="screen">
        <Top title={t('आपका जवाब', 'Your reply')} back={back} />
        <section className="tint col" style={{ gap: 12 }}>
          <div className="row"><span className="round w vio"><I.Mail /></span><span className="grow"><b className="b">{reply.subject}</b><br /><span className="small soft">{t(`${l.raw.sender.value ?? 'कंपनी'} को`, `To ${l.raw.sender.value ?? 'the company'}`)}</span></span></div>
          <p className="reply" lang={l.info.letterLang}>{mark(reply.body, facts).map((m, i) => (m.fact ? <b key={i}>{m.text}</b> : m.text))}</p>
          <p className="row small" style={{ gap: 8, color: 'var(--deep)' }}><I.Check />{t(`${reply.checked} बातें चिट्ठी से मिलाई गईं`, `${reply.checked} facts matched with the letter`)}</p>
          {(name ? reply.body.trimEnd().endsWith(name) : !reply.changed) && (
            <div className="row signed">
              <p className="grow small">{name ? t(`${name}: यह नाम चिट्ठी पर लिखा है।`, `${name} is the name on the letter.`) : t('आख़िर में अपना नाम लिख दें।', 'Add your name at the end.')}</p>
              <button className="pill s" onClick={edit}>{t('बदलें', 'Change it')}</button>
            </div>
          )}
        </section>
        {attach && (
          <button className={`${l.paper && paperFine(l.paper) ? 'tint' : 'warnbox'} row tap`} style={{ borderRadius: 20, padding: '12px 16px' }} onClick={() => go({ at: 'paper', id: l.id })}>
            {l.paper && paperFine(l.paper) ? <span className="done" style={{ width: 24, height: 24 }}><I.Check n={14} /></span> : <I.Clip />}
            <span className="grow"><b className="b">{l.paper ? paperFine(l.paper) ? t(`तैयार है: ${item}`, `Ready to go with it: ${item}`) : t(`एक बार और देखें: ${item}`, `Look at this again: ${item}`) : t(`यह साथ में भेजना है: ${item}`, `This goes with it: ${item}`)}</b><br /><span className="small soft">{l.paper ? t('दबाकर देखें या बदलें', 'Tap to see or change it') : t('फ़ोटो लें, हम जाँच लेंगे कि सही है', 'Take a photo and we will check it')}</span></span>
            <I.Next />
          </button>
        )}
        <section className="card col" style={{ gap: 6 }}>
          <h2 style={{ fontSize: 16 }}>{t('इसमें क्या लिखा है', 'What it says')}</h2>
          <p className="soft">{meaning}</p>
          {l.said && reply.source === 'model' && <p className="small b" style={{ color: 'var(--deep)' }}>{t('इसमें आपकी कही बात भी हो सकती है। भेजने से पहले पढ़ लें।', 'It may include what you told us. Read it before you send it.')}</p>}
          {reply.leftOut && <p className="small b" style={{ color: 'var(--deep)' }}>{t('आपकी कही कुछ बात इसमें नहीं आई। आप ख़ुद जोड़ सकते हैं।', 'Some of what you said is not in here. You can add it yourself.')}</p>}
        </section>
        <Hear text={meaning} />
        <button className="btn mid" onClick={edit}><I.Pen />{t('बदलें', 'Change it')}</button>
      </main>
      <div className="acts"><button className="btn" onClick={() => setSheet('remind')}><I.Bell />{t('याद दिलाएँ', 'Remind me')}</button><button className="btn main" onClick={() => setSheet('send')}><I.Send />{t('अभी भेजें', 'Send it now')}</button></div>
      {sheet === 'remind' && <Remind letter={l} close={() => setSheet(null)} />}
      {sheet === 'edit' && (
        <Sheet title={t('जवाब बदलें', 'Change the reply')} close={() => setSheet(null)}>
          <textarea className="field" rows={11} value={text} onChange={(e) => setText(e.target.value)} style={{ fontSize: 16, lineHeight: '24px' }} aria-label={t('जवाब', 'Reply')} />
          {odd.length > 0 && <p className="warnbox">{t(`यह चिट्ठी में नहीं मिला: ${odd.join(', ')}। एक बार देख लें।`, `Not found in the letter: ${odd.join(', ')}. Please check it.`)}</p>}
          <button className="btn main" style={{ flex: 'none' }} disabled={!text.trim()} onClick={() => { const same = text === reply.body; update({ reply: { ...reply, body: text, checked: mark(text, facts).filter((m) => m.fact).length, changed: reply.changed || !same } }); setSheet(null); }}><I.Check />{t('सेव करें', 'Save')}</button>
        </Sheet>
      )}
      {sheet === 'send' && <SendSheet subject={reply.subject} body={reply.body} to={l.raw.senderEmail.value ?? ''} file={file} item={attach ? item : undefined} close={() => setSheet(null)} sent={() => { const now = new Date().toISOString(); update({ status: 'sent', finishedAt: now, wrote: [now], check: checkAfter(l, today()) }); go({ at: 'sent', id: l.id }, true); }} />}
    </>
  );
}

export function Sent({ letter: l, letters, inside, out, emptied, go, back, open, update }: LetterProps & { letters: Letter[]; inside: number; out: number; emptied: string | null; open: (l: Letter) => void }) {
  const { t, lang } = useT();
  const [sheet, setSheet] = useState<'copy' | 'check' | 'next' | 'came' | 'card' | null>(null);
  const words = useWords(inside);
  // Only a letter answered just now gets its stamp pressed on.
  const [fresh] = useState(() => (l.wrote ?? []).length === 1 && Date.now() - Date.parse(l.wrote![0]) < 6000);
  const next = letters.filter((x) => isOpen(x) && !x.info.suspicious).sort(byDue)[0];
  const nextLeft = next ? leftOf(next) : null;
  const wrote = wroteOn(l), day = wrote[0] ?? today(), check = checkOn(l);
  const left = l.due.state === 'known' ? daysBetween(day, l.due.date) : null;
  const tomorrow = addDays(today(), 1);
  return (
    <>
      <main className="screen">
        <Top title={t(nameOf(l))} back={back} />
        <div className={`art sentart ${fresh ? 'fresh' : ''} ${inside ? '' : 'rest'}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {inside ? <img className="cheer" src={`/art/taalu-cheer-${Math.min(7, inside)}.webp`} alt="" /> : <Taalu inside={0} />}
          <span className="pressed"><Stamp kind={l.info.kind} day={day} />{!inside && emptied && <Stamp kind="empty" day={emptied} />}</span>
          {!inside && <Bubble side="left">{words}</Bubble>}
        </div>
        <div>
          <h2 className="title">{inside ? t('दराज़ से एक चिट्ठी कम हुई', 'One less in the drawer') : t('आपकी दराज़ ख़ाली है', 'Your drawer is empty')}</h2>
          <p className="soft">{left === null ? t('यह काम अब टला हुआ नहीं है।', 'This one is no longer waiting.') : left > 0 ? t(`जवाब आख़िरी तारीख़ से ${left} दिन पहले गया।`, `Your reply went ${left} days before the last date.`) : left === 0 ? t('जवाब आख़िरी तारीख़ के दिन गया।', 'Your reply went on the last date.') : t('तारीख़ निकल गई थी, पर जवाब गया।', 'The date had passed, but the reply has gone.')}{inside ? ` ${t(`${inside} बाकी हैं।`, inside === 1 ? `${inside} letter is left.` : `${inside} letters are left.`)}` : ''}</p>
        </div>
        <StampStrip stamps={stampsOf(letters)} go={go} />
        {!inside && <button className="btn" onClick={() => setSheet('card')}><I.Share />{t('कार्ड बनाएँ', 'Make a card')}</button>}
        <section className="card">
          <div className="steps">
            <i className="a"><I.Check n={14} /></i><div><b className="b">{t('जवाब भेज दिया', 'Reply sent')}</b><p className="small soft">{dayMonth(day, lang)}{wrote.length > 1 ? `, ${t(`फिर लिखा: ${dayMonth(wrote.at(-1)!, lang)}`, `wrote again on ${dayMonth(wrote.at(-1)!, lang)}`)}` : ''}</p></div>
            <i className="b" /><div><b className="b">{t('कंपनी के जवाब का इंतज़ार', 'Waiting for their answer')}</b><p className="small soft">{t('जवाब आए तो उसकी भी फ़ोटो लें', 'When it comes, photograph that too')}</p></div>
            <i className="c" /><div><b className="b">{t(`${dayMonth(check, lang)} को हम पूछेंगे`, `We ask on ${dayMonth(check, lang)}`)}</b><p className="small soft">{t('तब तक कुछ न आए तो दूसरी चिट्ठी तैयार है', 'If nothing has come, a second letter is ready')}</p></div>
          </div>
          <div className="row pairs"><button className="btn mid" onClick={() => setSheet('came')}><I.Check />{t('जवाब आ गया', 'They answered')}</button><button className="btn mid" onClick={() => go({ at: 'again', id: l.id })}><I.Pen />{t('फिर लिखें', 'Write again')}</button></div>
        </section>
        <button className="tint row tap" style={wide} onClick={() => setSheet('check')}><span className="vio"><I.Bell /></span><span className="grow">{t(`${dayMonth(check, lang)} को याद दिलाएँ`, `Remind me on ${dayMonth(check, lang)}`)}</span><span className="vio"><I.Next /></span></button>
        {inside > 0 && <button className="tint row tap" style={wide} onClick={() => setSheet('next')}><span className="vio"><I.Cal /></span><span className="grow">{t('अगली चिट्ठी का समय चुनें', 'Pick a time for the next letter')}</span><span className="vio"><I.Next /></span></button>}
        {l.reply && <button className="tint row tap" style={wide} onClick={() => setSheet('copy')}><span className="vio"><I.Page /></span><span className="grow">{t('भेजे गए जवाब की कॉपी', 'Copy of the reply you sent')}</span><span className="vio"><I.Next /></span></button>}
      </main>
      <div className="acts"><button className="btn" onClick={() => go({ at: 'home' })}><I.Home />{t('होम', 'Home')}</button>{next ? <button className="btn main" onClick={() => open(next)}>{nextLeft !== null && nextLeft >= 0 ? t(`अगली चिट्ठी, ${nextLeft} दिन बाकी`, `Next letter, ${nextLeft} days left`) : t('अगली चिट्ठी', 'Next letter')}<I.Go /></button> : <button className="btn main" onClick={() => go({ at: 'photo' })}><I.Camera />{t('एक और चिट्ठी', 'Another letter')}</button>}</div>
      {sheet === 'copy' && <Sheet title={l.reply?.subject ?? ''} close={() => setSheet(null)}><p className="reply">{l.reply?.body}</p></Sheet>}
      {sheet === 'card' && <ShareCard out={out} close={() => setSheet(null)} />}
      {sheet === 'came' && <Answered close={() => setSheet(null)} settle={() => { update({ status: 'done' }); go({ at: 'home' }); }} go={go} />}
      {sheet === 'check' && <Ring id={`sent/${l.id}`} title={t('क्या उनका जवाब आया?', 'Did they answer?')} note={`${t(nameOf(l))}. ${t('तब तक कुछ न आए तो दूसरी चिट्ठी तैयार है', 'If nothing has come, a second letter is ready')}`} days={[check, addDays(check, 1), addDays(check, 2)]} at={9} close={() => setSheet(null)} />}
      {sheet === 'next' && <Ring id={next ? `letter/${next.id}` : 'home'} title={t('दराज़ से एक चिट्ठी निकालें', 'Take one letter out of the drawer')} note={t('पहला कदम बस एक फ़ोटो है।', 'The first step is only a photo.')} days={[tomorrow, addDays(tomorrow, 1), addDays(tomorrow, 2)]} at={19} close={() => setSheet(null)} />}
    </>
  );
}
