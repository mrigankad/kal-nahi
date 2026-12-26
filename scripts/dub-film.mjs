// Dubs the "How it works" film with the Dubbing API of Sarvam's Content Studio. It gives back the new voice and its captions.
// The sentences must be spoken in English first, each one at its place in the film: an MP3 with only the voice.
//   node --env-file=.env.local scripts/dub-film.mjs start narration.mp3 ta te      about ₹40 for a minute in one language
//   node --env-file=.env.local scripts/dub-film.mjs get                            run it again until every file is there
// The job is written down in out-film/job.json, so the same job is never paid for twice.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const API = 'https://api.sarvam.ai/dubbing/jobs', OUT = 'out-film', JOB = `${OUT}/job.json`;
const key = process.env.SARVAM_API_KEY;
if (!key) throw new Error('SARVAM_API_KEY is missing');

async function ask(method, url, body) {
  const r = await fetch(url, { method, headers: { 'content-type': 'application/json', 'api-subscription-key': key }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(50_000) });
  if (!r.ok) throw new Error(`${method} ${r.status} ${(await r.text()).slice(0, 400)}`);
  return (await r.json()).data;
}

const [what, file, ...langs] = process.argv.slice(2);
if (what === 'start' && file && langs.length) {
  if (existsSync(JOB)) throw new Error(`${JOB} is there already. Use "get", or move it away to start a new job.`);
  mkdirSync(OUT, { recursive: true });
  const job = await ask('POST', API, {
    src_lang: 'en-IN', target_langs: langs.map((l) => `${l}-IN`), export_options: ['audio_vocals', 'srt'],
    voice_cloning: false, num_speakers: 1, voice_id: 'ishita', pace_preset: 'normal', job_name: 'kal-nahi-how-it-works',
    register: 'formal', // The usual choice says "you" the way one talks to a friend.
  });
  writeFileSync(JOB, JSON.stringify({ id: job.job_id }));
  const up = await fetch(job.upload_url, { method: 'PUT', headers: { 'x-ms-blob-type': 'BlockBlob', 'content-type': 'audio/mpeg' }, body: readFileSync(file) });
  if (!up.ok) throw new Error(`upload ${up.status}`);
  await ask('POST', `${API}/${job.job_id}/start`, {});
  console.log('Started. Run "get" in about two minutes.');
} else if (what === 'get') {
  const { id } = JSON.parse(readFileSync(JOB, 'utf8'));
  const now = await ask('GET', `${API}/${id}/live-status`);
  console.log(now.status, now.progress, now.error_message ?? '');
  for (const x of (await ask('GET', `${API}/${id}/export-status?limit=100`)).exports ?? []) {
    const name = `${OUT}/${x.target_language.slice(0, 2)}.${x.export_type === 'srt' ? 'srt' : 'wav'}`;
    if (x.status === 'completed' && !existsSync(name)) writeFileSync(name, Buffer.from(await (await fetch(x.download_url)).arrayBuffer()));
    console.log(name, x.status);
  }
} else console.log('Use: start narration.mp3 ta te | get');
