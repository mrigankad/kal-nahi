import { describe, expect, it } from 'vitest';
import { lookAt, paperFine } from '../lib/paper';
const line = (text: string, box: [number, number, number, number] = [0.1, 0.1, 0.9, 0.2]) => ({ text, box });
const page = [line('Sunrise Care Hospital'), line('Discharge summary'), line('Patient: Ananya Rao. Admitted 1 November 2026, discharged 4 November 2026.')];

describe('the paper that goes with the reply', () => {
  it('finds the name in any order or case', () => expect(lookAt(page, ['RAO Ananya']).name).toBe('seen'));
  it('does not accept someone else with the same surname', () => expect(lookAt(page, ['Vikram Rao']).name).toBe('missing'));
  it('says nothing about the name when the letter had none', () => expect(lookAt(page, []).name).toBe('unknown'));
  it('sees print running off the edge', () => expect(lookAt([...page, line('cut', [0.2, 0.9, 1, 0.95])], ['Ananya Rao']).whole).toBe(false));
  it('does not trust an almost empty page', () => expect(lookAt([line('Bill')], []).readable).toBe(false));
  it('is fine only when everything is', () => {
    const good = { ...lookAt(page, ['Ananya Rao']), right: true };
    expect(paperFine(good)).toBe(true);
    for (const bad of [{ right: false }, { whole: false }, { name: 'missing' as const }, { readable: false }]) expect(paperFine({ ...good, ...bad })).toBe(false);
  });
});
