'use client';
import type { ReactNode } from 'react';
import type { Info } from '@/lib/types';
import { markOf, PAGE, toFill, type Stamp as Got } from '@/lib/stamps';
import type { Go } from './app';
import * as I from './icons';
import { useT } from './parts';

/* eslint-disable @next/next/no-img-element */

/** Taalu is the drawer. The more letters he holds, the more worried he looks. How long the person was away never shows on him. */
export function Taalu({ inside }: { inside: number }) {
  const n = Math.min(7, Math.max(0, inside));
  return (
    <span className="taalu" aria-hidden="true">
      <img src={`/art/taalu-${n}.webp`} alt="" />
      {n > 0 && <img className="blink" src={`/art/taalu-${n}-blink.webp`} alt="" />}
    </span>
  );
}

/** What he says about that many letters. */
export function useWords(inside: number) {
  const { t } = useT();
  if (!inside) return t('कितना हल्का लग रहा है! अब आराम।', 'So light! I can rest now.');
  if (inside === 1) return t('बस एक बची है। निकालें?', 'Only one left. Shall we?');
  if (inside < 4) return t('एक निकालिए। बाकी मेरे पास हैं।', 'Take one out. I will hold the rest.');
  if (inside < 6) return t('यहाँ थोड़ी भीड़ हो गई है। एक खोलें?', 'It is getting full in here. Shall we open one?');
  return t('मुझसे बंद नहीं हुआ जा रहा! कोई भी एक निकालिए।', 'I can’t close! Take one, any one.');
}

export const Bubble = ({ side, children }: { side: 'left' | 'right'; children: ReactNode }) => <p className={`bubble ${side}`}>{children}</p>;

/** A stamp for the kind of office, with the day on it. */
export function Stamp({ kind, day }: { kind: Info['kind'] | 'empty'; day?: string }) {
  return (
    <span className="stamp" aria-hidden="true">
      <img src={`/art/stamp-${kind}.webp`} alt="" />
      {day && (
        <svg className="postmark" viewBox="0 0 112 66" fill="none" stroke="currentColor">
          <circle cx="33" cy="33" r="29" strokeWidth="2.4" /><circle cx="33" cy="33" r="23" strokeWidth="1.3" />
          <path d="M66 18q7-6 14 0t14 0t14 0M67 28q7-6 14 0t14 0t14 0M67 38q7-6 14 0t14 0t14 0M66 48q7-6 14 0t14 0t14 0" strokeWidth="2" strokeLinecap="round" />
          <text x="33" y="33" textAnchor="middle">{markOf(day)[0]}</text><text className="year" x="33" y="44" textAnchor="middle">{markOf(day)[1]}</text>
        </svg>
      )}
    </span>
  );
}

/** How full the last page is. */
export function usePage(n: number) {
  const { t } = useT(), on = PAGE - toFill(n);
  return on === PAGE ? t('यह पन्ना भर गया', 'This page is full') : t(`इस पन्ने पर 6 में से ${on}`, `This page: ${on} of 6`);
}

/** The way into the book, with the newest stamps on it. */
export function StampStrip({ stamps, go }: { stamps: Got[]; go: Go }) {
  const { t } = useT();
  const last = stamps.slice(-2), page = usePage(stamps.length);
  return (
    <button className="stampstrip" onClick={() => go({ at: 'book' })}>
      <span className="pairof">{last.length ? last.map((s) => <Stamp key={s.letter.id} kind={s.letter.info.kind} />) : <i className="slot" />}</span>
      <span className="grow"><b className="b">{stamps.length ? t(stamps.length === 1 ? 'आपका पहला डाक टिकट' : `आपके ${stamps.length} डाक टिकट`, stamps.length === 1 ? 'Your first stamp' : `Your ${stamps.length} stamps`) : t('डाक टिकटों की किताब', 'Your stamp book')}</b><br /><span className="small">{stamps.length ? page : t('हर चिट्ठी पर एक टिकट', 'One stamp for every letter')}</span></span>
      <I.Next />
    </button>
  );
}
/* eslint-enable @next/next/no-img-element */
