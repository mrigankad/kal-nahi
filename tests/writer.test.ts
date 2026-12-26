import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.mock('server-only', () => ({}));
import { SarvamError, write } from '../lib/sarvam';

const asked: string[] = [];
/** What each model gives back: a status, or the text of its answer. */
const answers = (by: Record<string, number | string>) => vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
  const { model } = JSON.parse(String(init.body)), a = by[model];
  asked.push(model);
  return typeof a === 'number' ? new Response('no', { status: a }) : Response.json({ choices: [{ message: { content: a } }] });
});
beforeEach(() => { asked.length = 0; vi.stubEnv('SARVAM_API_KEY', 'test'); vi.spyOn(console, 'warn').mockImplementation(() => {}); });
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

it('asks only Sarvam 105B when it answers', async () => {
  answers({ 'sarvam-105b': '{"en":"one"}', gemma4: '{"en":"two"}' });
  expect(await write('', '', {})).toEqual({ en: 'one' });
  expect(asked).toEqual(['sarvam-105b']);
});
it.each([429, 500, 503, '{"en":"cut o'])('gives the task to Gemma when 105B says %s', async (a) => {
  answers({ 'sarvam-105b': a, gemma4: '{"en":"two"}' });
  expect(await write('', '', {}, true)).toEqual({ en: 'two' });
  expect(asked).toEqual(['sarvam-105b', 'gemma4']);
});
it.each([[403, 'key'], [402, 'credit'], [400, 'bad']])('does not try again on %s', async (a, trouble) => {
  answers({ 'sarvam-105b': a, gemma4: '{"en":"two"}' });
  await expect(write('', '', {})).rejects.toMatchObject({ trouble });
  expect(asked).toEqual(['sarvam-105b']);
});
it('says so when both are down', async () => {
  answers({ 'sarvam-105b': 503, gemma4: 503 });
  await expect(write('', '', {})).rejects.toBeInstanceOf(SarvamError);
});
