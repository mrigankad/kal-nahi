import type { Letter } from './types';

type From = Pick<Letter, 'raw' | 'info'>;
export const signer = ({ raw, info }: From) => (info.letterLang === 'hi' ? raw.recipient.value : info.recipientEn || raw.recipient.value) ?? '';
/** An English reply does not greet an office in another script. */
export const toWhom = ({ raw, info }: From) => info.senderEn ?? (raw.sender.value && !/[\u0900-\u0d7f]/.test(raw.sender.value) ? raw.sender.value : 'Sir or Madam');
/** The greeting and the name at the end, in the language of the letter. */
export const letterFrom = (i: From, middle: string) => {
  const hi = i.info.letterLang === 'hi';
  return `${hi ? (i.raw.sender.value ? `सेवा में,\n${i.raw.sender.value}` : 'नमस्कार,') : `Dear ${toWhom(i)},`}\n\n${middle}\n\n${hi ? 'धन्यवाद' : 'Yours sincerely'},\n${signer(i)}`.trim();
};
