import 'server-only';
import type { Box, Line } from './types';

const BASE = 'https://api.sarvam.ai';

export type Trouble = 'key' | 'credit' | 'busy' | 'unreadable' | 'down' | 'bad' | 'limit';
export class SarvamError extends Error {
  constructor(public trouble: Trouble, detail = '') {
    super(`${trouble} ${detail}`.trim());
  }
}

async function call(path: string, init: RequestInit, timeout = 45_000): Promise<Response> {
  const key = process.env.SARVAM_API_KEY?.trim();
  if (!key) throw new SarvamError('key', 'SARVAM_API_KEY is not set');
  let res: Response;
  try {
    res = await fetch(BASE + path, { ...init, headers: { ...init.headers, 'api-subscription-key': key }, signal: AbortSignal.timeout(timeout), cache: 'no-store' });
  } catch (e) {
    throw new SarvamError('down', e instanceof Error ? e.name : '');
  }
  if (res.ok) return res;
  const detail = `${res.status} ${path} ${(await res.text()).slice(0, 200)}`;
  if (res.status === 401 || res.status === 403) throw new SarvamError('key', detail);
  if (res.status === 402) throw new SarvamError('credit', detail);
  if (res.status === 429) throw new SarvamError('busy', detail);
  throw new SarvamError(res.status >= 500 ? 'down' : 'bad', detail);
}

const json = (path: string, body: unknown, timeout?: number) =>
  call(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, timeout).then((r) => r.json());

async function job(path: 'extract' | 'parse', file: Blob, name: string, options: Record<string, string>) {
  const form = new FormData();
  form.append('file', file, name);
  form.append('language', 'hi-IN'); // Reads Hindi and English on the same page.
  for (const [k, v] of Object.entries(options)) form.append(k, v);
  const { job_id } = await call(`/doc-ai/v1/job/${path}`, { method: 'POST', body: form }).then((r) => r.json());
  const end = Date.now() + 50_000;
  while (Date.now() < end) {
    await new Promise((r) => setTimeout(r, 1200));
    const { status } = await call(`/doc-ai/v1/job/${job_id}/status`, {}).then((r) => r.json());
    if (status === 'completed' || status === 'partially_completed') {
      return call(`/doc-ai/v1/job/${job_id}/results`, {}).then((x) => x.json());
    }
    if (status === 'failed' || status === 'rejected') throw new SarvamError('unreadable', status);
  }
  throw new SarvamError('down', 'reading took too long');
}

/** Document AI, Extract: the values we ask for, and where each one sits on the page. */
export async function extract(file: Blob, name: string, schema: object) {
  const r = await job('extract', file, name, { schema: JSON.stringify(schema), mode: 'basic' });
  return { result: (r.result ?? {}) as Record<string, unknown>, annotations: (r.annotations ?? {}) as Record<string, unknown> };
}

/** Document AI, Parse: every line of the page, read separately, so the two readings can be compared. */
export async function lines(file: Blob, name: string): Promise<Line[]> {
  const r = await job('parse', file, name, { output_format: 'json' });
  const found: Line[] = [];
  const walk = (x: unknown): void => {
    if (Array.isArray(x)) return x.forEach(walk);
    if (!x || typeof x !== 'object') return;
    const o = x as Record<string, unknown>;
    if (typeof o.text === 'string' && o.block_id) {
      const text = o.text.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/<\/t[dh]>/g, ' ').replace(/<\/tr>/g, '\n').replace(/<[^>]+>/g, '').replace(/[ \t]+/g, ' ').replace(/\n\s+/g, '\n').trim();
      const b = o.bbox_norm;
      if (text && !text.startsWith('data:')) found.push({ text, box: Array.isArray(b) && b.length === 4 ? (b as Box) : null });
      return;
    }
    Object.values(o).forEach(walk);
  };
  walk(r.documents);
  return found;
}

type Question =
  | { type: 'noul'; instructions: string; criteria?: { true: string; false: string } }
  | { type: 'choice'; instructions: string; criteria: Record<string, string> };
type Decision = { noul?: number; choice?: string; confidence?: number };

/** Prism. Answers fixed questions with a probability. It never writes text. */
export async function decide<K extends string>(state: unknown, questions: Record<K, Question>): Promise<Record<K, Decision>> {
  return (await json('/v2/systemone', { model: 'sarvam-prism', state, questions }, 20_000)).answers;
}

/** Sarvam 105B, held to a fixed shape. */
export async function write<T>(system: string, user: string, shape: object, think = false): Promise<T> {
  const r = await json('/v2/chat/completions', {
    model: 'sarvam-105b', reasoning_effort: think ? 'low' : null, temperature: 0.1, max_tokens: think ? 2500 : 900,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    response_format: { type: 'json_schema', json_schema: { name: 'answer', strict: true, schema: shape } },
  }, 30_000);
  try {
    return JSON.parse(r.choices[0].message.content) as T;
  } catch {
    throw new SarvamError('down', 'the answer was cut off');
  }
}

/** Saaras. Speech to text in the language that was spoken. */
export async function hear(audio: Blob, name: string, names: string[] = []): Promise<{ transcript: string; language: string | null }> {
  const form = new FormData();
  form.append('file', audio, name);
  form.append('model', 'saaras:v4');
  form.append('language_code', 'unknown');
  form.append('mode', 'transcribe');
  // Names from the letter, so Saaras spells them the way the letter does.
  const terms = names.filter((x) => x && x.length <= 64).slice(0, 20);
  if (terms.length) form.append('keyterms', JSON.stringify(terms));
  const r = await call('/speech-to-text', { method: 'POST', body: form }, 30_000).then((x) => x.json());
  return { transcript: String(r.transcript ?? '').trim(), language: r.language_code ?? null };
}

/** Bulbul. Text to an MP3. */
export async function speak(text: string, lang: 'hi' | 'en'): Promise<Uint8Array<ArrayBuffer>> {
  const r = await json('/text-to-speech', { text, language_code: lang === 'hi' ? 'hi-IN' : 'en-IN', model: 'bulbul:v4-flash', speaker: 'shubh_hi_ecomm', output_audio_codec: 'mp3', pace: 0.95, enable_preprocessing: true }, 30_000);
  return Uint8Array.from(Buffer.from(r.audios[0], 'base64'));
}

/** Sarvam's translator. Used so a person can hear exactly what their reply says before it goes. */
export async function translate(text: string, from: 'hi' | 'en', to: 'hi' | 'en'): Promise<string> {
  const code = { hi: 'hi-IN', en: 'en-IN' };
  const r = await json('/translate', { input: text, source_language_code: code[from], target_language_code: code[to], model: 'mayura:v1', mode: 'formal' }, 15_000);
  return String(r.translated_text ?? '').trim().replaceAll('डिस्चार्ज सारांश', 'डिस्चार्ज समरी');
}
