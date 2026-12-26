import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { decideDue } from '../lib/deadline';
import { moneySeen } from '../lib/read';
import { ruleSigns, looksSuspicious } from '../lib/signs';
import type { Info, Raw } from '../lib/types';

// Saved readings of made-up test letters, against the answers written when the letters were made.
const dir = new URL('./fixtures/', import.meta.url);
const load = (f: string) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
const expected = Object.fromEntries((load('expected.json') as Record<string, unknown>[]).map((x) => [String(x.id).padStart(2, '0'), x])) as Record<string, { group: string; kind: string; reference: string | null; amount: number | null; last_date: string | null }>;
const squash = (s: unknown) => String(s ?? '').replace(/\s/g, '');

describe('real readings', () => {
  for (const f of readdirSync(dir).filter((x) => /^\d\d\.json$/.test(x))) {
    const id = f.slice(0, 2), want = expected[id];
    const { raw, info } = load(f) as { raw: Raw; info: Info };
    it(`letter ${id}: ${want.group} ${want.kind}`, () => {
      const due = decideDue(raw);
      // Either the exact right date, or a question. Never a wrong date.
      if (due.state === 'known') expect(due.date).toBe(want.last_date);
      else if (want.last_date) expect(due.why).toBe('days_short');
      expect(raw.amount.value).toBe(want.amount ?? null);
      // The rule that drops doubtful amounts must keep every good one.
      if (want.amount) expect(moneySeen(raw.text, want.amount)).toBe(true);
      if (want.group !== 'fake') expect(squash(raw.reference.value)).toBe(squash(want.reference));
      expect(looksSuspicious(ruleSigns(raw)) || info.suspicious).toBe(want.group === 'fake');
      expect(info.kind).toBe(want.kind);
    });
  }
});
