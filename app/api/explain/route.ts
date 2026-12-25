import { explain } from '@/lib/explain';
import { route } from '@/lib/http';
import { SarvamError } from '@/lib/sarvam';
import type { Raw } from '@/lib/types';

export const maxDuration = 60;

export const POST = route(async (req) => {
  const { raw } = (await req.json()) as { raw?: Raw };
  if (!raw?.sender || typeof raw.text !== 'string' || raw.text.length > 20_000) throw new SarvamError('bad', 'raw');
  return Response.json({ info: await explain(raw) });
});
