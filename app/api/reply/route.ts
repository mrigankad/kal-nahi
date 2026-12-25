import { route } from '@/lib/http';
import { makeReply } from '@/lib/reply';
import { isLang } from '@/lib/langs';
import { SarvamError } from '@/lib/sarvam';

export const maxDuration = 60;

export const POST = route(async (req) => {
  const b = await req.json();
  if (!b?.raw?.sender || !b.info?.item || !b.due || !['yes', 'no', 'unsure'].includes(b.answer) || String(b.said ?? '').length > 1000 || (b.spoken !== undefined && !isLang(b.spoken))) throw new SarvamError('bad', 'reply');
  return Response.json({ reply: await makeReply(b) });
});
