import { route } from '@/lib/http';
import { isLang, isMain } from '@/lib/langs';
import { SarvamError } from '@/lib/sarvam';
import { sayIn } from '@/lib/say';

export const maxDuration = 60;

/** The letter's own lines in the person's language. Hindi and English are made with the letter, so they never come here. */
export const POST = route(async (req) => {
  const { lang, lines } = await req.json();
  if (!isLang(lang) || isMain(lang) || !Array.isArray(lines) || !lines.length || lines.length > 8 || !lines.every((x) => typeof x === 'string' && x.length <= 900)) throw new SarvamError('bad', 'say');
  return Response.json({ lines: await sayIn(lang, lines) });
});
