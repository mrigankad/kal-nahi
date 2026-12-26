import 'server-only';
import { fullDate } from './dates';
import { factsFor } from './facts';
import { factCount, rupees, strangers } from './match';
import { decide, translate, write } from './sarvam';
import { inScript, isMain, LANGS, type Lang, type Main } from './langs';
import type { Answer, Both, Letter, Reply } from './types';

type Input = Pick<Letter, 'raw' | 'info' | 'due' | 'said'> & { answer: Answer; spoken?: Lang };
type Extra = { en: string; hi: string };
const SHAPE = {
  type: 'object', additionalProperties: false, required: ['en', 'hi'],
  properties: {
    en: { type: 'string', description: 'One short sentence in English' },
    hi: { type: 'string', description: 'The same sentence in simple Hindi' },
  },
};

const SYSTEM = `A person is answering an official letter. They were asked a question and said something, in English or an Indian language. The reply is already written, except for one sentence with what they said.
Write that one sentence, once in natural English and once in simple Hindi, as the person speaking: "I", "my", "मैं", "मेरे". Both must say the same thing.
Leave out "yes", "no", "I have it" and "I do not have it": the reply already says that. Name the paper instead of writing "it".
Keep who did what, and when, exactly as they said it. If they did not say who, do not say who. Never add a reason, number, date, day, name, request or promise.
Never show whether the person is a man or a woman: in Hindi write "मुझे मिली", "मुझे सोमवार को मिलेगी", "आना हो सकता है" or "मेरे पास है", never "मैं हुआ था", "सकता हूँ", "सकती हूँ", "रहा हूँ" or "रही हूँ".
Say "the hospital" or "the bank", never "they" or "we".`;

const hindi = (i: Input) => i.info.letterLang === 'hi';
const signer = ({ raw, info }: Input) => (info.letterLang === 'hi' ? raw.recipient.value : info.recipientEn || raw.recipient.value) ?? '';
/** An English reply does not greet an office in another script. */
const toWhom = ({ raw, info }: Input) => info.senderEn ?? (raw.sender.value && !/[\u0900-\u0d7f]/.test(raw.sender.value) ? raw.sender.value : 'Sir or Madam');
const letterFrom = (i: Input, middle: string) =>
  `${hindi(i) ? (i.raw.sender.value ? `सेवा में,\n${i.raw.sender.value}` : 'नमस्कार,') : `Dear ${toWhom(i)},`}\n\n${middle}\n\n${hindi(i) ? 'धन्यवाद' : 'Yours sincerely'},\n${signer(i)}`.trim();
const subjectFor = (i: Input) => (i.raw.reference.value ? `${hindi(i) ? 'जवाब' : 'Reply'}: ${i.raw.reference.value}` : hindi(i) ? 'आपकी चिट्ठी का जवाब' : 'Reply to your letter');

/** Which letter this is about. Written by code, so every number and date in it is the letter's own. */
function firstLine({ raw, info }: Input, lang: Main = info.letterLang): string {
  const day = raw.letterDate.value ? fullDate(raw.letterDate.value, lang) : '';
  const amount = raw.amount.value === null ? '' : rupees(raw.amount.value);
  const ref = raw.reference.value ?? '';
  return lang === 'hi'
    ? [`यह आपकी${day ? ` ${day} की` : ''} चिट्ठी के बारे में है`, ref && `संख्या ${ref}`, amount && `रकम ${amount}`].filter(Boolean).join(', ') + '।'
    : [`This is about your letter${day ? ` dated ${day}` : ''}`, ref && `reference ${ref}`, amount && `for ${amount}`].filter(Boolean).join(', ') + '.';
}

/** The same fixed sentence in both languages, so the person reads exactly what is sent. */
function fixedLine({ info, answer, said }: Input, lang: Main): string {
  const item = info.item[lang];
  if (info.action === 'answer' && said) return lang === 'hi' ? `मेरा जवाब यह है: "${said}"।` : `My answer is: "${said}".`;
  return lang === 'hi'
    ? { yes: `आपने जो माँगा था, वह इस जवाब के साथ है: ${item}। कृपया इसे देखकर मेरे मामले को आगे बढ़ाएँ।`, no: `आपने जो माँगा था, वह अभी मेरे पास नहीं है: ${item}। कृपया बताएँ कि इसकी जगह क्या भेजा जा सकता है।`, unsure: `आपने यह माँगा है: ${item}। कृपया साफ़ बताएँ कि आपको ठीक-ठीक क्या चाहिए और वह कहाँ से मिलेगा।` }[answer]
    : { yes: `I have attached what you asked for: ${item}. Please check it and continue with my case.`, no: `I do not have what you asked for yet: ${item}. Please tell me what I can send instead.`, unsure: `You have asked for this: ${item}. Please tell me exactly what you need and who can give it to me.` }[answer];
}

/** Hindi verbs can show whether the speaker is a man or a woman. We never guess that. */
const GENDER = /[ाीआई] हू[ँं]|ू[ँं]ग[ाी]|मैं [^।]*[ाीआई] (?:था|थी)/;
/** "मैं ... बात की" should be "मैंने ... बात की". */
const BROKEN = /मैं (?!ने)[^।]* (?:की|दी|ली|किया|दिया|लिया|कहा)(?: है)?।?$/;

/** Marathi shares its letters with Hindi and is read as Hindi here, unless the screen told us better. */
const spokenIn = ({ said, spoken }: Input): Lang => spoken ?? (Object.keys(LANGS) as Lang[]).find((l) => l !== 'en' && inScript(said!, l)) ?? 'en';

/** One sentence with what the person added in their own words, in both languages. Null when they added nothing, "lost" when no try passed the checks. */
async function extraFrom(input: Input): Promise<Both | null | 'lost'> {
  const { raw, said } = input;
  const facts = factsFor(input);
  // Prism first: a plain "yes, I have it" adds nothing, and then there is nothing to write.
  const first = await decide({ question: input.info.question.en, the_person_said: said }, {
    more: { type: 'noul', instructions: 'Did the person give any detail beyond yes, no, not sure, having it or not having it? A day, a reason, a plan or who gave it are details.' },
  }).catch(() => null);
  if ((first?.more.noul ?? 0) < 0.5) return null;
  // Nine languages are neither of the two we write in. Mayura puts them into English first, and the writer sees both.
  const from = spokenIn(input);
  const inEnglish = isMain(from) ? '' : await translate(said!, from, 'en').catch(() => '');
  let complaint = '';
  for (let i = 0; i < 3; i++) {
    const r = await write<Extra>(SYSTEM, JSON.stringify({ question: input.info.question.en, paper: input.info.item, the_person_said: said, ...(inEnglish && { in_english: inEnglish }) }) + complaint, SHAPE, true).catch(() => null);
    if (!r) continue;
    // The reply already says yes or no.
    const en = r.en.trim().replace(/^(?:yes|no)[,.]\s*(\w)/i, (_, c: string) => c.toUpperCase()).replace(/\b(the \w+ (?:said|told me)(?: that)?) they\b/i, '$1 it').replace(/^./, (c) => c.toUpperCase()), hi = r.hi.trim().replace(/^(?:जी )?(?:हाँ|हां|नहीं|ना)[,।]\s*/, '');
    if (!en || !hi) return 'lost';
    // Now and then only a word or two comes back. That is asked again as it was.
    if (en.split(' ').length < 3) { complaint = ''; continue; }
    const bad = [...strangers(en, facts), ...strangers(hi, facts)];
    if (GENDER.test(hi)) bad.push('the Hindi shows whether the person is a man or a woman');
    if (BROKEN.test(hi)) bad.push('write "मैंने" here, not "मैं"');
    if (/[\u0900-\u097f]/.test(en) || !/[\u0900-\u097f]/.test(hi)) bad.push('wrong language');
    if (/\b(we|us|our|they|them)\b/i.test(en)) bad.push('write "I" for the person and "you" for the company, never "we" or "they"');
    if (!bad.length) {
      const about = { their_letter: raw.text, the_person_said: said, english: en, hindi: hi };
      const c = await decide(about, {
        // Right facts can still be joined wrongly: "the paper you asked for on 4 November", when that is the day the hospital gave it.
        added: { type: 'noul', instructions: 'Does english or hindi say anything that the_person_said does not say, such as a different person doing it, a different day, or a reason?' },
        kept: { type: 'noul', instructions: 'Does english include the main detail that the_person_said gives?' },
        same: { type: 'noul', instructions: 'Do english and hindi say the same thing?' },
      }).catch(() => null);
      // No answer from the check means the sentence is not checked, and an unchecked sentence is not sent.
      if (!c) return 'lost';
      if ((c.added.noul ?? 1) > 0.4) bad.push('it says something the person did not say');
      if ((c.kept.noul ?? 0) < 0.5) bad.push('it leaves out the main thing the person said');
      if ((c.same.noul ?? 0) < 0.6) bad.push('English and Hindi differ');
    }
    if (!bad.length) return { en: end(en, 'en'), hi: end(hi, 'hi') };
    console.warn('[kal-nahi] sentence sent back:', bad.join(', '), process.env.NODE_ENV === 'development' ? `${en} / ${hi}` : '');
    complaint = `\nYour last try was: ${en} / ${hi}\nFix these mistakes: ${bad.join(', ')}.`;
  }
  return 'lost';
}
/** When their answer is the whole reply, it is their own words and a translation. Rewriting turned "you can come" into "I can come". */
async function ownWords(input: Input): Promise<Both | null> {
  const said = input.said!;
  const from = spokenIn(input);
  const into = async (to: Main) => {
    if (to === from) return said;
    const other = await translate(said, from, to).catch(() => '');
    if (!other || strangers(other, factsFor(input)).length) return null;
    const c = await decide({ first: said, second: other }, { same: { type: 'noul', instructions: 'Do first and second say the same thing, in two languages?' } }).catch(() => null);
    return (c?.same.noul ?? 0) >= 0.6 ? other : null;
  };
  const [en, hi] = await Promise.all([into('en'), into('hi')]);
  return en && hi ? { en: end(en, 'en'), hi: end(hi, 'hi') } : null;
}
const end = (x: string, lang: Main) => x.replace(/[.।\s]+$/, '') + (/[?!]$/.test(x) ? '' : lang === 'hi' ? '।' : '.');

/**
 * Writes the reply. The first line and the request are fixed sentences in both languages, so the person reads exactly what is sent.
 * Only what they added in their own words is written by the model, and it is left out if any check fails.
 */
export async function makeReply(input: Input): Promise<Reply> {
  const from = input.info.letterLang;
  const telling = input.info.action === 'answer' && !!input.said;
  const found = !input.said ? null : telling ? await ownWords(input) : await extraFrom(input);
  const extra = found === 'lost' ? null : found;
  const say = (lang: Main) => [telling && extra ? '' : fixedLine(input, lang), extra?.[lang]].filter(Boolean).join(' ');
  const both = (lang: Main) => `${firstLine(input, lang)} ${say(lang)}`;
  // To the office, "the paper they asked for" is "the paper named in your letter".
  const body = letterFrom(input, `${firstLine(input)}\n\n${say(from).replace(': the paper they asked for.', ': the paper named in your letter.').replace(': माँगा गया काग़ज़।', ': आपकी चिट्ठी में लिखा काग़ज़।')}`);
  return { subject: subjectFor(input), body, meaning: { hi: both('hi'), en: both('en') }, checked: factCount(body, factsFor(input)), source: extra ? 'model' : 'template', leftOut: found === 'lost', extra };
}
