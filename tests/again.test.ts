import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { askNow, checkAfter, checkOn, secondLetter, wroteOn } from '../lib/again';
import { fullDate } from '../lib/dates';
import { decideDue } from '../lib/deadline';
import { markOf, pagesOf, stampsOf, toFill } from '../lib/stamps';
import { countDrawer, goalDays, readDrawer } from '../lib/drawer';
import { factsFor } from '../lib/facts';
import { strangers } from '../lib/match';
import type { Info, Letter, Raw } from '../lib/types';

const dir = new URL('./fixtures/', import.meta.url);
const files = readdirSync(dir).filter((f) => /^\d\d\.json$/.test(f));
const load = (f: string, more: Partial<Letter> = {}): Letter => {
  const { raw, info } = JSON.parse(readFileSync(new URL(f, dir), 'utf8')) as { raw: Raw; info: Info };
  return { id: f, addedAt: '2026-12-26T09:00:00', hasImage: true, raw, info, due: decideDue(raw), status: 'sent', wrote: ['2026-12-26T09:00:00'], ...more };
};

describe('the second letter', () => {
  it.each(files)('%s says nothing that is not in the letter or the reply', (f) => {
    const l = load(f, { wrote: ['2026-12-26T09:00:00', '2027-01-02T09:00:00'] }), { top } = secondLetter(l), facts = factsFor(l);
    expect(strangers(top, { ...facts, recipient: [facts.recipient, l.raw.recipient.value].filter(Boolean).join(' '), dates: [...facts.dates, ...wroteOn(l)] }).filter((x) => /\d|blank/.test(x))).toEqual([]);
    expect(top).toContain(fullDate('2027-01-02', l.info.letterLang));
    expect(top).not.toMatch(/undefined|null|  |,,/);
    if (l.raw.reference.value) expect(top).toContain(l.raw.reference.value);
  });
  it('puts the first reply under it', () => {
    const reply = { subject: 'Reply', body: 'Dear Sir', meaning: { hi: '', en: '' }, checked: 0, source: 'template' as const };
    expect(secondLetter(load(files[0], { reply })).body).toMatch(/copy of my reply[^]*Dear Sir$|जवाब की कॉपी[^]*Dear Sir$/);
    expect(secondLetter(load(files[0])).body).not.toMatch(/copy of my reply|जवाब की कॉपी/);
  });
});

describe('asking if they answered', () => {
  const known = { due: { state: 'known' as const, date: '2027-01-06', how: 'printed' as const } };
  it('waits for the last date, or a week when that is over', () => {
    expect(checkAfter(known, '2026-12-26')).toBe('2027-01-07');
    expect(checkAfter(known, '2027-01-10')).toBe('2027-01-17');
    expect(checkAfter({ due: { state: 'ask', why: 'none' } }, '2026-12-26')).toBe('2027-01-02');
  });
  it('asks only about letters that were sent, and only when the day has come', () => {
    const l = load(files[0], { ...known, check: undefined });
    expect(askNow(l, '2027-01-06')).toBe(false);
    expect(askNow(l, '2027-01-07')).toBe(true);
    expect(askNow({ ...l, status: 'done' }, '2027-01-07')).toBe(false);
    expect(askNow({ ...l, check: '2027-01-14' }, '2027-01-07')).toBe(false);
  });
  it('still works for letters sent before the app kept these days', () => {
    expect(checkOn(load(files[0], { ...known, wrote: undefined, finishedAt: '2026-12-24T10:00:00' }))).toBe('2027-01-07');
  });
});

describe('the drawer', () => {
  it('counts photographed letters and the ones still at home', () => {
    const l = [load(files[0], { status: 'new' }), load(files[1], { status: 'ready' }), load(files[2])];
    expect(countDrawer(l, { home: 2, by: null })).toEqual({ inside: 4, out: 1 });
  });
  it('gives days that are still to come', () => {
    expect(goalDays('2026-12-26')).toEqual(['2027-01-01', '2027-01-09', '2027-01-25']);
    expect(goalDays('2027-01-31')[0]).toBe('2027-02-01');
    expect(goalDays('2027-01-01')).toEqual(['2027-01-15', '2027-01-31', '2027-02-01']);
  });
  it('starts empty when the saved count is damaged', () => {
    expect(readDrawer(null)).toEqual({ home: 0, by: null, emptied: null });
    expect(readDrawer('{"home":-4,"by":7}')).toEqual({ home: 0, by: null, emptied: null });
    expect(readDrawer('{"home":99}').home).toBe(6);
  });
  it('remembers the day it became empty', () => {
    expect(readDrawer('{"home":0,"by":null,"emptied":"2026-12-27"}').emptied).toBe('2026-12-27');
  });
});

describe('the stamps', () => {
  const a = load(files[0], { status: 'sent', wrote: ['2026-12-27T10:00:00', '2027-01-08T10:00:00'] });
  const b = load(files[1], { status: 'done', wrote: undefined, finishedAt: '2026-12-26T10:00:00' });
  it('gives one for each letter that is dealt with, by the first day they wrote', () => {
    expect(stampsOf([a, b, load(files[2], { status: 'new' })]).map((s) => s.day)).toEqual(['2026-12-26', '2026-12-27']);
  });
  it('has as many stamps as the drawer counts letters out', () => {
    const l = [a, b, load(files[2], { status: 'ready' })];
    expect(stampsOf(l)).toHaveLength(countDrawer(l, { home: 3 }).out);
  });
  it('fills pages of six', () => {
    const many = Array.from({ length: 13 }, () => ({ letter: a, day: '2026-12-27' }));
    expect(pagesOf([])).toEqual([[]]);
    expect(pagesOf(many).map((p) => p.length)).toEqual([6, 6, 1]);
    expect([0, 1, 5, 6, 7, 12].map(toFill)).toEqual([6, 5, 1, 0, 5, 0]);
  });
  it('writes the day in digits', () => expect(markOf('2027-01-06')).toEqual(['6.1', '2027']));
});
