'use client';
import { useEffect, useRef, useState } from 'react';
import { hush, getReply, Trouble, understand } from '@/lib/client';
import { addDays, dayMonth, fullDate, today } from '@/lib/dates';
import { factsFor } from '@/lib/facts';
import { mark, rupees, strangers } from '@/lib/match';
import { paperFine } from '@/lib/paper';
import { isMain } from '@/lib/langs';
import { loadPaper } from '@/lib/store';
import { onPhone, shareOut } from '@/lib/phone';
import type { Answer, Letter } from '@/lib/types';
import type { LetterProps } from './app';
import * as I from './icons';
import { Remind } from './letter';
import { byDue, Hear, isOpen, leftOf, nameOf, Sheet, Top, troubleText, useT } from './parts';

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

  const take = async (given: { audio: Blob } | { typed: string }) => {
    setState('think');
    setNote('');
    try {
      const r = await understand(l.info.question.en, [l.raw.sender.value ?? '', lang === 'hi' ? l.info.item.hi : l.info.item.en], given);
      if (!alive.current) return;
      if (!r.said) { setState('idle'); return setNote(t('आवाज़ नहीं सुनाई दी। फिर बोलें या नीचे चुनें।', 'We could not hear you. Speak again or choose below.')); }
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
    let heardAt = 0;
    const began = performance.now();
    const look = () => {
      ear.getByteTimeDomainData(wave);
      const loud = Math.min(1, Math.sqrt(wave.reduce((a, x) => a + (x - 128) ** 2, 0) / wave.length) / 22);
      setLevel(loud);
      const at = performance.now();
      if (loud > 0.12) heardAt = at;
      // Stops by itself after two quiet seconds, and always before Sarvam's 30 second limit.
      if ((heardAt && at - heardAt > 2000) || at - began > 25_000) return stop.current(true);
      frame = requestAnimationFrame(look);
    };
    rec.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    rec.onstop = () => { off(); ctx.close(); if (keep && alive.current) take({ audio: new Blob(parts, { type: (rec.mimeType || 'audio/webm').split(';')[0] }) }); };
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
  const [copied, setCopied] = useState(false);
  const [opened, setOpened] = useState(false);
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
  const odd = strangers(text, { ...facts, recipient: [facts.recipient, l.raw.recipient.value].filter(Boolean).join(' ') }).filter((x) => /\d|blank/.test(x)).map((x) => (x.startsWith('date ') ? t('एक तारीख़', 'a date') : x));
  const item = t(l.info.item);
  const attach = l.answer === 'yes' && l.info.action !== 'answer';
  const to = l.raw.senderEmail.value ?? '';
  const mail = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(reply.subject)}&body=${encodeURIComponent(reply.body)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(reply.body); setCopied(true); setOpened(true); setTimeout(() => setCopied(false), 2500); } catch { /* The text can still be selected. */ } };
  const canShare = onPhone() || (typeof navigator !== 'undefined' && !!navigator.share);
  const savePaper = () => { if (!file) return; const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const share = async () => { try { if (onPhone()) { await shareOut(reply.subject, reply.body, file); setOpened(true); return; } const withFile = file && navigator.canShare?.({ files: [file] }); await navigator.share({ title: reply.subject, text: reply.body, ...(withFile ? { files: [file] } : {}) }); setOpened(true); } catch { /* They closed the share box. */ } };
  return (
    <>
      <main className="screen">
        <Top title={t('आपका जवाब', 'Your reply')} back={back} />
        <section className="tint col" style={{ gap: 12 }}>
          <div className="row"><span className="round w vio"><I.Mail /></span><span className="grow"><b className="b">{reply.subject}</b><br /><span className="small soft">{t(`${l.raw.sender.value ?? 'कंपनी'} को`, `To ${l.raw.sender.value ?? 'the company'}`)}</span></span></div>
          <p className="reply" lang={l.info.letterLang}>{mark(reply.body, facts).map((m, i) => (m.fact ? <b key={i}>{m.text}</b> : m.text))}</p>
          <p className="row small" style={{ gap: 8, color: 'var(--deep)' }}><I.Check />{t(`${reply.checked} बातें चिट्ठी से मिलाई गईं`, `${reply.checked} facts matched with the letter`)}</p>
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
        <button className="btn mid" onClick={() => { setText(reply.body); setSheet('edit'); }}><I.Pen />{t('बदलें', 'Change it')}</button>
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
      {sheet === 'send' && (
        <Sheet title={t('कैसे भेजना है?', 'How do you want to send it?')} close={() => setSheet(null)}>
          <div className="icons" style={{ gridTemplateColumns: `repeat(${canShare || file ? 3 : 2}, 1fr)` }}>
            <button onClick={() => { setOpened(true); window.location.href = mail; }}><I.Mail />{t('ईमेल', 'Email')}</button>
            <button onClick={copy}><I.Copy />{copied ? t('कॉपी हुआ', 'Copied') : t('कॉपी करें', 'Copy')}</button>
            {canShare ? <button onClick={share}><I.Share />{t('शेयर करें', 'Share')}</button> : file ? <button onClick={savePaper}><I.Picture />{t('काग़ज़ सेव करें', 'Save paper')}</button> : null}
          </div>
          <p className="soft small">{to ? t(`पता चिट्ठी से लिया है: ${to}`, `The address is from the letter: ${to}`) : t('चिट्ठी में ईमेल पता नहीं मिला। कंपनी की वेबसाइट से देखकर डालें।', 'The letter has no email address. Take it from the company’s website.')}{attach ? ` ${file && canShare ? t('शेयर करने पर काग़ज़ साथ जाएगा। ईमेल में खुद जोड़ना होगा।', 'Sharing sends the paper too. In email you add it yourself.') : t(`${item} खुद जोड़ना न भूलें।`, `Remember to add the ${item.replace(/^the /i, '')} yourself.`)}` : ''}</p>
          <button className="btn main" style={{ flex: 'none' }} disabled={!opened} onClick={() => { update({ status: 'sent', finishedAt: new Date().toISOString() }); go({ at: 'sent', id: l.id }, true); }}><I.Check />{t('मैंने भेज दिया', 'I have sent it')}</button>
        </Sheet>
      )}
    </>
  );
}

export function Sent({ letter: l, letters, go, back, open }: LetterProps & { letters: Letter[]; open: (l: Letter) => void }) {
  const { t, lang } = useT();
  const [show, setShow] = useState(false);
  const next = letters.filter((x) => isOpen(x) && !x.info.suspicious).sort(byDue)[0];
  const at = l.finishedAt ? new Date(l.finishedAt) : new Date();
  const left = leftOf(l);
  const nextLeft = next ? leftOf(next) : null;
  const time = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit' }).format(at);
  const check = l.due.state === 'known' && l.due.date >= today() ? addDays(l.due.date, 1) : addDays(today(), 7);
  return (
    <>
      <main className="screen">
        <Top title={t(nameOf(l))} back={back} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <div className="art"><img src="/art/plane.webp" alt="" /></div>
        <div><h2 className="title">{t('जवाब चला गया', 'Your reply is on its way')}</h2><p className="soft">{left === null ? t('यह काम अब टला हुआ नहीं है।', 'This one is no longer waiting.') : left > 0 ? t(`आख़िरी तारीख़ से ${left} दिन पहले।`, `${left} days before the last date.`) : left === 0 ? t('आख़िरी तारीख़ के दिन।', 'On the last date.') : t('तारीख़ निकल गई थी, पर जवाब गया।', 'The date had passed, but the reply has gone.')}</p></div>
        <section className="card steps">
          <i className="a"><I.Check n={14} /></i><div><b className="b">{t('जवाब भेज दिया', 'Reply sent')}</b><p className="small soft">{dayMonth(`${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`, lang)}, {time}</p></div>
          <i className="b" /><div><b className="b">{t('कंपनी के जवाब का इंतज़ार', 'Waiting for their answer')}</b><p className="small soft">{t('जवाब आए तो उसकी भी फ़ोटो लें', 'When it comes, photograph that too')}</p></div>
          <i className="c" /><div><b className="b">{t(`${dayMonth(check, lang)} को देख लें`, `Check on ${dayMonth(check, lang)}`)}</b><p className="small soft">{t('तब तक जवाब न आए तो फिर लिखें', 'If nothing has come, write again')}</p></div>
        </section>
        <button className="tint row tap" style={{ minHeight: 60, padding: '10px 16px', borderRadius: 22 }} onClick={() => setShow(true)}><span className="vio"><I.Page /></span><span className="grow">{t('भेजे गए जवाब की कॉपी', 'Copy of the reply you sent')}</span><b className="b" style={{ color: 'var(--deep)', fontSize: 14 }}>{t('खोलें', 'Open')}</b></button>
      </main>
      <div className="acts"><button className="btn" onClick={() => go({ at: 'home' })}><I.Home />{t('होम', 'Home')}</button>{next ? <button className="btn main" onClick={() => open(next)}>{nextLeft !== null && nextLeft >= 0 ? t(`अगली चिट्ठी, ${nextLeft} दिन बाकी`, `Next letter, ${nextLeft} days left`) : t('अगली चिट्ठी', 'Next letter')}<I.Go /></button> : <button className="btn main" onClick={() => go({ at: 'photo' })}><I.Camera />{t('एक और चिट्ठी', 'Another letter')}</button>}</div>
      {show && <Sheet title={l.reply?.subject ?? ''} close={() => setShow(false)}><p className="reply">{l.reply?.body}</p></Sheet>}
    </>
  );
}
