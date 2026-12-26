import type { Raw, Sign } from './types';

/** A payment handle of the kind people have, not companies. */
const HANDLE = /[\w.-]+@(?:upi|ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|ibl|axl)\b/i;
/** "Tonight" or "at once", next to "cut off" or "blocked", in the nine other languages. */
const HURRY = /আজ রাত|এখনই|आज रात्री|ताबडतोब|लगेच|ఈ రాత్రి|వెంటనే|இன்று இரவு|உடனடியாக|આજે રાત્રે|તરત|ಇಂದು ರಾತ್ರಿ|ತಕ್ಷಣ|ഇന്ന് രാത്രി|ഉടൻ|ਅੱਜ ਰਾਤ|ਤੁਰੰਤ|ଆଜି ରାତି|ତୁରନ୍ତ/;
const CUT = /কেটে|বিচ্ছিন্ন|বন্ধ|काप|खंडित|बंद|కట్|నిలిపి|துண்டி|கட்|કાપ|બંધ|ಕಡಿತ|ಬಂದ್|വിച്ഛേദ|ਕੱਟ|ਬੰਦ|କାଟ|ବନ୍ଦ/;

/** Signs that plain rules can see. They are signs, not proof, and the screen says so. */
export function ruleSigns(raw: Raw): Sign[] {
  const t = raw.text;
  const out: Sign[] = [];
  if (/\b(OTP|PIN|CVV)\b|ओटीपी|पिन नंबर/i.test(t) && /\b(enter|share|send|give|provide|tell)\b|बताएँ|भेजें|डालें/i.test(t)) out.push('secret');
  if (/\b[\dxX]{10}@[a-z]+\b|\b(?:pay|send|transfer)\b[^.]{0,60}\b[\w.-]+@(?:upi|ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|ibl|axl)\b/i.test(t)) out.push('personalPay');
  // A letter in another language does not say "pay" in English. A personal handle in it is sign enough.
  else if (/[\u0980-\u0d7f]/.test(t) || /आहे|नाही|तुम/.test(t)) { if (HANDLE.test(t)) out.push('personalPay'); }
  if (/\b(tonight|today|immediately|within \d+ hours?)\b|आज रात|तुरंत/i.test(t) && /\b(block|disconnect|cut|suspend|deactivat|arrest)/i.test(t)) out.push('today');
  else if (HURRY.test(t) && CUT.test(t)) out.push('today');
  if (!raw.reference.value) out.push('noReference');
  return out;
}

export const looksSuspicious = (signs: Sign[]) => signs.includes('secret') || signs.includes('personalPay') || signs.filter((s) => s !== 'noReference').length >= 2;
