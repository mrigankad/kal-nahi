import type { Raw, Sign } from './types';

/** Signs that plain rules can see. They are signs, not proof, and the screen says so. */
export function ruleSigns(raw: Raw): Sign[] {
  const t = raw.text;
  const out: Sign[] = [];
  if (/\b(OTP|PIN|CVV)\b|ओटीपी|पिन नंबर/i.test(t) && /\b(enter|share|send|give|provide|tell)\b|बताएँ|भेजें|डालें/i.test(t)) out.push('secret');
  if (/\b[\dxX]{10}@[a-z]+\b|\b(?:pay|send|transfer)\b[^.]{0,60}\b[\w.-]+@(?:upi|ybl|okaxis|oksbi|okhdfcbank|okicici|paytm|ibl|axl)\b/i.test(t)) out.push('personalPay');
  if (/\b(tonight|today|immediately|within \d+ hours?)\b|आज रात|तुरंत/i.test(t) && /\b(block|disconnect|cut|suspend|deactivat|arrest)/i.test(t)) out.push('today');
  if (!raw.reference.value) out.push('noReference');
  return out;
}

export const looksSuspicious = (signs: Sign[]) => signs.includes('secret') || signs.includes('personalPay') || signs.filter((s) => s !== 'noReference').length >= 2;
