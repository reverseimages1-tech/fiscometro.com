/**
 * Independent reference for the check character, written differently from the engine
 * (src/codice-fiscale/tables.ts) so the two can cross-check each other.
 *
 * Odd positions: a character's value is its index in ODD_ORDER (digits count as the
 * letter with the same index: 0 = A, 1 = B, ...). Even positions: index in the alphabet.
 * Sum mod 26 → letter.
 */
const ODD_ORDER = 'BAKPLCQDREVOSFTGUHMINJWZYX';
const ALPHA = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

function asLetter(ch: string): string {
  return /\d/.test(ch) ? (ALPHA[Number(ch)] as string) : ch;
}

/** Accepts 15 or 16 characters; only the first 15 count. */
export function referenceCheckChar(code: string): string {
  let sum = 0;
  [...code.slice(0, 15)].forEach((ch, i) => {
    const letter = asLetter(ch);
    sum += (i + 1) % 2 === 1 ? ODD_ORDER.indexOf(letter) : ALPHA.indexOf(letter);
  });
  return ALPHA[sum % 26] as string;
}
