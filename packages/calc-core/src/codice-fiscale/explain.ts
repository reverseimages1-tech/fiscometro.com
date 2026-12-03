import type { DateParts } from '../date/date';
import { normalizeNamePart, type Sesso } from './encode';
import { MONTH_CODES } from './tables';

const MONTHS = [
  'gennaio',
  'febbraio',
  'marzo',
  'aprile',
  'maggio',
  'giugno',
  'luglio',
  'agosto',
  'settembre',
  'ottobre',
  'novembre',
  'dicembre',
];
const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);

const list = (chars: string[]) =>
  chars.length <= 1 ? chars.join('') : `${chars.slice(0, -1).join(', ')} e ${chars.at(-1)}`;

function lettersExplanation(code: string, raw: string, isName: boolean): string {
  const letters = normalizeNamePart(raw);
  const consonants = [...letters].filter((c) => !VOWELS.has(c));
  const vowels = [...letters].filter((c) => VOWELS.has(c));
  const what = isName ? 'del nome' : 'del cognome';
  if (isName && consonants.length >= 4) {
    return `${code}: il nome ha ${consonants.length} consonanti (${consonants.join(', ')}), quindi si prendono la 1ª, la 3ª e la 4ª: ${list([...code])}.`;
  }
  const usedConsonants = consonants.slice(0, 3);
  const usedVowels = vowels.slice(0, 3 - usedConsonants.length);
  const xs = 3 - usedConsonants.length - usedVowels.length;
  const parts: string[] = [];
  if (usedConsonants.length) {
    parts.push(
      `${usedConsonants.length === 1 ? 'la consonante' : 'le consonanti'} ${what} ${list(usedConsonants)}`,
    );
  }
  if (usedVowels.length) {
    parts.push(`${usedVowels.length === 1 ? 'la vocale' : 'le vocali'} ${list(usedVowels)}`);
  }
  if (xs)
    parts.push(
      xs === 1 ? 'una X perché le lettere non bastano' : `${xs} X perché le lettere non bastano`,
    );
  return `${code}: ${list(parts)}.`;
}

export interface ExplainInput {
  cognome: string;
  nome: string;
  sesso: Sesso;
  dataNascita: DateParts;
  /** e.g. "Roma (RM)" or "Pakistan (Stato estero)". */
  luogo: string;
}

/**
 * Plain-Italian explanation of each part of a computed codice fiscale ("Spiega" mode, spec §6 #3).
 * Keys match CFBreakdown segments.
 */
export function explainCodiceFiscale(
  code: string,
  input: ExplainInput,
): Record<'cognome' | 'nome' | 'anno' | 'mese' | 'giorno' | 'comune' | 'controllo', string> {
  const { dataNascita: d } = input;
  const giorno = code.slice(9, 11);
  return {
    cognome: lettersExplanation(code.slice(0, 3), input.cognome, false),
    nome: lettersExplanation(code.slice(3, 6), input.nome, true),
    anno: `${code.slice(6, 8)}: le ultime due cifre dell’anno di nascita (${d.year}).`,
    mese: `${code[8]}: la lettera di ${MONTHS[MONTH_CODES.indexOf(code[8] as string)]}, il mese di nascita.`,
    giorno:
      input.sesso === 'F'
        ? `${giorno}: il giorno di nascita (${d.day}) più 40, perché il sesso è femminile.`
        : `${giorno}: il giorno di nascita (${String(d.day).padStart(2, '0')}); per i maschi non si aggiunge nulla.`,
    comune: `${code.slice(11, 15)}: il codice catastale di ${input.luogo}.`,
    controllo: `${code[15]}: il carattere di controllo, calcolato con una formula dai primi 15 caratteri.`,
  };
}
