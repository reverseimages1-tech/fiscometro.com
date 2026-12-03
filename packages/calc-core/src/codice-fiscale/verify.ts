import type { DateParts } from '../date/date';
import { dateCode, nameCode, surnameCode, type Sesso } from './encode';
import { decodeCodiceFiscale, type DecodeError, type DecodedCodiceFiscale } from './decode';
import { decodeOmocodia } from './omocodia';

export interface PersonalData {
  cognome?: string;
  nome?: string;
  sesso?: Sesso;
  dataNascita?: DateParts;
  codiceLuogo?: string;
}

export type FieldCheck = 'ok' | 'diverso' | 'non-indicato';

export interface VerifyResult {
  /** Formally correct: right format, real date, valid check character. */
  formallyValid: boolean;
  decodeError: DecodeError | null;
  decoded: DecodedCodiceFiscale | null;
  /** Per-field comparison with the data the user typed (omocodia-aware). */
  match: Record<keyof PersonalData, FieldCheck> | null;
  /** True when every field the user typed matches. */
  matchesData: boolean | null;
}

/**
 * Formal verification (spec §7.3): format, date, check character, and optionally whether
 * the code corresponds to the given personal data. It does NOT check the Anagrafe
 * Tributaria: only the Agenzia delle Entrate can say whether a code was really assigned.
 */
export function verifyCodiceFiscale(
  input: string,
  today: DateParts,
  data?: PersonalData,
): VerifyResult {
  const result = decodeCodiceFiscale(input, today);
  if (!result.ok) {
    return {
      formallyValid: false,
      decodeError: result.error,
      decoded: null,
      match: null,
      matchesData: null,
    };
  }
  const decoded = result.value;
  const formallyValid = decoded.checkCharValid;
  if (!data) return { formallyValid, decodeError: null, decoded, match: null, matchesData: null };

  const plain = decodeOmocodia(decoded.code);
  const cmp = <T>(given: T | undefined, test: (v: T) => boolean): FieldCheck =>
    given === undefined || given === '' ? 'non-indicato' : test(given) ? 'ok' : 'diverso';

  const match: VerifyResult['match'] = {
    cognome: cmp(data.cognome, (v) => surnameCode(v) === plain.slice(0, 3)),
    nome: cmp(data.nome, (v) => nameCode(v) === plain.slice(3, 6)),
    sesso: cmp(data.sesso, (v) => v === decoded.sesso),
    // Day, month and 2-digit year (the code cannot tell centuries apart).
    dataNascita: cmp(data.dataNascita, (v) => dateCode(v, decoded.sesso) === plain.slice(6, 11)),
    codiceLuogo: cmp(data.codiceLuogo, (v) => v.trim().toUpperCase() === decoded.codiceLuogo),
  };
  const checks = Object.values(match);
  const matchesData = checks.some((c) => c !== 'non-indicato')
    ? checks.every((c) => c !== 'diverso')
    : null;
  return { formallyValid, decodeError: null, decoded, match, matchesData };
}
