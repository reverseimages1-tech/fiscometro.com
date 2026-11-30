import { useCallback, useState } from 'preact/hooks';
import { createSearchIndex, type DateParts } from '@fiscometro/calc-core';
import { Button } from '../components/ui/Button';
import { TextInput } from '../components/ui/TextInput';
import { DateInput } from '../components/ui/DateInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { Combobox, type ComboboxOption } from '../components/ui/Combobox';
import { ResultCard } from '../components/ui/ResultCard';
import { CFBreakdown } from '../components/ui/CFBreakdown';
import { CopyIcon } from '../components/ui/icons';

// Demo data for the component preview only. Real comuni come from packages/data (Sprint 2).
const DEMO_COMUNI: ComboboxOption[] = [
  { id: 'H501', label: 'Roma', detail: 'RM · H501' },
  { id: 'F205', label: 'Milano', detail: 'MI · F205' },
  { id: 'F839', label: 'Napoli', detail: 'NA · F839' },
  { id: 'L219', label: 'Torino', detail: 'TO · L219' },
  { id: 'D704', label: 'Forlì', detail: 'FC · D704' },
];
const comuniIndex = createSearchIndex(DEMO_COMUNI, (c) => c.label);

// Fake example person (Mario Rossi, 10/12/1985, Roma): check character computed per DM 23/12/1976.
const DEMO_CF = 'RSSMRA85T10H501O';

type Sesso = 'M' | 'F';

const section = 'rounded-card border border-border bg-surface p-5 shadow-card sm:p-6';

export default function ComponentsPlayground() {
  const [cognome, setCognome] = useState('');
  const [date, setDate] = useState('');
  const [parsedDate, setParsedDate] = useState<DateParts | null>(null);
  const [sesso, setSesso] = useState<Sesso | null>(null);
  const [comune, setComune] = useState<ComboboxOption | null>(null);
  const [showResult, setShowResult] = useState(false);

  const today = new Date();
  const max = { year: today.getFullYear(), month: today.getMonth() + 1, day: today.getDate() };
  const search = useCallback((q: string) => comuniIndex.search(q, 8), []);
  const cognomeError =
    cognome && /[^\p{L}\s'’-]/u.test(cognome) ? 'Usa solo lettere, spazi e apostrofi.' : undefined;

  return (
    <div class="space-y-8">
      <section class={section} aria-labelledby="pg-buttons">
        <h2 id="pg-buttons">Button</h2>
        <div class="mt-4 flex flex-wrap gap-3">
          <Button>Primario</Button>
          <Button variant="secondary">Secondario</Button>
          <Button variant="ghost">Ghost</Button>
          <Button disabled>Disattivato</Button>
          <Button variant="secondary" size="sm">
            <CopyIcon class="size-4" /> Piccolo
          </Button>
        </div>
      </section>

      <section class={section} aria-labelledby="pg-inputs">
        <h2 id="pg-inputs">Campi</h2>
        <div class="mt-4 grid gap-x-6 gap-y-2 sm:grid-cols-2">
          <TextInput
            label="Cognome"
            value={cognome}
            onValueChange={setCognome}
            error={cognomeError}
            hint="Prova a scrivere un numero per vedere l’errore."
            autoComplete="family-name"
            autoCapitalize="words"
          />
          <DateInput
            label="Data di nascita"
            value={date}
            onValueChange={setDate}
            onDateChange={setParsedDate}
            max={max}
            maxMessage="La data di nascita non può essere nel futuro."
            autoComplete="bday"
          />
          <SegmentedControl
            legend="Sesso"
            options={[
              { value: 'M', label: 'Maschio' },
              { value: 'F', label: 'Femmina' },
            ]}
            value={sesso}
            onValueChange={setSesso}
          />
          <Combobox
            label="Comune di nascita"
            placeholder="Es. Roma"
            hint="Dati di esempio: Roma, Milano, Napoli, Torino, Forlì."
            search={search}
            value={comune}
            onSelect={setComune}
          />
        </div>
        <p class="mt-2 text-sm text-muted" aria-live="polite">
          Stato: data {parsedDate ? 'valida' : 'non valida'} · sesso {sesso ?? '–'} · comune{' '}
          {comune ? `${comune.label} (${comune.id})` : '–'}
        </p>
      </section>

      <section class="space-y-4" aria-labelledby="pg-result">
        <h2 id="pg-result">ResultCard + CFBreakdown</h2>
        <Button variant="secondary" onClick={() => setShowResult((v) => !v)}>
          {showResult ? 'Mostra il segnaposto' : 'Prova con un esempio'}
        </Button>
        <ResultCard
          label="Il tuo codice fiscale"
          value={showResult ? DEMO_CF : null}
          placeholder="RSS MRA __ _ __ ____ _"
          shareTitle="Codice fiscale calcolato con Fiscometro"
          explainOpen
        >
          <CFBreakdown code={showResult ? DEMO_CF : 'RSSMRA'} animate={showResult} />
        </ResultCard>
      </section>
    </div>
  );
}
