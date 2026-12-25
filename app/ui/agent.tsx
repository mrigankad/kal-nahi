'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { daysBetween, fullDate, today } from '@/lib/dates';
import * as I from './icons';
import { Logo } from './logo';
import { Sheet } from './parts';
import './agent.css';

type Step = { at: string; what: string; text: string };
type Job = {
  id: string; state: 'new' | 'working' | 'waiting' | 'later' | 'sent' | 'done' | 'stopped' | 'failed'; source: 'mail' | 'message'; from: { name: string; address: string }; subject: string; text: string; at: string; due?: string; remindOn?: string;
  ask?: { id: string; kind: 'choose' | 'paper' | 'approve'; text: string; options: string[] }; draft?: { to: string; subject: string; body: string; files: string[] }; pages: { title: string; url: string }[]; steps: Step[]; files: string[];
};
type State = { mailbox: string; practice: boolean; link: { state: 'off' | 'scan' | 'on'; picture?: string }; checkedAt?: string; trouble?: string; tasks: Job[] };

const api = (path: string, o?: RequestInit) => fetch(`/api/agent/${path}`, o);
const blocked = (j: Job) => j.steps.some((s) => s.what === 'blocked') && j.state === 'stopped';
const LINE = (j: Job) => blocked(j) ? 'Looks like a trick' : j.ask?.kind === 'approve' ? 'Reply is ready for you' : j.ask?.kind === 'paper' ? `Needs your ${j.ask.text}` : j.ask ? j.ask.text
  : { new: 'Starting', working: 'Working on it', waiting: 'Waiting for you', later: `Back on ${j.remindOn ? fullDate(j.remindOn, 'en') : 'a later day'}`, sent: 'Reply sent', done: 'Nothing to do', stopped: 'You chose not to send', failed: 'Needs a look' }[j.state];

function Face({ j }: { j: Job }) {
  if (j.state === 'waiting') return <span className="face ask">{j.ask?.kind === 'approve' ? <I.Send /> : j.ask?.kind === 'paper' ? <I.Camera /> : <I.Ask />}</span>;
  if (j.state === 'new' || j.state === 'working') return <span className="face"><span className="spin" /></span>;
  if (blocked(j)) return <span className="face warn"><I.Lock /></span>;
  if (j.state === 'failed') return <span className="face warn"><I.Ask /></span>;
  return <span className={j.state === 'sent' ? 'face' : 'face quiet'}>{j.state === 'later' ? <I.Bell /> : <I.Check n={21} />}</span>;
}

const DOT: Record<string, ReactNode> = { read: <I.Mail />, letter: <I.Page />, date: <I.Cal />, search: <I.Find />, page: <I.Globe />, ask: <I.Ask />, answer: <I.Check n={16} />, draft: <I.Pen />, blocked: <I.Lock />, sent: <I.Send />, later: <I.Bell />, done: <I.Check n={16} />, trouble: <I.Ask /> };
const TELL: Record<string, (s: Step) => string> = { search: (s) => `Searched for "${s.text}"`, page: (s) => `Read the page "${s.text}"`, ask: (s) => `Asked you: ${s.text}`, answer: (s) => `You said: ${s.text}`, draft: () => 'Wrote a reply and showed it to you' };
const clock = (iso: string) => new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });

function Question({ j }: { j: Job }) {
  const ask = j.ask!;
  const [text, setText] = useState(''), [said, setSaid] = useState(''), [busy, setBusy] = useState(false), [change, setChange] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const go = async (send: () => Promise<Response>) => {
    setBusy(true); setSaid('');
    const r = await send().then((x) => x.json()).catch(() => ({ said: 'The agent did not answer. Is it still running?' }));
    setSaid(r.said ?? 'That did not work. Try again.'); setBusy(false); setText('');
  };
  const answer = (t: string) => go(() => api('answer', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ask: ask.id, text: t }) }));
  const own = (label: string, button: string) => (
    <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) void answer(text); }}>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={label} aria-label={label} maxLength={1000} disabled={busy} autoFocus={change} />
      <button className="btn main mid" style={{ flex: 'none' }} disabled={busy || !text.trim()}>{button}</button>
    </form>
  );
  return (
    <section className="panel" aria-live="polite">
      {ask.kind === 'approve' && j.draft ? <>
        <div><h2>Send this reply?</h2><p className="soft">To {j.from.name}, {j.draft.to}</p></div>
        <p className="reply">{j.draft.body}</p>
        {j.draft.files.length > 0 && <p className="row b"><I.Clip />{j.draft.files.join(', ')}</p>}
        {change ? own('What should change?', 'Change it') : <div className="sendrow">
          <button className="btn main" disabled={busy} onClick={() => void answer('Send')}>{busy ? <span className="spin" /> : <I.Send />}Send</button>
          <button className="btn" disabled={busy} onClick={() => setChange(true)}><I.Pen />Change</button>
          <button className="btn" disabled={busy} onClick={() => void answer('Do not send')}><I.Cross />Do not send</button>
        </div>}
      </> : ask.kind === 'paper' ? <>
        <div><h2>They want your {ask.text}</h2><p className="soft">Add a photo or a PDF. I check that it is the right paper, with your name on it, before it goes with the reply.</p></div>
        <input ref={pick} type="file" accept="image/jpeg,image/png,application/pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void go(() => api(`paper?ask=${ask.id}`, { method: 'POST', headers: { 'Content-Type': f.type }, body: f })); }} />
        <div className="sendrow">
          <button className="btn main" disabled={busy} onClick={() => pick.current?.click()}>{busy ? <span className="spin" /> : <I.Camera />}{busy ? 'Checking the paper' : 'Add the paper'}</button>
          <button className="btn" disabled={busy} onClick={() => void answer('I do not have it')}>I do not have it</button>
        </div>
      </> : <>
        <h2>{ask.text}</h2>
        <div className="choices">{ask.options.map((o) => <button key={o} className="choice" disabled={busy} onClick={() => void answer(o)}>{o}</button>)}</div>
        {own('Or say it in your own words', 'Answer')}
      </>}
      {said && <p className="said">{said}</p>}
    </section>
  );
}

function Work({ j, back, practice }: { j: Job; back: () => void; practice: boolean }) {
  const left = j.due ? daysBetween(today(), j.due) : null;
  return (
    <main className="work picked">
      <button className="pill back" style={{ justifySelf: 'start' }} onClick={back}><I.Back />All</button>
      <header className="work-head">
        <div className="grow"><h1>{j.subject || 'Message'}</h1><p className="soft">{j.from.name}{j.source === 'message' ? ', on WhatsApp' : ''}</p></div>
        {j.due && <span className="due"><I.Cal />{fullDate(j.due, 'en')}{left !== null && left >= 0 && !['sent', 'done'].includes(j.state) ? `, ${left === 0 ? 'today' : left === 1 ? '1 day left' : `${left} days left`}` : ''}</span>}
      </header>
      {j.state === 'waiting' && j.ask && <Question key={j.ask.id} j={j} />}
      {blocked(j) && <div className="warnbox row"><I.Lock /><p><b className="b">Do not answer this one.</b> It asks for things a real office never asks for. If you are not sure, call the number printed on your card or bill.</p></div>}
      {j.state === 'failed' && <div className="warnbox row"><I.Ask /><p className="grow">{j.steps.at(-1)?.text}</p>{!j.draft && <button className="pill" onClick={() => void api(`again?task=${encodeURIComponent(j.id)}`, { method: 'POST' })}>Try again</button>}</div>}
      {j.state === 'sent' && j.draft && <section className="panel"><div><h2>What was sent</h2><p className="soft">To {j.from.name}, {j.draft.to}</p></div><p className="reply">{j.draft.body}</p>{j.draft.files.length > 0 && <p className="row b"><I.Clip />{j.draft.files.join(', ')}</p>}</section>}
      <div className="pair2">
        <section><h2>{j.source === 'message' ? 'Their message' : 'Their email'}</h2><p className="mailtext">{j.text}</p>
          {j.files.map((f, n) => (/\.(png|jpe?g)$/i.test(f) || f === 'photo') ? <img key={n} className="mailfile" src={`/api/agent/file?task=${encodeURIComponent(j.id)}&n=${n}`} alt={`The attached page: ${f}`} /> : <p key={n} className="row b" style={{ marginTop: 12 }}><I.Clip />{f}</p>)}
        </section>
        <section><h2>What I did</h2>
          <ol className="did" style={{ padding: 0 }}>{j.steps.map((s, i) => {
            const page = s.what === 'page' ? j.pages.find((p) => p.title === s.text) : undefined;
            return <li key={i}><span className={`dot ${s.what === 'sent' ? 'sent' : s.what === 'blocked' || s.what === 'trouble' ? 'warn' : ''}`}>{DOT[s.what]}</span><p>{page ? <a href={page.url} target="_blank" rel="noreferrer">{TELL.page(s)}</a> : (TELL[s.what]?.(s) ?? s.text)}<span className="small soft" style={{ display: 'block' }}>{clock(s.at)}{s.what === 'sent' && practice ? ', practice only, nothing left this computer' : ''}</span></p></li>;
          })}</ol>
        </section>
      </div>
    </main>
  );
}

export function AgentScreen() {
  const [s, setS] = useState<State | null>(null), [off, setOff] = useState(false), [open, setOpen] = useState<string | null>(null), [held, setHeld] = useState<string | null>(null), [scan, setScan] = useState(false);
  useEffect(() => {
    const live = new EventSource('/api/agent/live');
    let again: ReturnType<typeof setTimeout>;
    live.onmessage = (e) => { setS(JSON.parse(e.data)); setOff(false); };
    live.onerror = () => { setOff(true); if (live.readyState === EventSource.CLOSED) again = setTimeout(() => location.reload(), 4000); };
    return () => { live.close(); clearTimeout(again); };
  }, []);
  const link = s?.link.state;
  useEffect(() => { if (link === 'on') setScan(false); }, [link]);
  const jobs = s?.tasks ?? [];
  const groups: [string, Job[]][] = [
    ['Needs you', jobs.filter((j) => ['waiting', 'failed'].includes(j.state)).sort((a, b) => (a.due ?? '9').localeCompare(b.due ?? '9'))],
    ['Working on it', jobs.filter((j) => ['new', 'working'].includes(j.state))],
    ['For later', jobs.filter((j) => j.state === 'later')],
    ['Finished', jobs.filter((j) => ['sent', 'done', 'stopped'].includes(j.state))],
  ];
  const job = jobs.find((j) => j.id === open);
  const first = groups[0][1][0] ?? groups[1][1][0] ?? jobs[0];
  const wide = typeof window !== 'undefined' && window.innerWidth >= 900;
  // Once a message that needs you is on the screen it stays there until it is dealt with.
  // Otherwise one that arrives while you read could move under your finger just as you press Send.
  const auto = groups[0][1].find((j) => j.id === held) ?? first;
  if (auto && auto.id !== held) setHeld(auto.id);
  const shown = job ?? (wide ? auto : undefined);
  return (
    <div className="desk" lang="en">
      <header className="desk-head">
        <Logo lang="en" />
        {s && <span className="where"><I.Mail />{s.mailbox}</span>}
        {s && link !== 'off' && <button className={`where ${link === 'on' ? '' : 'off'}`} onClick={() => link === 'scan' && setScan(true)}><I.Share />{link === 'on' ? 'WhatsApp is on' : 'Connect WhatsApp'}</button>}
        {s && <button className="where" onClick={() => void api('check', { method: 'POST' })}><I.Find />Check now</button>}
      </header>
      {off && <div className="warnbox row"><I.Ask /><p>The agent is not running. Start it with <b className="b">npm run agent</b> and this page will come back.</p></div>}
      {s?.trouble && !off && <div className="warnbox row"><I.Ask /><p>{s.trouble} Check the address and the app password.</p></div>}
      {s && <div className="desk-body">
        <nav className="jobs" aria-label="Messages">{groups.filter(([, l]) => l.length).map(([name, l]) => <div key={name}><h2>{name}, {l.length}</h2>{l.map((j) => (
          <button key={j.id} className={`job ${shown?.id === j.id ? 'on' : ''}`} aria-current={shown?.id === j.id} onClick={() => setOpen(j.id)}><Face j={j} /><span className="grow"><b>{j.from.name}</b><span className="small soft">{LINE(j)}</span></span></button>
        ))}</div>)}</nav>
        {shown ? <Work key={shown.id} j={shown} back={() => setOpen(null)} practice={s.practice} /> : !jobs.length && <main className="work picked empty"><img src="/art/plane.webp" alt="" /><h1 className="h2">Nothing waiting</h1><p className="soft">New mail is checked every two minutes.</p></main>}
      </div>}
      {scan && s?.link.picture && <Sheet title="Connect WhatsApp" close={() => setScan(false)}><div className="scan"><img src={s.link.picture} alt="Code to scan with WhatsApp" /><p>On the phone with the spare number, open WhatsApp, then Linked devices, then Link a device. Scan this code.</p></div></Sheet>}
    </div>
  );
}
