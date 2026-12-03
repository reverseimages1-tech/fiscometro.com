import type { DateParts } from '../date/date';
import { CF_CHAR_KINDS, cleanCode, decodeCodiceFiscale, type DecodedCodiceFiscale } from './decode';
import { MONTH_CODES, OMOCODIA_LETTERS } from './tables';

export interface Correction {
  /** The corrected, formally valid code. */
  code: string;
  /** 0-based positions that changed. */
  positions: number[];
  kind: 'controllo' | 'sostituzione' | 'scambio';
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const DIGITS = `0123456789${OMOCODIA_LETTERS}`;

function candidatesFor(position: number): string {
  const kind = CF_CHAR_KINDS[position];
  return kind === 'lettera' ? ALPHABET : kind === 'mese' ? MONTH_CODES : DIGITS;
}

/**
 * Correttore codice fiscale (spec §17 #1). For a 16-character code that is not formally
 * valid, suggests valid codes one typo away: the right check character, a single wrong
 * character, or two swapped neighbours. `accept` can drop candidates (e.g. unknown places).
 * Returns [] for a code that is already valid.
 */
export function suggestCorrections(
  input: string,
  today: DateParts,
  accept: (decoded: DecodedCodiceFiscale) => boolean = () => true,
  limit = 8,
): Correction[] {
  const code = cleanCode(input);
  if (code.length !== 16) return [];
  const current = decodeCodiceFiscale(code, today);
  if (current.ok && current.value.checkCharValid) return [];

  const seen = new Set<string>([code]);
  const out: Correction[] = [];
  const consider = (candidate: string, positions: number[], kind: Correction['kind']) => {
    if (seen.has(candidate)) return;
    seen.add(candidate);
    const r = decodeCodiceFiscale(candidate, today);
    if (r.ok && r.value.checkCharValid && accept(r.value))
      out.push({ code: candidate, positions, kind });
  };

  // 1. Only the check character is wrong: the most common case.
  if (current.ok) {
    consider(code.slice(0, 15) + current.value.expectedCheckChar, [15], 'controllo');
  }
  // 2. Two neighbouring characters swapped.
  for (let i = 0; i < 15; i++) {
    const a = code[i] as string;
    const b = code[i + 1] as string;
    if (a !== b) consider(code.slice(0, i) + b + a + code.slice(i + 2), [i, i + 1], 'scambio');
  }
  // 3. One wrong character in the first 15.
  for (let i = 0; i < 15; i++) {
    for (const ch of candidatesFor(i)) {
      if (ch !== code[i]) consider(code.slice(0, i) + ch + code.slice(i + 1), [i], 'sostituzione');
    }
  }
  return out.slice(0, limit);
}
