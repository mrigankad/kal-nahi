import { route } from '@/lib/http';
import { decide, hear, SarvamError } from '@/lib/sarvam';

export const maxDuration = 60;

/** Turns what the person said, or typed, into words and into yes, no or not sure. */
export const POST = route(async (req) => {
  const form = await req.formData();
  const audio = form.get('audio');
  const question = String(form.get('question') ?? '').slice(0, 300);
  let said = String(form.get('typed') ?? '').trim().slice(0, 500);
  const names = form.getAll('name').map(String);
  if (audio instanceof Blob) {
    if (audio.size > 5_000_000) throw new SarvamError('bad', 'audio');
    said = (await hear(audio, audio.type.includes('mp4') ? 'answer.mp4' : audio.type.includes('mpeg') ? 'answer.mp3' : 'answer.webm', names)).transcript;
  }
  if (!said) return Response.json({ said: '', answer: null });
  const { have } = await decide({ question, answer: said }, {
    have: { type: 'choice', instructions: 'The person was asked this question. What does their answer mean?', criteria: { yes: 'They have it or can send it', no: 'They do not have it', unsure: 'They do not know, or the answer is about something else' } },
  });
  return Response.json({ said, answer: (have.confidence ?? 0) < 0.4 ? null : have.choice });
});
