import { route, spendOneLetter } from '@/lib/http';
import { isLang } from '@/lib/langs';
import { SCHEMA, toRaw } from '@/lib/read';
import { extract, lines, SarvamError } from '@/lib/sarvam';

export const maxDuration = 60;
const TYPES: Record<string, string> = { 'image/jpeg': 'letter.jpg', 'image/png': 'letter.png', 'application/pdf': 'letter.pdf' };

export const POST = route(async (req) => {
  const form = await req.formData(), file = form.get('file'), hint = form.get('lang');
  const lang = isLang(hint) ? hint : 'hi';
  if (!(file instanceof Blob) || !TYPES[file.type] || file.size > 10_000_000) throw new SarvamError('bad', 'file');
  await spendOneLetter(req);
  const [read, page] = await Promise.all([extract(file, TYPES[file.type], SCHEMA, lang), lines(file, TYPES[file.type], lang)]);
  const raw = toRaw(read.result, read.annotations, page);
  if (!raw.text && !raw.sender.value && !raw.deadlineSentence.value) throw new SarvamError('unreadable', 'empty');
  return Response.json({ raw });
});
