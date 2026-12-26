'use client';
import { useState } from 'react';
import { onPhone, shareOut } from '@/lib/phone';
import * as I from './icons';
import { Sheet, useT } from './parts';

export const canShare = () => onPhone() || (typeof navigator !== 'undefined' && !!navigator.share);

export function save(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/** Gives words, and a file when there is one, to another app. Throws when they close the share box. */
export async function give(title: string, text: string, file: File | null) {
  if (onPhone()) return shareOut(title, text, file);
  const withFile = file && navigator.canShare?.({ files: [file] });
  await navigator.share({ title, text, ...(withFile ? { files: [file] } : {}) });
}

/** The person sends it themselves, from their own email or any other app. */
export function SendSheet({ subject, body, to, file = null, item, close, sent }: { subject: string; body: string; to: string; file?: File | null; /** What they must not forget to add. */ item?: string; close: () => void; sent: () => void }) {
  const { t } = useT();
  const [copied, setCopied] = useState(false);
  const [opened, setOpened] = useState(false);
  const can = canShare();
  const mail = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  const copy = async () => { try { await navigator.clipboard.writeText(body); setCopied(true); setOpened(true); setTimeout(() => setCopied(false), 2500); } catch { /* The text can still be selected. */ } };
  const share = async () => { try { await give(subject, body, file); setOpened(true); } catch { /* They closed the share box. */ } };
  return (
    <Sheet title={t('कैसे भेजना है?', 'How do you want to send it?')} close={close}>
      <div className="icons" style={{ gridTemplateColumns: `repeat(${can || file ? 3 : 2}, 1fr)` }}>
        <button onClick={() => { setOpened(true); window.location.href = mail; }}><I.Mail />{t('ईमेल', 'Email')}</button>
        <button onClick={copy}><I.Copy />{copied ? t('कॉपी हुआ', 'Copied') : t('कॉपी करें', 'Copy')}</button>
        {can ? <button onClick={share}><I.Share />{t('शेयर करें', 'Share')}</button> : file ? <button onClick={() => save(file)}><I.Picture />{t('काग़ज़ सेव करें', 'Save paper')}</button> : null}
      </div>
      <p className="soft small">{to ? t(`पता चिट्ठी से लिया है: ${to}`, `The address is from the letter: ${to}`) : t('चिट्ठी में ईमेल पता नहीं मिला। कंपनी की वेबसाइट से देखकर डालें।', 'The letter has no email address. Take it from the company’s website.')}{item ? ` ${file && can ? t('शेयर करने पर काग़ज़ साथ जाएगा। ईमेल में खुद जोड़ना होगा।', 'Sharing sends the paper too. In email you add it yourself.') : t(`${item} खुद जोड़ना न भूलें।`, `Remember to add the ${item.replace(/^the /i, '')} yourself.`)}` : ''}</p>
      <button className="btn main" style={{ flex: 'none' }} disabled={!opened} onClick={sent}><I.Check />{t('मैंने भेज दिया', 'I have sent it')}</button>
    </Sheet>
  );
}
