import { route, spendOneLetter } from '@/lib/http';
import { lookAt } from '@/lib/paper';
import { decide, lines, SarvamError } from '@/lib/sarvam';

export const maxDuration = 60;
const TYPES: Record<string, string> = { 'image/jpeg': 'paper.jpg', 'image/png': 'paper.png', 'application/pdf': 'paper.pdf' };

/** Is this the paper the letter asked for, with the right name on it and nothing cut off? */
export const POST = route(async (req) => {
  const form = await req.formData();
  const file = form.get('file');
  const item = String(form.get('item') ?? '').slice(0, 160);
  if (!(file instanceof Blob) || !TYPES[file.type] || file.size > 10_000_000 || !item) throw new SarvamError('bad', 'paper');
  await spendOneLetter(req);
  const page = await lines(file, TYPES[file.type]);
  const seen = lookAt(page, form.getAll('name').map(String).slice(0, 3));
  if (!seen.readable) return Response.json({ paper: { ...seen, right: false } });
  const { right } = await decide({ paper_text: page.map((l) => l.text).join('\n').slice(0, 6000), wanted: item }, {
    right: { type: 'noul', instructions: 'Is this page itself the wanted paper, and not a different kind of paper that only mentions it?' },
  });
  return Response.json({ paper: { ...seen, right: (right.noul ?? 0) >= 0.6 } });
});
