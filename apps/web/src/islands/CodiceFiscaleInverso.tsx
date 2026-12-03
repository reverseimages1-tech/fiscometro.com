import { useMemo, useState } from 'preact/hooks';
import { cleanCode, decodeCodiceFiscale, omocodiaVariants } from '@fiscometro/calc-core';
import { CodeInput } from '../components/cf/CodeInput';
import { DecodedDetails } from '../components/cf/DecodedDetails';
import { Corrections } from '../components/cf/Corrections';
import {
  DECODE_ERRORS,
  correctionsFor,
  decodedExplanations,
} from '../components/cf/decode-helpers';
import { CFBreakdown } from '../components/ui/CFBreakdown';
import { buttonClass } from '../lib/ui';
import { today, usePlaces } from '../lib/use-places';

interface Props {
  placesUrl: string;
}

/** Codice fiscale inverso + correttore + omocodia explorer (spec §7.2, §17 #1 and #3). */
export default function CodiceFiscaleInverso({ placesUrl }: Props) {
  const { lookup, ensure } = usePlaces(placesUrl);
  const [input, setInput] = useState('');
  const now = useMemo(today, []);
  const code = cleanCode(input);
  const result = useMemo(
    () => (code.length === 16 ? decodeCodiceFiscale(code, now) : null),
    [code, now],
  );
  const decoded = result?.ok ? result.value : null;
  const corrections = useMemo(
    () =>
      code.length === 16 && (!decoded || !decoded.checkCharValid)
        ? correctionsFor(code, now, lookup)
        : [],
    [code, decoded, now, lookup],
  );

  return (
    <div class="grid items-start gap-6 md:grid-cols-2">
      <form
        class="no-print rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        onSubmit={(e) => e.preventDefault()}
        onFocusCapture={ensure}
        aria-label="Decodifica del codice fiscale"
      >
        <CodeInput value={input} onValueChange={setInput} />
        {!input && (
          <button
            type="button"
            class={buttonClass('ghost', 'sm')}
            onClick={() => {
              ensure();
              setInput('RSSMRA85T10H501O');
            }}
          >
            Prova con un esempio (dati di fantasia)
          </button>
        )}
      </form>

      <section
        aria-labelledby="inverso-risultato"
        class="print-result rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
      >
        <h2 id="inverso-risultato" class="text-sm font-semibold text-muted md:text-[15px]">
          Cosa dice il codice
        </h2>
        <div aria-live="polite">
          {!result && <p class="mt-2 text-muted">Inserisci i 16 caratteri del codice fiscale.</p>}

          {result && !result.ok && result.error !== 'lunghezza' && result.error !== 'formato' && (
            <p class="mt-2 font-semibold text-error-text">{DECODE_ERRORS[result.error]}</p>
          )}

          {decoded && (
            <>
              <p
                class={`mt-2 font-semibold ${decoded.checkCharValid ? 'text-success-text' : 'text-error-text'}`}
              >
                {decoded.checkCharValid
                  ? '✓ Carattere di controllo corretto'
                  : `✗ Il carattere di controllo non torna: l’ultimo carattere dovrebbe essere ${decoded.expectedCheckChar}.`}
              </p>
              <div class="mt-4">
                <DecodedDetails decoded={decoded} lookup={lookup} />
              </div>
              <div class="mt-6 border-t border-border pt-5">
                <CFBreakdown
                  code={decoded.code}
                  explanations={decodedExplanations(decoded, lookup)}
                />
              </div>
              <details class="no-print mt-5 rounded-input border border-border px-4 py-3">
                <summary class="cursor-pointer font-semibold">Varianti per omocodia</summary>
                <p class="mt-2 text-sm text-muted">
                  Se due persone hanno lo stesso codice, l’Agenzia delle Entrate sostituisce le
                  cifre con lettere, partendo da destra. Queste sono le 7 varianti possibili di
                  questo codice, nell’ordine in cui vengono assegnate.
                </p>
                <ol class="mt-2 list-decimal space-y-1 pl-6 font-mono tracking-[0.06em]">
                  {omocodiaVariants(decoded.code).map((v) => (
                    <li key={v} class={v === decoded.code ? 'font-semibold text-primary' : ''}>
                      {v}
                    </li>
                  ))}
                </ol>
              </details>
            </>
          )}

          {code.length === 16 && (!decoded || !decoded.checkCharValid) && (
            <div class="no-print mt-6 border-t border-border pt-5">
              <Corrections original={code} corrections={corrections} onApply={setInput} />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
