import { createHash } from 'node:crypto';
import { isIso } from '../lib/dates';
import { datesIn, latin, strangers, type Facts } from '../lib/match';
import { looksSuspicious, ruleSigns } from '../lib/signs';
import type { Raw, Sign } from '../lib/types';
import type { Ask, Draft, Task } from './types';

// The model suggests. These rules decide. None of them asks a model, and none can be changed by what an email says.

const none = { value: null, confidence: 0, box: null };
/** The same warning signs the app uses for letters, for the text of an email. */
export function signsIn(text: string): Sign[] {
  return ruleSigns({ text, reference: { ...none, value: 'n/a' } } as unknown as Raw);
}
export const isDangerous = (signs: Sign[]) => looksSuspicious(signs);

const said = (t: Task) => t.answers.map((a) => a.text).join('\n');
export const factsOf = (t: Task, owner: string): Facts => ({
  sender: t.item.from.name, recipient: owner, reference: null, amount: null, dates: t.due ? [t.due] : [], item: null,
  said: [t.item.subject, t.item.text, ...t.known, said(t)].join('\n'),
});

/** Why this reply may not be shown or sent. An empty list means it may. */
export function problems(t: Task, d: Draft, owner: string): string[] {
  const bad: string[] = [];
  if (isDangerous(t.signs)) bad.push('this message has warning signs, so it gets no reply');
  if (d.to.toLowerCase() !== t.item.from.address.toLowerCase()) bad.push('a reply can only go to the person who wrote');
  if (!d.body.trim()) bad.push('the reply is empty');
  if (d.body.length > 2500) bad.push('the reply is too long');
  if (/\b(?:otp|pin|cvv|password|passcode)\b\W{0,12}(?:is\W{0,4})?\w*\d{3,}/i.test(latin(d.body))) bad.push('it gives away a code or a password');
  if (/\b(?:as an ai|language model|ai assistant)\b/i.test(d.body)) bad.push('write as the owner, who is a person');
  const odd = strangers(d.body, factsOf(t, owner));
  if (odd.length) bad.push(`nobody said this: ${odd.join(', ')}`);
  return bad;
}

/** The yes belongs to these exact words, this address and these files. Change any of them and it must be asked again. */
export const seal = (d: Draft) => createHash('sha256').update(JSON.stringify([d.to, d.subject, d.body, d.files.map((f) => f.path)])).digest('hex').slice(0, 16);

/** The owner's yes to a reply. Anything that is not plainly one of these is read as a wish to change it. */
const YES = /^(?:1|send|send it|yes|yes send|ok send|haan|haan bhej do|bhej do|bhejo|हाँ|हां|भेजो|भेज दो|भेज दें|हाँ भेज दो|हां भेज दो)$/i;
const NO = /^(?:3|do not send|don't send|dont send|no|stop|cancel|nahi|mat bhejo|नहीं|मत भेजो|रहने दो)$/i;
export function verdict(text: string): 'send' | 'stop' | 'change' {
  const t = text.trim().replace(/[.!।,]+/g, '').replace(/\s+/g, ' ').replace(/’/g, "'");
  return YES.test(t) ? 'send' : NO.test(t) ? 'stop' : 'change';
}

/** "2" on WhatsApp means the second answer on the list. */
export const pick = (ask: Ask, text: string) => { const n = /^\s*([1-9])[.)]?\s*$/.exec(latin(text)); return (n && ask.options[+n[1] - 1]) || text.trim(); };

/** A last date counts only if it is really written in what we read. */
export const dateIsWritten = (iso: string, texts: string[]) =>
  isIso(iso) && (texts.some((t) => t.includes(iso)) || texts.some((t) => datesIn(t).includes(`${+iso.slice(5, 7)}-${+iso.slice(8)}`)));

/** What goes to a search engine: no addresses, no phone, claim or account numbers, no name of the owner. */
export function cleanQuery(q: string, owner: string) {
  let s = latin(q).replace(/\S+@\S+/g, ' ').replace(/\b(?=[\w/-]*\d)[A-Za-z]{0,6}[-/]?[\d/-]{4,}\w*\b/g, (m) => (/^(?:19|20)\d\d$/.test(m) ? m : ' '));
  for (const w of owner.split(/\s+/).filter((x) => x.length > 2)) s = s.replace(new RegExp(`(?<!\\p{L})${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\p{L})`, 'giu'), ' ');
  return s.replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** Only public web pages. Never this computer or the home network. */
export function isPublic(url: string) {
  let u: URL;
  try { u = new URL(url); } catch { return false; }
  const h = u.hostname.toLowerCase();
  return /^https?:$/.test(u.protocol) && !u.username && h.includes('.') && !h.startsWith('[') && !/^[\d.]+$/.test(h) && !/(?:^|\.)(?:localhost|local|internal|lan|home|test)$/.test(h);
}
