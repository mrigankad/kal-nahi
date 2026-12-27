'use client';
import { dayMonth } from '@/lib/dates';
import { PAGE, pagesOf, stampsOf } from '@/lib/stamps';
import type { Letter } from '@/lib/types';
import type { Go } from './app';
import * as I from './icons';
import { nameOf, Top, useT } from './parts';
import { Stamp, usePage } from './taalu';

/** Every letter that was dealt with, as a stamp with its day. The newest page comes first. */
export function Book({ letters, inside, emptied, open, back, go }: { letters: Letter[]; inside: number; emptied: string | null; open: (l: Letter) => void; back: () => void; go: Go }) {
  const { t, lang } = useT();
  const stamps = stampsOf(letters), pages = pagesOf(stamps), last = usePage(stamps.length);
  return (
    <main className="screen book">
      <Top title={t('डाक टिकटों की किताब', 'Your stamp book')} back={back} />
      <p className="soft">{t('जितनी चिट्ठियाँ निपटाईं, उतने टिकट।', 'One stamp for every letter you dealt with.')}</p>
      <div className="pages">
        {pages.map((page, i) => (
          <section key={i} className="page6">
            <div className="grid6">
              {page.map((s) => (
                <button key={s.letter.id} onClick={() => open(s.letter)}>
                  <Stamp kind={s.letter.info.kind} day={s.day} />
                  <span><b className="b">{t(nameOf(s.letter))}</b><br />{dayMonth(s.day, lang)}</span>
                </button>
              ))}
              {Array.from({ length: PAGE - page.length }, (_, k) => <i key={k} className="slot" />)}
            </div>
            <p className="small">{i === pages.length - 1 ? last : t('यह पन्ना भर गया', 'This page is full')}</p>
          </section>
        )).reverse()}
        <section className={`rare ${emptied ? '' : 'yet'}`}>
          <Stamp kind="empty" day={emptied ?? undefined} />
          <div>
            <h2 className="h2">{t('टालू का अपना टिकट', 'Taalu’s own stamp')}</h2>
            <p>{emptied ? t(`${dayMonth(emptied, lang)} को दराज़ ख़ाली हुई।`, `The drawer became empty on ${dayMonth(emptied, lang)}.`) : t('यह उसी दिन मिलता है जब दराज़ ख़ाली हो जाए।', 'It comes on the day the drawer is empty.')}</p>
            {!emptied && inside > 0 && <p className="b">{t(`${inside} बाकी`, `${inside} waiting`)}</p>}
          </div>
        </section>
      </div>
      {!stamps.length && <button className="btn main" style={{ flex: 'none' }} onClick={() => go({ at: 'photo' })}><I.Camera />{t('चिट्ठी की फ़ोटो लें', 'Photograph the letter')}</button>}
    </main>
  );
}
