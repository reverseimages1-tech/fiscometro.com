import { useMemo, useState } from 'preact/hooks';
import {
  cleanCode,
  verifyCodiceFiscale,
  type DateParts,
  type FieldCheck,
  type PersonalData,
  type Place,
  type Sesso,
} from '@fiscometro/calc-core';
import { CodeInput } from '../components/cf/CodeInput';
import { DecodedDetails } from '../components/cf/DecodedDetails';
import { Corrections } from '../components/cf/Corrections';
import { DECODE_ERRORS, correctionsFor } from '../components/cf/decode-helpers';
import { TextInput } from '../components/ui/TextInput';
import { DateInput } from '../components/ui/DateInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ComuneCombobox } from '../components/ui/ComuneCombobox';
import { cx } from '../lib/ui';
import { today, usePlaces } from '../lib/use-places';

interface Props {
  placesUrl: string;
}

const FIELDS: [keyof PersonalData, string][] = [
  ['cognome', 'Cognome'],
  ['nome', 'Nome'],
  ['sesso', 'Sesso'],
  ['dataNascita', 'Data di nascita'],
  ['codiceLuogo', 'Luogo di nascita'],
];

const CHECK_TEXT: Record<FieldCheck, string> = {
  ok: '✓ Corrisponde',
  diverso: '✗ Non corrisponde',
  'non-indicato': '– Non indicato',
};

/**
 * Formal verification (spec §7.3) + optional match with the user's data.
 * It does not query the Anagrafe Tributaria: the page links the Agenzia's free service for that.
 */
export default function VerificaCodiceFiscale({ placesUrl }: Props) {
  const { lookup, failed, ensure } = usePlaces(placesUrl);
  const [input, setInput] = useState('');
  const [cognome, setCognome] = useState('');
  const [nome, setNome] = useState('');
  const [sesso, setSesso] = useState<Sesso | null>(null);
  const [dateRaw, setDateRaw] = useState('');
  const [date, setDate] = useState<DateParts | null>(null);
  const [estero, setEstero] = useState(false);
  const [place, setPlace] = useState<Place | null>(null);
  const now = useMemo(today, []);
  const code = cleanCode(input);

  const data: PersonalData = {
    ...(cognome.trim() ? { cognome } : {}),
    ...(nome.trim() ? { nome } : {}),
    ...(sesso ? { sesso } : {}),
    ...(date ? { dataNascita: date } : {}),
    ...(place ? { codiceLuogo: place.code } : {}),
  };
  const hasData = Object.keys(data).length > 0;
  const result = useMemo(
    () => (code.length === 16 ? verifyCodiceFiscale(code, now, hasData ? data : undefined) : null),
    [code, now, cognome, nome, sesso, date, place],
  );
  const corrections = useMemo(
    () => (result && !result.formallyValid ? correctionsFor(code, now, lookup) : []),
    [result, code, now, lookup],
  );
  const decodeError =
    result?.decodeError && result.decodeError !== 'lunghezza' && result.decodeError !== 'formato'
      ? DECODE_ERRORS[result.decodeError]
      : null;

  return (
    <div class="grid items-start gap-6 md:grid-cols-2">
      <form
        class="no-print flex flex-col gap-1 rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        onSubmit={(e) => e.preventDefault()}
        onFocusCapture={ensure}
        aria-label="Verifica del codice fiscale"
      >
        <CodeInput value={input} onValueChange={setInput} label="Codice fiscale da verificare" />
        <details class="mt-2 rounded-input border border-border px-4 py-3" onToggle={ensure}>
          <summary class="cursor-pointer font-semibold">
            Confronta con i dati anagrafici (facoltativo)
          </summary>
          <p class="mt-1 mb-4 text-sm text-muted">
            Compila solo i campi che vuoi controllare. I dati restano nel tuo browser.
          </p>
          <TextInput
            label="Cognome"
            value={cognome}
            onValueChange={setCognome}
            autoComplete="off"
          />
          <TextInput label="Nome" value={nome} onValueChange={setNome} autoComplete="off" />
          <div class="mb-5">
            <SegmentedControl
              legend="Sesso"
              options={[
                { value: 'M', label: 'Maschio' },
                { value: 'F', label: 'Femmina' },
              ]}
              value={sesso}
              onValueChange={setSesso}
            />
          </div>
          <DateInput
            label="Data di nascita"
            value={dateRaw}
            onValueChange={setDateRaw}
            onDateChange={setDate}
            max={now}
            maxMessage="La data di nascita non può essere nel futuro."
          />
          <ComuneCombobox
            lookup={lookup}
            onNeedData={ensure}
            loadFailed={failed}
            value={place}
            onSelect={setPlace}
            estero={estero}
            onEsteroChange={setEstero}
            date={date}
          />
        </details>
      </form>

      <section
        aria-labelledby="verifica-risultato"
        class="print-result rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <h2 id="verifica-risultato" class="text-sm font-semibold text-muted md:text-[15px]">
          Esito della verifica
        </h2>
        <div aria-live="polite">
          {!result && <p class="mt-2 text-muted">Inserisci i 16 caratteri del codice fiscale.</p>}

          {result && (
            <p
              class={cx(
                'mt-2 text-xl font-bold',
                result.formallyValid ? 'text-success-text' : 'text-error-text',
              )}
            >
              {result.formallyValid ? '✓ Codice formalmente corretto' : '✗ Codice non corretto'}
            </p>
          )}
          {decodeError && <p class="mt-1 text-error-text">{decodeError}</p>}
          {result?.decoded && !result.decoded.checkCharValid && (
            <p class="mt-1 text-error-text">
              L’ultimo carattere dovrebbe essere {result.decoded.expectedCheckChar}.
            </p>
          )}

          {result?.match && (
            <div class="mt-5">
              <p
                class={cx(
                  'font-semibold',
                  result.matchesData ? 'text-success-text' : 'text-error-text',
                )}
              >
                {result.matchesData
                  ? 'I dati corrispondono al codice ✓'
                  : 'Alcuni dati non corrispondono al codice'}
              </p>
              <ul class="mt-2 divide-y divide-border rounded-input border border-border">
                {FIELDS.map(([key, label]) => {
                  const check = result.match?.[key] ?? 'non-indicato';
                  return (
                    <li key={key} class="flex justify-between gap-3 px-3 py-2 text-[15px]">
                      <span>{label}</span>
                      <span
                        class={cx(
                          check === 'ok' && 'text-success-text',
                          check === 'diverso' && 'font-semibold text-error-text',
                          check === 'non-indicato' && 'text-muted',
                        )}
                      >
                        {CHECK_TEXT[check]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {result?.decoded && (
            <div class="mt-5 border-t border-border pt-5">
              <DecodedDetails decoded={result.decoded} lookup={lookup} />
            </div>
          )}

          {result && !result.formallyValid && (
            <div class="no-print mt-5 border-t border-border pt-5">
              <Corrections original={code} corrections={corrections} onApply={setInput} />
            </div>
          )}

          <p class="mt-5 rounded-input bg-bg p-3 text-sm text-ink">
            Questa è una verifica <strong>formale</strong>: non dice se il codice è stato davvero
            assegnato a una persona. Per verificare l’esistenza nell’Anagrafe Tributaria usa il{' '}
            <a
              href="https://www.agenziaentrate.gov.it/portale/verifica-codice-fiscale"
              target="_blank"
              rel="noopener noreferrer"
            >
              servizio gratuito dell’Agenzia delle Entrate
              <span class="sr-only"> (si apre in una nuova scheda)</span>
            </a>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
