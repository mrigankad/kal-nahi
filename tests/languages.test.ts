import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { dayMonth, weekday } from '../lib/dates';
import { aloud, guess, inScript, isMain, keepsLimit, LANGS, type Lang } from '../lib/langs';
import { datesIn, numbersIn, strangers, type Facts } from '../lib/match';
import { finder } from '../lib/words';
import { collect } from '../scripts/words.mjs';

const all = collect() as { en: string }[];
const others = (Object.keys(LANGS) as Lang[]).filter((l) => !isMain(l));
const read = (l: Lang) => JSON.parse(readFileSync(`words/${l}.json`, 'utf8')) as Record<string, string>;
const codes = (s: string) => (s.match(/\{\d\}|\d[\d,]*|Sarvam|PDF|KYC|PIN|OTP|UPI/g) ?? []).sort().join();

describe.each(others)('the words in %s', (l) => {
  const words = read(l);
  it('has every sentence the app can show, and no old ones', () => {
    expect(all.filter((x) => !words[x.en]).map((x) => x.en)).toEqual([]);
    expect(Object.keys(words).filter((k) => !all.some((x) => x.en === k))).toEqual([]);
  });
  it('keeps every number, code and place for a value', () => {
    expect(Object.entries(words).filter(([en, to]) => codes(en) !== codes(to))).toEqual([]);
  });
  it('is written in its own letters', () => {
    expect(Object.entries(words).filter(([en, to]) => en !== 'Kal Nahi' && !inScript(to, l))).toEqual([]);
  });
  it('puts a date into a sentence', () => {
    const line = finder(words)(`The last date is ${dayMonth('2027-01-06', l)}. You have 12 days.`)!;
    expect(line).toContain(dayMonth('2027-01-06', l));
    expect(numbersIn(line).sort()).toEqual(['12', '6']);
    expect(datesIn(line)).toContain('1-6');
  });
});

describe('finding a sentence', () => {
  const find = finder({ '{0} wrote to you': '{0}: கடிதம்', 'Your bank': 'உங்கள் வங்கி', 'Step {0} of {1}': '{1} இல் {0}' });
  it('looks up the parts too', () => expect(find('Your bank wrote to you')).toBe('உங்கள் வங்கி: கடிதம்'));
  it('puts parts back in the right order', () => expect(find('Step 2 of 5')).toBe('5 இல் 2'));
  it('says when it does not know', () => expect(find('Something else')).toBeNull());
});

describe('languages', () => {
  it('starts in the language of the phone, or in Hindi', () => {
    expect(guess(['ta-IN', 'en-US'])).toBe('ta');
    expect(guess(['fr-FR', 'en-GB'])).toBe('en');
    expect(guess(['fr-FR'])).toBe('hi');
  });
  it('reads digits, months and days in every language', () => {
    expect(numbersIn('১৬ ડિસેમ્બર ૨૧ ௧௨ ౩౪ ೫೬ ൭൮')).toEqual(['16', '21', '12', '34', '56', '78']);
    for (const l of Object.keys(LANGS) as Lang[]) expect(datesIn(dayMonth('2026-12-16', l))).toContain('12-16');
  });
  it('knows a day said in one language and written in another', () => {
    const f: Facts = { sender: null, recipient: null, reference: null, amount: null, dates: [], item: null, said: `${weekday('2026-12-28', 'ta')} வரை` };
    expect(strangers('I will send it by Monday.', f)).toEqual([]);
    expect(strangers('I will send it by Tuesday.', f)).toEqual(['Tuesday']);
  });
});

describe('a date with an ending joined to it', () => {
  it.each(['12 ஜனவரிக்குள்', 'జనవరి 12లోగా', '12 జనవరిలోగా', '12 ಜನವರಿಯೊಳಗೆ', 'ജനുവരി 12-നകം', '12 জানুয়ারির মধ্যে', '12 ଜାନୁଆରି ସୁଦ୍ଧା', '१२ जानेवारीपर्यंत'])('%s', (s) => expect(datesIn(s)).toContain('1-12'));
});

describe('a day said the way people say it', () => {
  const said = (x: string): Facts => ({ sender: null, recipient: null, reference: null, amount: null, dates: [], item: '', said: x } as Facts);
  it.each(['மருத்துவமனை திங்கட்கிழமை தருவதாகச் சொன்னது', 'సోమవారానికి ఇస్తామన్నారు', 'തിങ്കളാഴ്ച തരാം', 'সোমবারে দেবে', 'सोमवारी देतील', 'ਸੋਮਵਾਰ ਨੂੰ'])('Monday: %s', (x) => {
    expect(strangers('It comes on Monday.', said(x))).toEqual([]);
    expect(strangers('It comes on Friday.', said(x))).toContain('Friday');
  });
});

describe('a last date stays a last date', () => {
  it('refuses "on 9 February" for "by 9 February"', () => expect(keepsLimit('Send it by 9 February.', '৯ ফেব্রুয়ারি জমা দিন।', 'bn')).toBe(false));
  it('accepts "by"', () => expect(keepsLimit('Send it by 9 February.', '৯ ফেব্রুয়ারির মধ্যে জমা দিন।', 'bn')).toBe(true));
  it('leaves other lines alone', () => expect(keepsLimit('The bank wants your papers', 'ব্যাংক কাগজ চায়', 'bn')).toBe(true));
});

describe('amounts read aloud', () => {
  it.each(others)('says rupees in %s, not in English', (l) => {
    const said = aloud('₹64,200', l);
    expect(said).toMatch(/^64,200 \S+$/);
    expect(inScript(said, l)).toBe(true);
  });
  it('joins the endings', () => {
    expect(aloud('₹2,340-এর বিল', 'bn')).toBe('2,340 টাকার বিল');
    expect(aloud('₹2,340 चे बिल', 'mr')).toBe('2,340 रुपयांचे बिल');
    expect(aloud('₹2,340-க்கு பில்', 'ta')).toBe('2,340 ரூபாய்க்கு பில்');
    expect(aloud('₹2,340 బిల్లు', 'te')).toBe('2,340 రూపాయల బిల్లు');
    expect(aloud('మొత్తం ₹2,340.', 'te')).toBe('మొత్తం 2,340 రూపాయలు.');
    expect(aloud('₹2,340 ರ ಬಿಲ್', 'kn')).toBe('2,340 ರೂಪಾಯಿಯ ಬಿಲ್');
    expect(aloud('₹2,340-ന് ഒരു ബിൽ', 'ml')).toBe('2,340 രൂപയ്ക്ക് ഒരു ബിൽ');
  });
  it('leaves Hindi and English as they are', () => {
    expect(aloud('रकम ₹64,200 है।', 'hi')).toBe('रकम ₹64,200 है।');
    expect(aloud('for ₹64,200.', 'en')).toBe('for ₹64,200.');
  });
});
