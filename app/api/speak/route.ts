import { route } from '@/lib/http';
import { isLang } from '@/lib/langs';
import { SarvamError, speak } from '@/lib/sarvam';

export const maxDuration = 60;

export const POST = route(async (req) => {
  const { text, lang } = await req.json();
  if (typeof text !== 'string' || !text.trim() || text.length > 900) throw new SarvamError('bad', 'text');
  return new Response(await speak(text, isLang(lang) ? lang : 'hi'), { headers: { 'Content-Type': 'audio/mpeg' } });
});
