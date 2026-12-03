import { OMOCODIA_LETTERS, OMOCODIA_POSITIONS, computeCheckChar } from './tables';

/** Replaces omocodia letters in the 7 numeric positions with their digits (first 15 chars kept as is otherwise). */
export function decodeOmocodia(code: string): string {
  const chars = [...code];
  for (const pos of OMOCODIA_POSITIONS) {
    const idx = OMOCODIA_LETTERS.indexOf(chars[pos] ?? '');
    if (idx >= 0) chars[pos] = String(idx);
  }
  return chars.join('');
}

/** True if any numeric position holds an omocodia letter. */
export function isOmocodico(code: string): boolean {
  return OMOCODIA_POSITIONS.some((pos) => OMOCODIA_LETTERS.includes(code[pos] ?? ''));
}

/** Rebuilds the check character after changing the first 15 characters. */
function withCheck(first15: string): string {
  return first15 + computeCheckChar(first15);
}

/**
 * The 7 omocodic variants of a code, in the order the Agenzia delle Entrate assigns them:
 * the 1st replaces the rightmost digit, the 2nd the two rightmost, and so on.
 */
export function omocodiaVariants(code: string): string[] {
  const base = decodeOmocodia(code.toUpperCase()).slice(0, 15);
  const chars = [...base];
  const variants: string[] = [];
  for (const pos of OMOCODIA_POSITIONS) {
    chars[pos] = OMOCODIA_LETTERS[Number(chars[pos])] as string;
    variants.push(withCheck(chars.join('')));
  }
  return variants;
}

/** The base (non-omocodic) code, with its check character recomputed. */
export function baseCode(code: string): string {
  return withCheck(decodeOmocodia(code.toUpperCase()).slice(0, 15));
}
