// Tables from DM 23/12/1976 (codice fiscale delle persone fisiche).

/** Month letters, January to December. */
export const MONTH_CODES = 'ABCDEHLMPRST';

/** Omocodia: digit d is replaced by OMOCODIA_LETTERS[d]. */
export const OMOCODIA_LETTERS = 'LMNPQRSTUV';

/**
 * 0-based positions of the digits the Agenzia may replace with letters (omocodia),
 * in the order they are replaced: the rightmost first.
 */
export const OMOCODIA_POSITIONS = [14, 13, 12, 10, 9, 7, 6] as const;

/** Values of characters in odd positions (1st, 3rd, ... 15th), indexed by A–Z and 0–9. */
const ODD_LETTERS = [
  1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23,
];
const ODD_DIGITS = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21];

export function oddValue(ch: string): number {
  const code = ch.charCodeAt(0);
  if (code >= 48 && code <= 57) return ODD_DIGITS[code - 48] as number;
  return ODD_LETTERS[code - 65] as number;
}

/** Values of characters in even positions: A–Z = 0–25, 0–9 = 0–9. */
export function evenValue(ch: string): number {
  const code = ch.charCodeAt(0);
  return code >= 48 && code <= 57 ? code - 48 : code - 65;
}

/** The 16th character, from the first 15 (positions counted from 1). */
export function computeCheckChar(first15: string): string {
  let sum = 0;
  for (let i = 0; i < 15; i++) {
    const ch = first15[i] as string;
    sum += i % 2 === 0 ? oddValue(ch) : evenValue(ch);
  }
  return String.fromCharCode(65 + (sum % 26));
}
