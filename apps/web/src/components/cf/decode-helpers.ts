import {
  suggestCorrections,
  toIsoDate,
  type DateParts,
  type DecodeError,
  type DecodedCodiceFiscale,
  type PlaceLookup,
} from '@fiscometro/calc-core';
import type { SegmentKey } from '../ui/CFBreakdown';

export const DECODE_ERRORS: Record<Exclude<DecodeError, 'lunghezza' | 'formato'>, string> = {
  'mese-non-valido': 'La 9ª lettera non corrisponde a nessun mese.',
  'giorno-non-valido':
    'Il giorno (10° e 11° carattere) non è valido: deve essere 01–31 per i maschi o 41–71 per le femmine.',
  'data-non-valida':
    'La data di nascita non esiste (per esempio 31 aprile o 29 febbraio in un anno non bisestile).',
};

/** Corrections whose place exists in the official lists on the decoded birth date. */
export function correctionsFor(code: string, now: DateParts, lookup: PlaceLookup | null) {
  return suggestCorrections(code, now, (d) => {
    if (!lookup) return true;
    const match = lookup.byCode(d.codiceLuogo, d.dataNascita);
    return Boolean(match?.validAtDate);
  });
}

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

/** "Spiega" texts for a decoded code (names cannot be recovered, so only the rule for those). */
export function decodedExplanations(
  d: DecodedCodiceFiscale,
  lookup: PlaceLookup | null,
): Partial<Record<SegmentKey, string>> {
  const place = lookup?.byCode(d.codiceLuogo, d.dataNascita)?.place;
  const day = d.sesso === 'F' ? d.dataNascita.day + 40 : d.dataNascita.day;
  return {
    anno: `${d.code.slice(6, 8)}: anno di nascita che finisce con ${String(d.dataNascita.year % 100).padStart(2, '0')} (${d.dataNascita.year}${d.alternativeYear ? ` o ${d.alternativeYear}` : ''}).`,
    mese: `${d.code[8]}: la lettera di ${MONTHS[d.dataNascita.month - 1]}, il mese di nascita.`,
    giorno:
      d.sesso === 'F'
        ? `${day}: più di 40, quindi femmina; giorno di nascita ${day} − 40 = ${d.dataNascita.day}.`
        : `${String(day).padStart(2, '0')}: meno di 41, quindi maschio; giorno di nascita ${d.dataNascita.day}.`,
    comune: place
      ? `${d.codiceLuogo}: ${place.kind === 'estero' ? 'Stato estero' : 'codice catastale del comune'} ${place.name}${place.prov ? ` (${place.prov})` : ''}, valido il ${toIsoDate(d.dataNascita).split('-').reverse().join('/')}.`
      : `${d.codiceLuogo}: codice del luogo di nascita.`,
    controllo: d.checkCharValid
      ? `${d.code[15]}: carattere di controllo corretto.`
      : `${d.code[15]}: dovrebbe essere ${d.expectedCheckChar}. Il carattere di controllo non torna con i primi 15.`,
  };
}
