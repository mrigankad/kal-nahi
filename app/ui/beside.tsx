'use client';
import { useRef } from 'react';
import samples from '@/lib/samples.json';
import type { Box, Letter, Raw } from '@/lib/types';
import * as I from './icons';
import { useT } from './parts';

const pc = (n: number) => `${(n * 100).toFixed(2)}%`;
const Mark = ({ box, y }: { box: Box; y: boolean }) => <mark className={y ? 'y' : ''} style={{ left: pc(box[0] - 0.008), top: pc(box[1] - 0.004), width: pc(box[2] - box[0] + 0.016), height: pc(box[3] - box[1] + 0.008) }} />;

/** On a wide screen the real letter stays next to the app, with the lines that matter marked on it. */
export function Beside({ letter: l, src }: { letter: Letter; src: string }) {
  const { t } = useT();
  const { raw } = l;
  const marks = [
    { box: raw.requestSentence.box, y: false },
    ...(raw.deadlineSentence.box ? [{ box: raw.deadlineSentence.box, y: true }] : []),
    ...raw.replyDates.filter(() => !raw.deadlineSentence.box || raw.replyDates.length > 1).map((d) => ({ box: d.box, y: true })),
  ];
  // Brings the marked line into view when the letter is taller than its box.
  const box = useRef<HTMLDivElement>(null);
  const top = raw.requestSentence.box?.[1] ?? raw.deadlineSentence.box?.[1] ?? 0;
  const show = () => { const b = box.current; if (b) b.scrollTop = (b.firstElementChild as HTMLElement).offsetHeight * top - b.clientHeight * 0.3; };
  return (
    <aside className="beside" aria-label={t('आपकी चिट्ठी', 'Your letter')}>
      <div className="row small" style={{ gap: 18 }}>
        <b className="b grow" style={{ fontSize: 17 }}>{t('आपकी चिट्ठी', 'Your letter')}</b>
        {raw.requestSentence.box && <span className="key"><i />{t('क्या चाहिए', 'What they want')}</span>}
        {marks.some((m) => m.y && m.box) && <span className="key"><i className="y" />{t('कब तक', 'By when')}</span>}
      </div>
      {/* The inner box is as tall as the whole page, so the marks stay on their lines when the outer one scrolls. */}
      <div className="sheetpage" ref={box} tabIndex={0}><div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt={raw.text} onLoad={show} ref={(i) => { if (i?.complete) show(); }} />
        {marks.map((m, i) => m.box && <Mark key={i} box={m.box} y={m.y} />)}
      </div></div>
    </aside>
  );
}

/** The start screen on a wide window: a sample letter, and the reply the app made for it. */
export function Example() {
  const { t } = useT();
  const raw = samples[0].raw as unknown as Raw;
  const { requestSentence: ask, deadlineSentence: by } = raw;
  return (
    <section className="welcome wide-only" aria-label={t('एक नमूना', 'An example')}>
      <h2>{t('चिट्ठी आई, जवाब तैयार', 'From their letter to your reply')}</h2>
      <p className="soft">{t('यह नमूना चिट्ठी है। नीचे से इसे खोलकर देखें।', 'This is a sample letter. Open it below to try it.')}</p>
      <div className="paper"><div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/samples/01.webp" alt={raw.text} />
        {ask.box && <Mark box={ask.box} y={false} />}
        {by.box && <Mark box={by.box} y />}
      </div></div>
      <div className="answer">
        <p className="reply" lang="en">This is about your letter dated <b>16 December 2026</b>, reference <b>CLM-2026-48213</b>, for <b>₹64,200</b>. I have attached what you asked for: <b>discharge summary</b>. Please check it and continue with my case.</p>
        <p className="row small b" style={{ gap: 8, marginTop: 10, color: 'var(--deep)' }}><I.Check n={18} />{t('हर बात चिट्ठी से मिलाई गई', 'Every fact matched with the letter')}</p>
      </div>
    </section>
  );
}
