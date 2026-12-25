import 'server-only';
import { createHash } from 'node:crypto';
import { getCache } from '@vercel/functions';
import { SarvamError } from './sarvam';

// A brake on spending. On Vercel the counts are shared between all servers. Anywhere else they live in memory.
const LIMIT = {
  letters: Number(process.env.DAILY_LETTERS ?? 20),
  lettersEach: Number(process.env.LETTERS_PER_PERSON ?? 6),
  calls: Number(process.env.DAILY_CALLS ?? 600),
  callsEach: Number(process.env.CALLS_PER_HOUR ?? 60),
};
const HOUR = 3600;

/** Adds one to a count and says whether it is still within the limit. */
async function within(name: string, limit: number, seconds: number) {
  const store = getCache({ namespace: 'kal-nahi-limits' });
  const key = `${name}:${Math.floor(Date.now() / 1000 / seconds)}`;
  const n = Number((await store.get(key)) ?? 0) + 1;
  if (n > limit) return false;
  await store.set(key, n, { ttl: seconds });
  return true;
}

/** A person's address is only kept as a short code, and only until the count starts again. */
const who = (req: Request) => createHash('sha256').update(`kal-nahi ${req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local'}`).digest('hex').slice(0, 16);

export async function spendOneLetter(req: Request) {
  if (!(await within(`letters:${who(req)}`, LIMIT.lettersEach, 24 * HOUR)) || !(await within('letters', LIMIT.letters, 24 * HOUR))) throw new SarvamError('limit');
}

// Questions, replies and voice cost little each, but a public link still needs a limit.
async function countCall(req: Request) {
  if (!(await within(`calls:${who(req)}`, LIMIT.callsEach, HOUR)) || !(await within('calls', LIMIT.calls, 24 * HOUR))) throw new SarvamError('limit');
}

const STATUS = { key: 500, credit: 503, busy: 429, unreadable: 422, down: 502, bad: 400, limit: 429 } as const;

/** Runs a handler and turns any failure into one short reason the screens know how to explain. */
export function route(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      await countCall(req);
      return await handler(req);
    } catch (e) {
      const trouble = e instanceof SarvamError ? e.trouble : 'down';
      console.error('[kal-nahi]', e instanceof Error ? e.message : e);
      return Response.json({ trouble }, { status: STATUS[trouble] });
    }
  };
}
