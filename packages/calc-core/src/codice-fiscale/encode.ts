import { compareDates, isValidDate, type DateParts } from '../date/date';
import { stripAccents } from '../text/normalize';
import { MONTH_CODES, computeCheckChar } from './tables';

export type Sesso = 'M' | 'F';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

/**
 * Uppercase A–Z only: accents removed, spaces, apostrophes, hyphens and anything else
 * dropped. "D'Amico" → "DAMICO", "Niccolò" → "NICCOLO", "De Luca-Bianchi" → "DELUCABIANCHI".
 */
export function normalizeNamePart(input: string): string {
  return stripAccents(input)
    .toUpperCase()
    .replace(/[^A-Z]/g, '');
}

function split(letters: string): { consonants: string; vowels: string } {
  let consonants = '';
  let vowels = '';
  for (const ch of letters) {
    if (VOWELS.has(ch)) vowels += ch;
    else consonants += ch;
  }
  return { consonants, vowels };
}

/** Cognome → 3 letters: consonants, then vowels, then X. */
export function surnameCode(cognome: string): string {
  const { consonants, vowels } = split(normalizeNamePart(cognome));
  return `${consonants}${vowels}XXX`.slice(0, 3);
}

/** Nome → 3 letters: with 4+ consonants the 1st, 3rd and 4th; otherwise like the surname. */
export function nameCode(nome: string): string {
  const { consonants, vowels } = split(normalizeNamePart(nome));
  if (consonants.length >= 4) return `${consonants[0]}${consonants[2]}${consonants[3]}`;
  return `${consonants}${vowels}XXX`.slice(0, 3);
}

export function dateCode(date: DateParts, sesso: Sesso): string {
  const year = String(date.year % 100).padStart(2, '0');
  const month = MONTH_CODES[date.month - 1] as string;
  const day = String(date.day + (sesso === 'F' ? 40 : 0)).padStart(2, '0');
  return `${year}${month}${day}`;
}

export interface CodiceFiscaleInput {
  cognome: string;
  nome: string;
  sesso: Sesso;
  dataNascita: DateParts;
  /** Codice catastale (Belfiore) of the comune, or the Z code of the foreign state. */
  codiceLuogo: string;
}

export type EncodeError =
  | 'cognome-mancante'
  | 'nome-mancante'
  | 'data-non-valida'
  | 'data-futura'
  | 'codice-luogo-non-valido';

export interface CodiceFiscaleParts {
  cognome: string;
  nome: string;
  anno: string;
  mese: string;
  giorno: string;
  comune: string;
  controllo: string;
}

export type EncodeResult =
  { ok: true; code: string; parts: CodiceFiscaleParts } | { ok: false; errors: EncodeError[] };

export const LUOGO_PATTERN = /^[A-Z]\d{3}$/;

/**
 * Computes the codice fiscale (DM 23/12/1976). Returns the theoretical code: in case of
 * omocodia the Agenzia delle Entrate may have assigned a variant (see omocodia.ts).
 * `today` is used to reject future birth dates.
 */
export function computeCodiceFiscale(input: CodiceFiscaleInput, today?: DateParts): EncodeResult {
  const errors: EncodeError[] = [];
  if (!normalizeNamePart(input.cognome)) errors.push('cognome-mancante');
  if (!normalizeNamePart(input.nome)) errors.push('nome-mancante');
  if (!isValidDate(input.dataNascita)) errors.push('data-non-valida');
  else if (today && compareDates(input.dataNascita, today) > 0) errors.push('data-futura');
  const luogo = input.codiceLuogo.trim().toUpperCase();
  if (!LUOGO_PATTERN.test(luogo)) errors.push('codice-luogo-non-valido');
  if (errors.length) return { ok: false, errors };

  const dc = dateCode(input.dataNascita, input.sesso);
  const first15 = `${surnameCode(input.cognome)}${nameCode(input.nome)}${dc}${luogo}`;
  const controllo = computeCheckChar(first15);
  return {
    ok: true,
    code: first15 + controllo,
    parts: {
      cognome: first15.slice(0, 3),
      nome: first15.slice(3, 6),
      anno: dc.slice(0, 2),
      mese: dc.slice(2, 3),
      giorno: dc.slice(3, 5),
      comune: luogo,
      controllo,
    },
  };
}
