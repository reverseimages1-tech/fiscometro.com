import {
  formatItalianDate,
  type DecodedCodiceFiscale,
  type PlaceLookup,
} from '@fiscometro/calc-core';
import { placeLabel } from '../../lib/places-client';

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

interface Props {
  decoded: DecodedCodiceFiscale;
  lookup: PlaceLookup | null;
}

/** What a codice fiscale says: sex, birth date, place, omocodia (spec §7.2). */
export function DecodedDetails({ decoded, lookup }: Props) {
  const d = decoded.dataNascita;
  const match = lookup?.byCode(decoded.codiceLuogo, d) ?? null;
  const place = match?.place;

  let placeText: string;
  const notes: string[] = [];
  if (!lookup) placeText = `Codice ${decoded.codiceLuogo} (caricamento dell’elenco…)`;
  else if (!place) {
    placeText = `Codice ${decoded.codiceLuogo}`;
    notes.push('Questo codice non compare negli elenchi ufficiali di comuni e Stati esteri.');
  } else {
    placeText = `${placeLabel(place)} · ${decoded.codiceLuogo}`;
    if (!match.validAtDate) {
      notes.push(
        `Alla data di nascita il codice ${decoded.codiceLuogo} non era in uso per ${place.name}: controlla il codice o la data.`,
      );
    }
    if (match.alsoValid?.length) {
      notes.push(
        `In quel periodo lo stesso codice compare anche per: ${match.alsoValid.map((p) => p.name).join(', ')}.`,
      );
    }
    if (place.kind === 'estero' && place.successors?.length) {
      notes.push(`Stato che oggi non esiste più. Al suo posto: ${place.successors.join(', ')}.`);
    }
  }

  return (
    <dl class="grid gap-x-6 gap-y-3 text-[15px] sm:grid-cols-[max-content_1fr]">
      <dt class="font-semibold text-muted">Sesso</dt>
      <dd>{decoded.sesso === 'F' ? 'Femmina' : 'Maschio'}</dd>

      <dt class="font-semibold text-muted">Data di nascita</dt>
      <dd>
        {formatItalianDate(d)} ({d.day} {MONTHS[d.month - 1]} {d.year})
        {decoded.alternativeYear !== null && (
          <span class="block text-sm text-muted">
            Oppure {formatItalianDate({ ...d, year: decoded.alternativeYear })}, se la persona ha
            più di 100 anni: il codice contiene solo le ultime due cifre dell’anno.
          </span>
        )}
      </dd>

      <dt class="font-semibold text-muted">Luogo di nascita</dt>
      <dd>
        {placeText}
        {notes.map((note) => (
          <span key={note} class="block text-sm text-warning-text">
            {note}
          </span>
        ))}
      </dd>

      <dt class="font-semibold text-muted">Omocodia</dt>
      <dd>
        {decoded.omocodico ? (
          <>
            Sì. Il codice di base è{' '}
            <span class="font-mono tracking-[0.06em]">{decoded.baseCode}</span>.
          </>
        ) : (
          'No'
        )}
      </dd>

      <dt class="font-semibold text-muted">Nome e cognome</dt>
      <dd class="text-muted">Dal codice non è possibile risalire al nome e al cognome.</dd>
    </dl>
  );
}
