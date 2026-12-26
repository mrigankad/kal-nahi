import type { Lang, Main } from './langs';
export type { Lang, Main };
export type Both = { hi: string; en: string };
export type Box = [number, number, number, number];

/** One value read from the letter, how sure Sarvam is, and where it sits on the page. */
export type Field<T> = { value: T | null; confidence: number; box: Box | null };

export type Line = { text: string; box: Box | null };

/** What Document AI read. Nothing here has been worked out by us yet. */
export type Raw = {
  sender: Field<string>;
  senderEmail: Field<string>;
  recipient: Field<string>;
  letterDate: Field<string>;
  /** A date is printed on the letter, but we could not read it for sure. */
  dateUnclear?: boolean;
  reference: Field<string>;
  amount: Field<number>;
  days: Field<number>;
  countFrom: 'letter_date' | 'receipt' | 'other' | null;
  replyDates: Field<string>[];
  deadlineSentence: Field<string>;
  requestSentence: Field<string>;
  items: string[];
  /** The whole letter, from the second reading. */
  text: string;
};

export type Kind = 'health' | 'power' | 'bank' | 'other';
export type Action = 'send' | 'answer' | 'pay' | 'visit';
export type Sign = 'secret' | 'personalPay' | 'today' | 'noReference';

/** The letter in plain words. Every number in it has been checked against Raw. */
export type Info = {
  kind: Kind;
  action: Action;
  signs: Sign[];
  suspicious: boolean;
  headline: Both;
  todo: Both;
  question: Both;
  item: Both;
  recipientEn: string;
  /** The sender's name in English letters, when the letter prints both. */
  senderEn?: string;
  letterLang: Main;
};

export type AskWhy = 'no_letter_date' | 'letter_date_unclear' | 'days_unclear' | 'days_short' | 'from_receipt' | 'two_dates' | 'date_unclear' | 'none';
export type Due =
  | { state: 'known'; date: string; how: 'printed' | 'counted' | 'you'; from?: string; days?: number }
  | { state: 'ask'; why: AskWhy; options?: string[]; days?: number };

export type Answer = 'yes' | 'no' | 'unsure';
export type Reply = { subject: string; body: string; meaning: Both; checked: number; source: 'model' | 'template'; /** They added something, but no sentence passed the checks. */ leftOut?: boolean; /** The sentence with what they added. */ extra?: Both | null; /** They edited the reply. */ changed?: boolean };

/** What we saw on the paper the person wants to send with the reply. */
export type Paper = { right: boolean; title: string | null; name: 'seen' | 'missing' | 'unknown'; whole: boolean; readable: boolean; sample?: string };

export type Status = 'new' | 'ready' | 'sent' | 'done';
export type Letter = {
  id: string;
  addedAt: string;
  sample?: string;
  hasImage: boolean;
  raw: Raw;
  info: Info;
  due: Due;
  status: Status;
  answer?: Answer;
  said?: string;
  reply?: Reply;
  paper?: Paper;
  finishedAt?: string;
  /** Each time they wrote to the office. */
  wrote?: string[];
  /** The day we ask if an answer came. */
  check?: string;
};
