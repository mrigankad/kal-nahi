import { isIso } from './dates';
import { datesIn, latin, numbersIn } from './match';
import type { Box, Field, Line, Raw } from './types';

const text = (description: string) => ({ type: 'string', description });

/** What we ask Document AI to find. The wording does most of the work. */
export const SCHEMA = {
  type: 'object',
  properties: {
    sender_name: text('Name of the company or office that sent the letter, as printed at the top'),
    sender_email: text('Email address of the sender, only if one is printed'),
    recipient_name: text('Name of the person the letter is written to, without Dear or प्रिय. Null if it only says Customer or User'),
    letter_date: text('Date printed on the letter itself, as YYYY-MM-DD. Null if the letter has no date of its own. Never a treatment, payment, bill or policy date'),
    reference: text('Claim, consumer, account, deposit or complaint number, without its label'),
    amount: { type: 'number', description: 'The amount in INR this letter is about. If several are shown, the one still due or still in question. Null if there is none' },
    days_to_reply: { type: 'integer', description: 'Number of days given to reply or act, exactly as printed. Null if no number of days is printed, or if any digit cannot be read' },
    count_from: { type: 'string', enum: ['letter_date', 'receipt', 'other'], description: 'What those days are counted from: letter_date for "of the date of this letter", receipt for "of receiving this letter"' },
    reply_dates: { type: 'array', description: 'Every date printed as a last date to reply, pay, send or visit, in the subject line and in the text', items: text('One last date, as YYYY-MM-DD') },
    deadline_sentence: text('The full sentence that gives the time limit, copied exactly'),
    request_sentence: text('The full sentence that says what is missing or wanted, copied exactly'),
    items_wanted: { type: 'array', description: 'Each paper or thing the letter asks the person to send, bring or pay', items: text('One paper or thing, only its name') },
  },
};

type Note = { confidence?: number; sources?: { bbox_norm?: number[]; region_norm?: number[] }[] };

function field<T>(value: unknown, note: unknown): Field<T> {
  const n = (note && typeof note === 'object' && !Array.isArray(note) ? note : {}) as Note;
  const s = n.sources?.[0];
  const b = s?.bbox_norm ?? s?.region_norm;
  const empty = value === undefined || value === null || value === '';
  return { value: empty ? null : (value as T), confidence: n.confidence ?? 0, box: b?.length === 4 ? (b as Box) : null };
}

const squash = (s: string) => latin(s).replace(/[^\p{L}\p{M}\d]/gu, '').toLowerCase();

/** Does the second reading of the page show the same value? */
const shows = {
  days: (t: string, n: number) => [...latin(t).matchAll(/(\d+)\s*(?:\([^)]*\)\s*)?(?:working |calendar )?(?:days?|दिन|दिवस|দিন|દિવસ|ದಿನ|ദിവസ|ਦਿਨ|ଦିନ|நாட்|நாள்|రోజు)/gi)].some((m) => +m[1] === n),
  date: (t: string, iso: string) => isIso(iso) && (datesIn(t).includes(`${+iso.slice(5, 7)}-${+iso.slice(8)}`) || latin(t).match(/\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}/g)?.some((d) => { const [a, b] = d.split(/[/.-]/); return +a === +iso.slice(8) && +b === +iso.slice(5, 7); }) === true),
  amount: (t: string, n: number) => numbersIn(t).includes(String(n)),
  words: (t: string, w: string) => squash(t).includes(squash(w)),
};

/**
 * Turns Sarvam's answer into our own shape. The page is read twice, by Extract and by Parse.
 * A value the second reading does not show gets confidence 0, whatever Extract said about itself.
 */
export function toRaw(result: Record<string, unknown>, notes: Record<string, unknown>, lines: Line[]): Raw {
  const text = lines.map((l) => l.text).join('\n');
  const f = <T,>(k: string) => field<T>(result[k], notes[k]);
  const agree = <T,>(x: Field<T>, same: (t: string, v: T) => boolean): Field<T> => {
    if (x.value === null) return x;
    const at = lines.find((l) => same(l.text, x.value as T));
    return at ? { ...x, box: x.box ?? at.box } : { ...x, confidence: 0 };
  };
  const dates = Array.isArray(result.reply_dates) ? result.reply_dates : [];
  const dateNotes = Array.isArray(notes.reply_dates) ? notes.reply_dates : [];
  const items = (Array.isArray(result.items_wanted) ? result.items_wanted : []).filter((x): x is string => typeof x === 'string');
  const from = result.count_from;
  return {
    sender: f('sender_name'), senderEmail: f('sender_email'), recipient: f('recipient_name'), letterDate: agree(f<string>('letter_date'), shows.date),
    reference: agree(f<string>('reference'), shows.words), amount: agree(f<number>('amount'), shows.amount), days: agree(f<number>('days_to_reply'), shows.days),
    countFrom: from === 'letter_date' || from === 'receipt' || from === 'other' ? from : null,
    replyDates: dates.map((d, i) => agree(field<string>(d, dateNotes[i]), shows.date)),
    deadlineSentence: f('deadline_sentence'), requestSentence: f('request_sentence'),
    items: items.map((s) => s.trim().replace(/[.।]$/, '')), text,
  };
}
