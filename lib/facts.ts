import type { Facts } from './match';
import type { Letter } from './types';

/** The only things a reply to this letter may mention. */
export function factsFor(l: Pick<Letter, 'raw' | 'info' | 'due' | 'said'>): Facts {
  const { raw, info, due, said } = l;
  const dates = [raw.letterDate.value, due.state === 'known' ? due.date : null].filter((d): d is string => !!d);
  return { sender: (info.letterLang === 'en' && info.senderEn) || raw.sender.value, recipient: info.recipientEn || raw.recipient.value, reference: raw.reference.value, amount: raw.amount.value, dates, item: info.letterLang === 'hi' ? info.item.hi : info.item.en, said: said ?? null };
}
