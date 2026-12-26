const numbers = (s: string): string[] => s.normalize('NFKC').match(/\p{Nd}+/gu) ?? [];

/**
 * Dictate returns two texts: what it heard, and what the person meant. "Tuesday, no sorry, Wednesday" becomes "Wednesday".
 * The tidy one is used only when every number in it was really heard. A number can be a date or an amount, so it is never taken on trust.
 */
export function meant(text: unknown, heard: unknown): string {
  const tidy = String(text ?? '').trim(), raw = String(heard ?? '').trim();
  if (!tidy || !raw) return raw;
  const said = numbers(raw);
  return numbers(tidy).every((n) => said.includes(n)) ? tidy : raw;
}
