import { describe, expect, it } from 'vitest';
import { meant } from '../lib/spoken';

describe('a spoken answer', () => {
  it('keeps what the person settled on', () => {
    expect(meant('Yes, I have it. I will send it on Wednesday.', 'um Yes, I have it. I mean, uh I will send it on Tuesday. No, sorry, Wednesday.')).toBe('Yes, I have it. I will send it on Wednesday.');
    expect(meant('I will send it on 6 January.', 'I will send it on 5, no, 6 January.')).toBe('I will send it on 6 January.');
  });
  it('goes back to the exact words when a number was not heard', () => {
    expect(meant('I paid 64200 rupees.', 'um I paid 6400 rupees.')).toBe('um I paid 6400 rupees.');
    expect(meant('16 जनवरी को भेजूँगी।', 'मैं 6 जनवरी को भेजूँगी।')).toBe('मैं 6 जनवरी को भेजूँगी।');
    expect(meant('I asked 2 times.', 'I asked two times.')).toBe('I asked two times.');
  });
  it('reads numbers in every script', () => {
    expect(meant('१६ तारीख़', 'अं १६ तारीख़')).toBe('१६ तारीख़');
    expect(meant('१७ तारीख़', 'अं १६ तारीख़')).toBe('अं १६ तारीख़');
  });
  it('says nothing when nothing was heard', () => {
    expect(meant('', '')).toBe('');
    expect(meant('Yes', '')).toBe('');
    expect(meant(undefined, 'हाँ')).toBe('हाँ');
  });
});
