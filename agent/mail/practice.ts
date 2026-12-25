import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Item, Mailbox } from '../types';

/** A made-up mailbox in a folder. "Sending" writes a file, so nothing can leave this computer. */
export function practice(from: string, out: string): Mailbox {
  mkdirSync(out, { recursive: true });
  return {
    name: 'Practice mailbox',
    fresh: async () => readdirSync(from).filter((f) => f.endsWith('.json')).sort().map((f) => {
      const m = JSON.parse(readFileSync(join(from, f), 'utf8')) as Item;
      return { ...m, id: `practice-${f.slice(0, -5)}`, files: (m.files ?? []).map((x) => ({ ...x, path: resolve(from, x.path) })) };
    }),
    send: async (item, d) => writeFileSync(join(out, `${item.id}.json`), JSON.stringify({ ...d, sentAt: new Date().toISOString() }, null, 2)),
  };
}
