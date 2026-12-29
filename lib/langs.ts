/** The languages a person can use the app in. Sarvam reads, hears, speaks and writes all of them. */
export const LANGS = {
  hi: { name: 'हिन्दी', short: 'हि', english: 'Hindi', code: 'hi-IN', voice: 'shubh_hi_ecomm', script: '\u0900-\u097f' },
  en: { name: 'English', short: 'EN', english: 'English', code: 'en-IN', voice: 'shubh_hi_ecomm', script: 'A-Za-z' },
  bn: { name: 'বাংলা', short: 'বা', english: 'Bengali', code: 'bn-IN', voice: 'roopa_bn_conversational', script: '\u0980-\u09ff' },
  mr: { name: 'मराठी', short: 'म', english: 'Marathi', code: 'mr-IN', voice: 'neha_mr_narration', script: '\u0900-\u097f' },
  te: { name: 'తెలుగు', short: 'తె', english: 'Telugu', code: 'te-IN', voice: 'pooja_te_conversation', script: '\u0c00-\u0c7f' },
  ta: { name: 'தமிழ்', short: 'த', english: 'Tamil', code: 'ta-IN', voice: 'meenakshi_ta_narration', script: '\u0b80-\u0bff' },
  gu: { name: 'ગુજરાતી', short: 'ગુ', english: 'Gujarati', code: 'gu-IN', voice: 'pooja_gu_conversational', script: '\u0a80-\u0aff' },
  kn: { name: 'ಕನ್ನಡ', short: 'ಕ', english: 'Kannada', code: 'kn-IN', voice: 'chaitra_kn_conversation', script: '\u0c80-\u0cff' },
  ml: { name: 'മലയാളം', short: 'മ', english: 'Malayalam', code: 'ml-IN', voice: 'nimisha_ml_companion', script: '\u0d00-\u0d7f' },
  pa: { name: 'ਪੰਜਾਬੀ', short: 'ਪੰ', english: 'Punjabi', code: 'pa-IN', voice: 'harpreet_pa_narration', script: '\u0a00-\u0a7f' },
  or: { name: 'ଓଡ଼ିଆ', short: 'ଓ', english: 'Odia', code: 'od-IN', voice: 'debasish_or_narration', script: '\u0b00-\u0b7f' },
} as const;
export type Lang = keyof typeof LANGS;
/** Facts are checked in these two, and a reply is written in one of them. */
export type Main = 'hi' | 'en';
export const isLang = (x: unknown): x is Lang => typeof x === 'string' && Object.hasOwn(LANGS, x);
/** The first of the phone's own languages that we have. */
export const guess = (wanted: readonly string[]): Lang => wanted.map((w) => w.slice(0, 2).replace('od', 'or')).find(isLang) ?? 'hi';
export const isMain = (l: Lang): l is Main => l === 'hi' || l === 'en';
/** Does this text use the letters of that language? */
export const inScript = (text: string, l: Lang) => new RegExp(`[${LANGS[l].script}]`).test(text);

/** The words for "by" or "within" a date. A deadline that lost them would read as "on that day". */
const BY: Record<Exclude<Lang, Main>, RegExp> = {
  bn: /মধ্যে|আগে|পর্যন্ত/, mr: /पर्यंत|आधी|पूर्वी|च्या आत/, te: /లోగా|లోపు|లోపల|నాటికి|ముందు|కల్లా/, ta: /க்குள்|ுக்குள்|முன்/, gu: /સુધી|પહેલા|અંદર/,
  kn: /ೊಳಗೆ|ಒಳಗೆ|ಮೊದಲು|ವೇಳೆಗೆ/, ml: /മുമ്പ|മുൻപ|നകം|ക്കകം|ുള്ളിൽ/, pa: /ਤੱਕ|ਤਕ|ਪਹਿਲਾਂ|ਅੰਦਰ/, or: /ସୁଦ୍ଧା|ପୂର୍ବରୁ|ଭିତରେ|ମଧ୍ୟରେ/,
};
/** True when the English gives a last date or a number of days, and the translation still says so. Lines with no limit always pass. */
export const keepsLimit = (en: string, to: string, l: Lang) => isMain(l) || !/\b(?:by|before|within)\s+(?:the\s+)?\d/i.test(en) || BY[l].test(to);

/** "Rupees" in each language, and what it becomes before an ending. The voice reads the sign ₹ as the English word everywhere but in Hindi. */
const RUPEES: Record<Exclude<Lang, Main>, { word: string; ends?: [RegExp, string] }> = {
  bn: { word: 'টাকা', ends: [/টাকা-?\s?এর/g, 'টাকার'] }, mr: { word: 'रुपये', ends: [/रुपये\s?(?=च)/g, 'रुपयां'] }, te: { word: 'రూపాయల', ends: [/రూపాయల(?=\s*(?:[.,;!?)]|$))/g, 'రూపాయలు'] },
  ta: { word: 'ரூபாய்', ends: [/ரூபாய்-/g, 'ரூபாய்'] }, gu: { word: 'રૂપિયા' }, kn: { word: 'ರೂಪಾಯಿ', ends: [/ರೂಪಾಯಿ\s?ರ(?=\s|$)/g, 'ರೂಪಾಯಿಯ'] },
  ml: { word: 'രൂപ', ends: [/രൂപ-ന്(?=\s|$)/g, 'രൂപയ്ക്ക്'] }, pa: { word: 'ਰੁਪਏ' }, or: { word: 'ଟଙ୍କା' },
};
/** The same text, written the way the voice should say it. */
export function aloud(text: string, l: Lang) {
  if (isMain(l)) return text;
  const { word, ends } = RUPEES[l];
  const t = text.replace(/₹\s?(\d[\d,]*(?:\.\d+)?)/g, `$1 ${word}`);
  return ends ? t.replace(...ends) : t;
}
