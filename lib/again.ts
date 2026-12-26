import { addDays, fullDate, today } from './dates';
import { letterFrom } from './frame';
import type { Letter } from './types';

/** The day on this phone's own clock. */
const dayOf = (time: string) => today(new Date(time));
/** The days they wrote to the office, first one first. */
export const wroteOn = (l: Letter) => (l.wrote ?? (l.finishedAt ? [l.finishedAt] : [])).map(dayOf);

/** When to ask if an answer came: the day after the last date, or a week after writing when that date is over. */
export const checkAfter = (l: Pick<Letter, 'due'>, day: string) => (l.due.state === 'known' && l.due.date >= day ? addDays(l.due.date, 1) : addDays(day, 7));
export const checkOn = (l: Letter) => l.check ?? checkAfter(l, wroteOn(l).at(-1) ?? today());
export const askNow = (l: Letter, now = today()) => l.status === 'sent' && checkOn(l) <= now;

/** The second letter. Every date and number in it comes from the letter or from the day they sent the reply, so no model writes it. */
export function secondLetter(l: Letter) {
  const { raw, info, reply } = l;
  const lang = info.letterLang, days = [...new Set(wroteOn(l))].map((d) => fullDate(d, lang)), ref = raw.reference.value;
  const day = raw.letterDate.value && fullDate(raw.letterDate.value, lang);
  const list = days.length < 2 ? days[0] : `${days.slice(0, -1).join(', ')} ${lang === 'hi' ? 'और' : 'and'} ${days.at(-1)}`;
  const middle = lang === 'hi'
    ? [`मैंने आपकी${day ? ` ${day} की` : ''} चिट्ठी${ref ? ` (संख्या ${ref})` : ''} का जवाब ${list} को भेजा था। अभी तक कोई जवाब नहीं मिला है।`,
      'कृपया बताएँ कि मेरा जवाब मिला या नहीं, मेरे मामले में क्या हो रहा है, और आपका जवाब कब तक आएगा।', ...(reply ? ['मेरे जवाब की कॉपी नीचे है।'] : [])]
    : [`I replied to your letter${day ? ` dated ${day}` : ''}${ref ? `, reference ${ref},` : ''} on ${list}. I have not had an answer yet.`,
      'Please tell me if you have my reply, what is happening with my case, and by when I will hear from you.', ...(reply ? ['A copy of my reply is below.'] : [])];
  const subject = lang === 'hi' ? `जवाब का इंतज़ार है${ref ? `: ${ref}` : ''}` : `Waiting for your answer${ref ? `: ${ref}` : ''}`;
  const top = letterFrom(l, middle.join('\n\n'));
  return { subject, top, body: reply ? `${top}\n\n\n${reply.body}` : top };
}
