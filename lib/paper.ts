import type { Line, Paper } from './types';

/** True when nothing on the paper needs a second look. */
export const paperFine = (p: Paper) => p.right && p.readable && p.whole && p.name !== 'missing';

/** Things about the page that plain code can see. Whether it is the right paper is a question for Prism. */
export function lookAt(lines: Line[], names: string[]): Omit<Paper, 'right'> {
  const text = lines.map((l) => l.text).join('\n').toLowerCase();
  const parts = names.map((n) => n.toLowerCase().split(/\s+/).filter((w) => w.length > 2)).filter((p) => p.length);
  const boxes = lines.flatMap((l) => (l.box ? [l.box] : []));
  const edge = 0.006;
  return {
    title: lines.map((l) => l.text.split('\n')[0].trim()).find((x) => x.length > 3 && x.length < 60) ?? null,
    name: !parts.length ? 'unknown' : parts.some((p) => p.every((w) => text.includes(w))) ? 'seen' : 'missing',
    // Print that runs into the edge of the photo means part of the page was left out.
    whole: boxes.length > 0 && !boxes.some((b) => b[0] < edge || b[1] < edge || b[2] > 1 - edge || b[3] > 1 - edge),
    readable: text.replace(/\s/g, '').length > 60,
  };
}
