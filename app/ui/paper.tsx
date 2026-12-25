'use client';
import { useEffect, useRef, useState } from 'react';
import { checkPaper, preparePhoto, Trouble } from '@/lib/client';
import { loadPaper, saveImage } from '@/lib/store';
import type { Paper } from '@/lib/types';
import type { LetterProps } from './app';
import * as I from './icons';
import { Sheet, Top, troubleText, useT } from './parts';
import { Camera, Reading, useUrl } from './photo';

// The sample paper was read once and saved, so trying it costs nothing.
const SAMPLE: Record<string, Paper> = { '01': { right: true, title: 'Sunrise Care Hospital', name: 'seen', whole: true, readable: true, sample: 'paper-01' } };

/** Checks the paper before it is sent: the right one, the right name, nothing cut off. It advises and never blocks. */
export function PaperScreen({ letter: l, go, back, update }: LetterProps) {
  const { t } = useT();
  const alive = useRef(true);
  const [url, setUrl] = useUrl();
  const [step, setStep] = useState<'camera' | 'read' | 'seen'>(l.paper ? 'seen' : 'camera');
  const [found, setFound] = useState<{ paper: Paper; file: Blob | null } | null>(l.paper ? { paper: l.paper, file: null } : null);
  const [trouble, setTrouble] = useState<string | null>(null);
  useEffect(() => {
    alive.current = true;
    if (l.paper) loadPaper(l).then((b) => b && alive.current && setUrl(b));
    return () => { alive.current = false; };
    // Only the paper that was already there when the screen opened is loaded here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = async (file: Blob) => {
    setTrouble(null);
    try {
      if (file.size > 30_000_000) throw new Trouble('bad');
      const ready = await preparePhoto(file);
      setUrl(ready);
      setStep('read');
      const paper = await checkPaper(ready, l);
      if (!alive.current) return;
      setFound({ paper, file: ready });
      setStep('seen');
    } catch (e) {
      if (!alive.current) return;
      setStep('camera');
      setTrouble(e instanceof Trouble ? e.message : 'down');
    }
  };
  const trySample = async () => {
    const paper = SAMPLE[l.sample!];
    setUrl(await fetch(`/samples/${paper.sample}.webp`).then((r) => r.blob()));
    setFound({ paper, file: null });
    setStep('seen');
  };
  const keep = async () => {
    if (!found) return;
    if (found.file) await saveImage(`${l.id}:paper`, found.file);
    update({ paper: found.paper });
    go({ at: 'reply', id: l.id }, true);
  };

  const item = t(l.info.item);
  if (step === 'camera') return (
    <Camera title={item.length < 24 ? item.charAt(0).toUpperCase() + item.slice(1) : t('काग़ज़ की फ़ोटो', 'Photo of the paper')} back={back} take={start}>
      {l.sample && SAMPLE[l.sample] && <button className="btn mid" style={{ background: '#fff' }} onClick={trySample}><I.File />{t('नमूना काग़ज़ से देखें', 'Try it with a sample paper')}</button>}
      {trouble && <Sheet title={t('काग़ज़ नहीं पढ़ा गया', 'The paper was not read')} close={() => setTrouble(null)}><p>{t(troubleText(trouble))}</p><button className="btn main" style={{ flex: 'none' }} onClick={() => setTrouble(null)}><I.Camera />{t('फिर कोशिश करें', 'Try again')}</button></Sheet>}
    </Camera>
  );
  if (step === 'read' || !found) return (
    <Reading title={t('काग़ज़ देख रहे हैं', 'Checking the paper')} back={back} url={url}>
      <div className="row"><span className="vio"><span className="spin" /></span><span className="grow">{t('नाम, पूरा पन्ना और सही काग़ज़ देख रहे हैं', 'Checking the name, the page and the paper itself')}</span></div>
    </Reading>
  );

  const p = found.paper;
  const rows: { ok: boolean; name: string; value: string }[] = p.readable
    ? [
        { ok: p.right, name: t('माँगा गया काग़ज़', 'The paper they want'), value: p.right ? t('यही है', 'This is it') : t('कुछ और लग रहा है', 'Looks different') },
        ...(p.name === 'unknown' ? [] : [{ ok: p.name === 'seen', name: t('आपका नाम', 'Your name'), value: p.name === 'seen' ? l.info.recipientEn || l.raw.recipient.value || '' : t('नहीं मिला', 'Not found') }]),
        { ok: p.whole, name: t('पूरा पन्ना', 'The whole page'), value: p.whole ? t('दिख रहा है', 'In the photo') : t('किनारा कटा है', 'An edge is cut') },
      ]
    : [{ ok: false, name: t('लिखावट', 'The writing'), value: t('पढ़ी नहीं गई', 'Could not be read') }];
  const bad = rows.filter((r) => !r.ok).length;
  return (
    <>
      <main className="screen">
        <Top title={t('काग़ज़ की जाँच', 'Checking the paper')} back={back} />
        <div className="shot seen">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img className="page" src={url} alt={item} /> : <span className="vio" style={{ scale: '2.4' }}><I.Page /></span>}
        </div>
        <div><h2 className="title">{bad ? t('भेजने से पहले देख लें', 'Look again before you send it') : t('यह पन्ना भेज सकते हैं', 'You can send this page')}</h2><p className="soft">{bad ? t('हम ग़लत भी हो सकते हैं। फ़ैसला आपका है।', 'We can be wrong. You decide.') : t('सब कुछ साफ़ दिख रहा है।', 'Everything can be seen clearly.')}</p></div>
        <section className="card list">{rows.map((r) => <div key={r.name} className="row"><span className="tick" style={r.ok ? undefined : { background: 'var(--yellow)', color: 'var(--amber)' }}>{r.ok ? <I.Check n={14} /> : <b>!</b>}</span><span className="grow">{r.name}</span><b className="b" style={{ fontSize: 14, textAlign: 'right', color: r.ok ? 'var(--soft)' : '#7a4d00' }}>{r.value}</b></div>)}</section>
      </main>
      <div className="acts"><button className="btn" onClick={() => { setFound(null); setStep('camera'); }}><I.Camera />{t('फिर फ़ोटो लें', 'New photo')}</button><button className="btn main" onClick={keep}><I.Clip />{bad ? t('फिर भी रखें', 'Keep it anyway') : t('जवाब के साथ रखें', 'Keep with the reply')}</button></div>
    </>
  );
}
