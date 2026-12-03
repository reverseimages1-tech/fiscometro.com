import { compareDates, isValidDate, type DateParts } from '../date/date';
import type { Sesso } from './encode';
import { baseCode, decodeOmocodia, isOmocodico } from './omocodia';
import { MONTH_CODES, computeCheckChar } from './tables';

const D = '[0-9LMNPQRSTUV]';
/** 16 characters, letters and digits in the right places; omocodia letters allowed. */
export const CF_PATTERN = new RegExp(`^[A-Z]{6}${D}{2}[${MONTH_CODES}]${D}{2}[A-Z]${D}{3}[A-Z]$`);

export type DecodeError =
  'lunghezza' | 'formato' | 'mese-non-valido' | 'giorno-non-valido' | 'data-non-valida';

export interface DecodedCodiceFiscale {
  /** Uppercase, spaces removed. */
  code: string;
  /** Same code with omocodia letters turned back into digits (check char recomputed). */
  baseCode: string;
  omocodico: boolean;
  sesso: Sesso;
  /** Century chosen by the standard rule (see `alternativeYear`). */
  dataNascita: DateParts;
  /**
   * The code cannot tell centuries apart: when the chosen year is 2000 or later, the same
   * code fits a person born 100 years earlier (shown as a note). Null otherwise.
   */
  alternativeYear: number | null;
  codiceLuogo: string;
  /** True for a foreign state (Z code). */
  estero: boolean;
  checkCharValid: boolean;
  expectedCheckChar: string;
}

export type DecodeResult =
  { ok: true; value: DecodedCodiceFiscale } | { ok: false; error: DecodeError; code: string };

export type CharKind = 'lettera' | 'cifra' | 'mese';

/** What each of the 16 positions must contain ("cifra" also accepts omocodia letters). */
export const CF_CHAR_KINDS: readonly CharKind[] = [
  'lettera',
  'lettera',
  'lettera',
  'lettera',
  'lettera',
  'lettera',
  'cifra',
  'cifra',
  'mese',
  'cifra',
  'cifra',
  'lettera',
  'cifra',
  'cifra',
  'cifra',
  'lettera',
];

const fits = (ch: string, kind: CharKind) =>
  kind === 'lettera'
    ? /^[A-Z]$/.test(ch)
    : kind === 'mese'
      ? MONTH_CODES.includes(ch)
      : /^[0-9LMNPQRSTUV]$/.test(ch);

/**
 * The first character in the wrong place, for inline feedback while typing
 * ("Il 7° carattere dovrebbe essere una cifra"). Null if what is there so far is fine.
 */
export function firstFormatError(input: string): { position: number; expected: CharKind } | null {
  const code = cleanCode(input).slice(0, 16);
  for (let i = 0; i < code.length; i++) {
    const kind = CF_CHAR_KINDS[i] as CharKind;
    if (!fits(code[i] as string, kind)) return { position: i, expected: kind };
  }
  return null;
}

/** "rss mra 85t10 h501o" → "RSSMRA85T10H501O" */
export function cleanCode(input: string): string {
  return input.toUpperCase().replace(/[\s-]/g, '');
}

/**
 * Decodes a codice fiscale (codice fiscale inverso). `today` decides the century:
 * YY greater than today's YY means 19YY, otherwise 20YY.
 * Name and surname cannot be recovered from the code.
 */
export function decodeCodiceFiscale(input: string, today: DateParts): DecodeResult {
  const code = cleanCode(input);
  if (code.length !== 16) return { ok: false, error: 'lunghezza', code };
  if (!CF_PATTERN.test(code)) return { ok: false, error: 'formato', code };

  const plain = decodeOmocodia(code);
  const yy = Number(plain.slice(6, 8));
  const month = MONTH_CODES.indexOf(plain[8] as string) + 1;
  const rawDay = Number(plain.slice(9, 11));
  if (month < 1) return { ok: false, error: 'mese-non-valido', code };

  const sesso: Sesso = rawDay > 40 ? 'F' : 'M';
  const day = rawDay > 40 ? rawDay - 40 : rawDay;
  if (day < 1 || day > 31) return { ok: false, error: 'giorno-non-valido', code };

  let year = yy > today.year % 100 ? 1900 + yy : 2000 + yy;
  // Same YY as this year but a date still to come: the person was born 100 years ago.
  if (compareDates({ year, month, day }, today) > 0) year -= 100;
  const dataNascita = { year, month, day };
  // e.g. 31 April, or 29 February in a non-leap year.
  if (!isValidDate(dataNascita)) return { ok: false, error: 'data-non-valida', code };
  return { ok: true, value: build(code, sesso, dataNascita, year >= 2000 ? year - 100 : null) };
}

function build(
  code: string,
  sesso: Sesso,
  dataNascita: DateParts,
  alternativeYear: number | null,
): DecodedCodiceFiscale {
  const plain = decodeOmocodia(code);
  const expectedCheckChar = computeCheckChar(code.slice(0, 15));
  return {
    code,
    baseCode: baseCode(code),
    omocodico: isOmocodico(code),
    sesso,
    dataNascita,
    alternativeYear,
    codiceLuogo: plain.slice(11, 15),
    estero: plain[11] === 'Z',
    checkCharValid: code[15] === expectedCheckChar,
    expectedCheckChar,
  };
}
