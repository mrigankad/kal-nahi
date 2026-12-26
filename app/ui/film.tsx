'use client';
import { useRef, useState } from 'react';
import type { Lang } from '@/lib/langs';
import * as I from './icons';
import { Sheet, useT } from './parts';

/** The languages the film speaks. Tamil and Telugu were dubbed by Sarvam's Content Studio, see scripts/dub-film.mjs. */
const FILMS: Lang[] = ['en', 'hi', 'ta', 'te'];

/** The films stay on the website, so the Android app does not have to carry them. */
const SITE = process.env.NEXT_PUBLIC_API ?? '';

/** How the app works in 50 seconds, in the person's own language when we have it. */
export function WatchFilm() {
  const { t, lang } = useT();
  const [open, setOpen] = useState(false);
  const [on, setOn] = useState(false);
  const [part, setPart] = useState(0);
  const film = useRef<HTMLVideoElement>(null);
  const name = FILMS.includes(lang) ? lang : 'en';
  const flip = () => { const v = film.current; if (v) { if (v.paused) v.play().catch(() => setOn(false)); else v.pause(); } };
  return (
    <>
      <button className="pill" onClick={() => { setPart(0); setOpen(true); }}><I.Play />{t('फ़िल्म देखें', 'Watch the film')}</button>
      {open && (
        <Sheet title={t('कैसे चलता है', 'How it works')} close={() => { setOn(false); setOpen(false); }}>
          <button className={`show ${on ? 'on' : ''}`} onClick={flip} aria-label={on ? t('रोकें', 'Pause') : t('चलाएँ', 'Play')}>
            <video ref={film} src={`${SITE}/film/${name}.mp4`} poster={`${SITE}/film/${name}.webp`} preload="none" playsInline disablePictureInPicture
              onPlay={() => setOn(true)} onPause={() => setOn(false)} onTimeUpdate={(e) => setPart(e.currentTarget.currentTime / (e.currentTarget.duration || 1))} />
            <span className="round">{on ? <I.Pause /> : <I.Play n={26} />}</span>
            <i style={{ scale: `${part} 1` }} />
          </button>
          <p className="small soft">{t('50 सेकंड, आवाज़ के साथ', '50 seconds, with sound')}</p>
        </Sheet>
      )}
    </>
  );
}
