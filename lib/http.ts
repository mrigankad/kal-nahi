import 'server-only';
import { SarvamError } from './sarvam';

// A small brake on spending. It lives in memory, so it resets when the server restarts.
const DAILY = Number(process.env.DAILY_LETTERS ?? 20);
const PER_PERSON = Number(process.env.LETTERS_PER_PERSON ?? 6);
let day = '';
let used = new Map<string, number>();

export function spendOneLetter(req: Request) {
  const now = new Date().toISOString().slice(0, 10);
  if (now !== day) { day = now; used = new Map(); }
  const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const total = [...used.values()].reduce((a, b) => a + b, 0);
  if (total >= DAILY || (used.get(who) ?? 0) >= PER_PERSON) throw new SarvamError('limit');
  used.set(who, (used.get(who) ?? 0) + 1);
}

// Questions, replies and voice cost little each, but a public link still needs a limit.
let small = new Map<string, number>();
let hour = -1;
function countSmall(req: Request) {
  const h = Math.floor(Date.now() / 3_600_000);
  if (h !== hour) { hour = h; small = new Map(); }
  const who = req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
  const n = (small.get(who) ?? 0) + 1;
  small.set(who, n);
  if (n > Number(process.env.CALLS_PER_HOUR ?? 150) || [...small.values()].reduce((a, b) => a + b, 0) > 1200) throw new SarvamError('limit');
}

const STATUS = { key: 500, credit: 503, busy: 429, unreadable: 422, down: 502, bad: 400, limit: 429 } as const;

/** Runs a handler and turns any failure into one short reason the screens know how to explain. */
export function route(handler: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      countSmall(req);
      return await handler(req);
    } catch (e) {
      const trouble = e instanceof SarvamError ? e.trouble : 'down';
      console.error('[kal-nahi]', e instanceof Error ? e.message : e);
      return Response.json({ trouble }, { status: STATUS[trouble] });
    }
  };
}
