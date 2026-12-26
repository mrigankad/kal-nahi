import { describe, expect, it } from 'vitest';
import { addDays, dayMonth, daysBetween, isIso } from '../lib/dates';
import { decideDue } from '../lib/deadline';
import { noTitle, sameName } from '../lib/names';
import { moneySeen, toRaw } from '../lib/read';
import { mark, strangers, type Facts } from '../lib/match';
import { looksSuspicious, ruleSigns } from '../lib/signs';
import type { Field, Raw } from '../lib/types';

const f = <T,>(value: T | null, confidence = 0.9): Field<T> => ({ value, confidence, box: value === null || confidence === 0 ? null : [0.1, 0.1, 0.9, 0.2] });
const letter = (o: Partial<Raw> = {}): Raw => ({
  sender: f('Suraksha Health Insurance'), senderEmail: f<string>(null), recipient: f('Ananya Rao'), letterDate: f('2026-12-16', 0.79), reference: f('CLM-2026-48213'),
  amount: f(64200), days: f(21), countFrom: 'letter_date', replyDates: [], deadlineSentence: f('Please send it within 21 days of the date of this letter.'),
  requestSentence: f('We have not received the discharge summary.'), items: ['discharge summary'], text: '', ...o,
});

describe('dates', () => {
  it('counts across the new year and a leap day', () => {
    expect(addDays('2026-12-16', 21)).toBe('2027-01-06');
    expect(addDays('2028-02-28', 2)).toBe('2028-03-01');
    expect(daysBetween('2026-12-24', '2027-01-06')).toBe(13);
  });
  it('rejects dates that do not exist', () => {
    expect(isIso('2026-02-30')).toBe(false);
    expect(isIso('2026-13-01')).toBe(false);
  });
  it('says dates in both languages', () => {
    expect(dayMonth('2027-01-06', 'hi')).toBe('6 जनवरी');
    expect(dayMonth('2027-01-06', 'en')).toBe('6 January');
  });
});

describe('letters in other languages', () => {
  const none = f<string>(null, 1);
  it.each([
    ['Marathi', 'आज रात्री 9:30 वाजता तुमची वीज कापली जाईल. लगेच ₹10 पाठवा: vidyut.help@upi', ['personalPay', 'today', 'noReference']],
    ['Tamil', 'இன்று இரவு உங்கள் மின்சாரம் துண்டிக்கப்படும். உடனடியாக ₹10 அனுப்பவும்: help.bill@ybl', ['personalPay', 'today', 'noReference']],
    ['Bengali', 'আজ রাতে আপনার বিদ্যুৎ বিচ্ছিন্ন করা হবে। ₹10 পাঠান: bill.help@paytm', ['personalPay', 'today', 'noReference']],
  ])('sees the warning signs in %s', (_, text, signs) => {
    const got = ruleSigns(letter({ text, reference: none }));
    expect(got).toEqual(signs);
    expect(looksSuspicious(got)).toBe(true);
  });
  it('leaves an honest letter alone', () => expect(ruleSigns(letter({ text: 'कृपया 5 जानेवारी 2027 पर्यंत बिल भरा. उशीर झाल्यास ₹50 जास्त लागतील.' }))).toEqual([]));
  it('asks when a Tamil number of days cannot be read', () => expect(decideDue(letter({ days: f<number>(null, 0), deadlineSentence: f('இந்தக் கடிதத்தின் தேதியிலிருந்து 3? நாட்களுக்குள் அனுப்பவும்.') }))).toMatchObject({ state: 'ask', why: 'days_unclear' }));
});

describe('an amount needs its money sign', () => {
  it.each([
    ['₹ read as a Bengali 6', 'আপনার ৬৬৪,২০০ টাকার ক্লেম এখন আটকে আছে।', 664200, false],
    ['the same line, read well', 'আপনার ₹৬৪,২০০ টাকার ক্লেম এখন আটকে আছে।', 64200, true],
    ['₹ read as £', 'আপনার £৬৪,২০০ টাকার ক্লেম', 64200, true],
    ['Hindi digits', 'आपके ₹१८,४५० के दावे', 18450, true],
    ['Rs. in front', 'an amount of Rs. 2,340 is due', 2340, true],
    ['no sign at all', 'Your claim of 264,200 is on hold', 264200, false],
    ['a table with the sign in its heading', 'Amount (₹)\nTotal 2,340', 2340, true],
  ])('%s', (_, text, n, ok) => expect(moneySeen(text, n)).toBe(ok));
});

describe('a year that was misread', () => {
  const read = (date: string, by: string[] = []) => toRaw({ letter_date: date, reply_dates: by, days_to_reply: by.length ? null : 21, count_from: 'letter_date' }, { letter_date: { confidence: 0.79, sources: [{ bbox_norm: [0, 0, 1, 1] }] }, days_to_reply: { confidence: 0.99, sources: [{ bbox_norm: [0, 0, 1, 1] }] } }, [{ text: '16 December 2023\n5 January 2023\nwithin 21 days', box: [0, 0, 1, 1] }], '2026-12-26');
  it('is asked about, never counted from', () => expect(decideDue(read('2023-12-16'))).toEqual({ state: 'ask', why: 'letter_date_unclear', days: 21 }));
  it('never reaches the reply', () => expect(read('2023-12-16').letterDate.value).toBeNull());
  it('leaves a good date alone', () => expect(decideDue(read('2026-12-16'))).toMatchObject({ state: 'known', date: '2027-01-06' }));
  it('does not trust a last date from years ago', () => expect(decideDue(read('2026-12-16', ['2023-01-05']))).toEqual({ state: 'ask', why: 'date_unclear' }));
});

describe('the name at the end of the reply', () => {
  it.each([
    ['Anirban Sen', 'অনির্বাণ সেন'], ['Sumita Ghosh', 'সুমিতা ঘোষ'], ['Meera Kulkarni', 'मीरा कुलकर्णी'], ['Lakshmi Reddy', 'లక్ష్మి రెడ్డి'], ['Kavitha Sundaram', 'கவிதா சுந்தரம்'], ['Hetal Patel', 'હેતલ પટેલ'],
    ['Suma Hegde', 'ಸುಮಾ ಹೆಗಡೆ'], ['Manjunatha Gowda', 'ಮಂಜುನಾಥ ಗೌಡ'], ['Latha Menon', 'ലത മേനോൻ'], ['Harpreet Singh', 'ਹਰਪ੍ਰੀਤ ਸਿੰਘ'], ['Sujata Das', 'ସୁଜାତା ଦାସ'], ['Murugan Vel', 'முருகன் வேல்'], ['Sarita Yadav', 'सरिता यादव'],
  ])('%s is %s', (a, b) => expect(sameName(a, b)).toBe(true));
  it.each([['Aarogyam Sen', 'অনির্বাণ সেন'], ['Unbarban Sen', 'অনির্বাণ সেন'], ['Udaan Yadav', 'सरिता यादव'], ['Sumita Das', 'সুমিতা ঘোষ'], ['', 'সুমিতা ঘোষ']])('%s is not %s', (a, b) => expect(sameName(a, b)).toBe(false));
  it('has no title', () => expect(['Smt. Sarita Yadav', 'Shri Devendra Joshi', 'Mr. Ravi', 'Drishti Rao'].map(noTitle)).toEqual(['Sarita Yadav', 'Devendra Joshi', 'Ravi', 'Drishti Rao']));
});

describe('the last date', () => {
  it('counts days from the date of the letter', () => expect(decideDue(letter())).toEqual({ state: 'known', date: '2027-01-06', how: 'counted', from: '2026-12-16', days: 21 }));
  it('takes a printed date as it is', () => expect(decideDue(letter({ days: f<number>(null), replyDates: [f('2026-12-31', 0.79)] }))).toMatchObject({ state: 'known', date: '2026-12-31', how: 'printed' }));
  it('asks when a digit is smudged', () => expect(decideDue(letter({ days: f(2, 0) }))).toMatchObject({ state: 'ask', why: 'days_unclear' }));
  it('is not confused by days counted from the due date', () => expect(decideDue(letter({ letterDate: f('2026-12-12'), days: f(15), countFrom: 'other', replyDates: [f('2026-12-29')] }))).toMatchObject({ state: 'known', date: '2026-12-29', how: 'printed' }));
  it('asks when the letter has no date', () => expect(decideDue(letter({ letterDate: f<string>(null, 1) }))).toMatchObject({ state: 'ask', why: 'no_letter_date', days: 21 }));
  it('asks for the arrival date when days run from receipt', () => expect(decideDue(letter({ countFrom: 'receipt', days: f(15) }))).toMatchObject({ state: 'ask', why: 'from_receipt', days: 15 }));
  it('shows both when two dates are printed', () => expect(decideDue(letter({ days: f<number>(null), replyDates: [f('2027-01-12', 0.79), f('2027-01-02', 0.79)] }))).toEqual({ state: 'ask', why: 'two_dates', options: ['2027-01-02', '2027-01-12'] }));
  it('asks when the printed date and the counted date disagree', () => expect(decideDue(letter({ replyDates: [f('2027-01-10', 0.79)] }))).toMatchObject({ why: 'two_dates', options: ['2027-01-06', '2027-01-10'] }));
  it('checks a very short limit with the person, however sure the reader is', () => expect(decideDue(letter({ days: f(2, 0.997) }))).toEqual({ state: 'ask', why: 'days_short', days: 2 }));
  it('never invents a date when there is none', () => expect(decideDue(letter({ days: f<number>(null), deadlineSentence: f<string>(null) }))).toEqual({ state: 'ask', why: 'none' }));
  it('will not accept a last date before the letter was written', () => expect(decideDue(letter({ days: f<number>(null), replyDates: [f('2026-01-06', 0.79)] }))).toMatchObject({ why: 'date_unclear' }));
});

describe('checking the reply', () => {
  const facts: Facts = { sender: 'Suraksha Health Insurance', recipient: 'Ananya Rao', reference: 'CLM-2026-48213', amount: 64200, dates: ['2026-12-16', '2027-01-06'], item: 'discharge summary', said: 'हाँ, अस्पताल ने 4 नवंबर को दी थी' };
  const good = 'Dear Suraksha Health Insurance,\n\nThis is about claim CLM-2026-48213 for ₹64,200, in your letter dated 16 December 2026. The hospital gave me the discharge summary on 4 November. I have attached it.\n\nSincerely,\nAnanya Rao';
  it('passes a reply made only of facts', () => expect(strangers(good, facts)).toEqual([]));
  it('accepts Hindi digits', () => expect(strangers('क्लेम CLM-2026-48213, रकम ₹६४,२००, तारीख़ १६ दिसंबर २०२६', facts)).toEqual([]));
  it('catches a changed amount', () => expect(strangers(good.replace('64,200', '46,200'), facts)).toContain('46200'));
  it('catches one wrong digit in the claim number', () => expect(strangers(good.replace('48213', '48218'), facts)).toContain('48218'));
  it('catches a wrong month even when the numbers are known', () => expect(strangers(good.replace('16 December', '16 November'), facts)).toContain('date 11-16'));
  it('catches a name nobody gave', () => expect(strangers(good.replace('The hospital', 'Doctor Mehta'), facts)).toContain('Mehta'));
  it('catches a blank left to fill', () => expect(strangers(good.replace('Ananya Rao', '[Your name]'), facts)).toContain('blank to fill'));
  it('marks facts without losing a character', () => {
    const parts = mark(good, facts);
    expect(parts.map((p) => p.text).join('')).toBe(good);
    expect(parts.filter((p) => p.fact).map((p) => p.text)).toEqual(expect.arrayContaining(['CLM-2026-48213', '₹64,200', '16 December 2026', 'discharge summary', 'Ananya Rao']));
  });
});

describe('warning signs', () => {
  it('flags a personal UPI payment and a threat for tonight', () => {
    const s = ruleSigns(letter({ reference: f<string>(null), text: 'Your power will be disconnected tonight. Pay ₹1,240 to 98xxxxxx10@upi.' }));
    expect(s).toEqual(['personalPay', 'today', 'noReference']);
    expect(looksSuspicious(s)).toBe(true);
  });
  it('flags a request for a PIN or OTP', () => expect(looksSuspicious(ruleSigns(letter({ text: 'Enter your card number, PIN and OTP on this link.' })))).toBe(true));
  it('leaves an ordinary letter alone', () => expect(looksSuspicious(ruleSigns(letter({ reference: f<string>(null), text: 'Please send the discharge summary within 21 days.' })))).toBe(false));
  it('does not flag an ordinary office email address', () => expect(ruleSigns(letter({ text: 'Send it to claims@surakshahealth.example within 21 days.' }))).toEqual([]));
});
