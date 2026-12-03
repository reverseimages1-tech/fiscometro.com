import { useEffect, useMemo, useState } from 'preact/hooks';
import {
  computeCodiceFiscale,
  dateCode,
  explainCodiceFiscale,
  formatItalianDate,
  MONTH_CODES,
  nameCode,
  normalizeNamePart,
  parseItalianDate,
  surnameCode,
  toIsoDate,
  type DateParts,
  type Place,
  type Sesso,
} from '@fiscometro/calc-core';
import { TextInput } from '../components/ui/TextInput';
import { DateInput } from '../components/ui/DateInput';
import { SegmentedControl } from '../components/ui/SegmentedControl';
import { ComuneCombobox } from '../components/ui/ComuneCombobox';
import { ResultCard } from '../components/ui/ResultCard';
import { CFBreakdown } from '../components/ui/CFBreakdown';
import { Recenti } from '../components/ui/Recenti';
import { buttonClass } from '../lib/ui';
import { placeLabel } from '../lib/places-client';
import { today, usePlaces } from '../lib/use-places';
import { clearRecenti, readRecenti, saveRecente, type RecentCf } from '../lib/recenti';
import { downloadCfImage } from '../lib/cf-image';

export interface NextLink {
  label: string;
  href: string;
}

interface Props {
  placesUrl: string;
  mode?: 'standard' | 'estero' | 'neonato';
  /** "Next step" links shown under the result (only live tools). */
  nextLinks?: NextLink[];
}

const EXAMPLE = {
  cognome: 'Rossi',
  nome: 'Mario',
  sesso: 'M' as Sesso,
  data: '10/12/1985',
  place: 'H501',
};

function nameError(value: string): string | undefined {
  return value.trim() && !normalizeNamePart(value) ? 'Inserisci almeno una lettera.' : undefined;
}

function validOn(place: Place, date: DateParts): boolean {
  const iso = toIsoDate(date);
  return place.validFrom <= iso && (place.validTo === null || iso <= place.validTo);
}

/** Codice fiscale calculator: live result while typing, no "Calcola" button (spec §6 #1). */
export default function CodiceFiscaleCalcolo({
  placesUrl,
  mode = 'standard',
  nextLinks = [],
}: Props) {
  const { lookup, failed, ensure } = usePlaces(placesUrl);
  const [cognome, setCognome] = useState('');
  const [nome, setNome] = useState('');
  const [sesso, setSesso] = useState<Sesso | null>(null);
  const [dateRaw, setDateRaw] = useState('');
  const [date, setDate] = useState<DateParts | null>(null);
  const [estero, setEstero] = useState(mode === 'estero');
  const [place, setPlace] = useState<Place | null>(null);
  const [recenti, setRecenti] = useState<RecentCf[]>([]);
  const [pendingFill, setPendingFill] = useState<RecentCf | null>(null);
  const now = useMemo(today, []);

  useEffect(() => setRecenti(readRecenti()), []);

  const result = useMemo(() => {
    if (!sesso || !date || !place) return null;
    const r = computeCodiceFiscale(
      { cognome, nome, sesso, dataNascita: date, codiceLuogo: place.code },
      now,
    );
    return r.ok ? r : null;
  }, [cognome, nome, sesso, date, place, now]);

  // Partial code while typing: "RSS MRA __ _ __ ____ _" (spec §6 #1).
  const partial = useMemo(() => {
    const s = normalizeNamePart(cognome) ? surnameCode(cognome) : '___';
    const n = normalizeNamePart(nome) ? nameCode(nome) : '___';
    const d = date
      ? sesso
        ? dateCode(date, sesso)
        : `${String(date.year % 100).padStart(2, '0')}${MONTH_CODES[date.month - 1]}__`
      : '_____';
    const l = place?.code ?? '____';
    return `${s}${n}${d}${l}${result ? result.parts.controllo : '_'}`;
  }, [cognome, nome, sesso, date, place, result]);

  const grouped = `${partial.slice(0, 3)} ${partial.slice(3, 6)} ${partial.slice(6, 8)} ${partial[8]} ${partial.slice(9, 11)} ${partial.slice(11, 15)} ${partial[15]}`;

  const explanations = useMemo(
    () =>
      result && place && sesso && date
        ? explainCodiceFiscale(result.code, {
            cognome,
            nome,
            sesso,
            dataNascita: date,
            luogo: placeLabel(place),
          })
        : undefined,
    [result, place, sesso, date, cognome, nome],
  );

  const placeWarning =
    place && date && !validOn(place, date)
      ? `Alla data di nascita ${place.name} non aveva questo codice (valido dal ${formatItalianDate(parseIso(place.validFrom))}${place.validTo ? ` al ${formatItalianDate(parseIso(place.validTo))}` : ''}). Controlla il comune o la data.`
      : undefined;

  // Save in "Recenti" once the result has been stable for a moment.
  useEffect(() => {
    if (!result || !place || !sesso) return;
    const t = setTimeout(() => {
      setRecenti(
        saveRecente({
          code: result.code,
          cognome: cognome.trim(),
          nome: nome.trim(),
          sesso,
          data: dateRaw,
          placeCode: place.code,
          placeValidFrom: place.validFrom,
          estero: place.kind === 'estero',
        }),
      );
    }, 1500);
    return () => clearTimeout(t);
  }, [result?.code]);

  // Filling from an example or a recent item needs the place list.
  useEffect(() => {
    if (!pendingFill || !lookup) return;
    const parsed = parseItalianDate(pendingFill.data);
    const match = lookup.byCode(pendingFill.placeCode, parsed.ok ? parsed.date : undefined);
    setPlace(match?.place ?? null);
    setPendingFill(null);
  }, [pendingFill, lookup]);

  function fill(item: RecentCf) {
    setCognome(item.cognome);
    setNome(item.nome);
    setSesso(item.sesso);
    setDateRaw(item.data);
    const parsed = parseItalianDate(item.data);
    setDate(parsed.ok ? parsed.date : null);
    setEstero(item.estero);
    setPendingFill(item);
    ensure();
  }

  const empty = !cognome && !nome && !sesso && !dateRaw && !place;
  const neonato = mode === 'neonato';

  return (
    <div class="grid items-start gap-6 md:grid-cols-2">
      <form
        class="no-print flex flex-col gap-1 rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
        onSubmit={(e) => e.preventDefault()}
        aria-label="Dati per il calcolo del codice fiscale"
      >
        <TextInput
          label={neonato ? 'Cognome del bambino' : 'Cognome'}
          value={cognome}
          onValueChange={setCognome}
          error={nameError(cognome)}
          autoComplete={neonato ? 'off' : 'family-name'}
          autoCapitalize="words"
          spellcheck={false}
        />
        <TextInput
          label={neonato ? 'Nome del bambino' : 'Nome'}
          value={nome}
          onValueChange={setNome}
          error={nameError(nome)}
          hint="Con più nomi, scrivili tutti: per esempio Maria Grazia."
          autoComplete={neonato ? 'off' : 'given-name'}
          autoCapitalize="words"
          spellcheck={false}
        />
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
          autoComplete={neonato ? 'off' : 'bday'}
          {...(neonato
            ? { hint: `La data di nascita del bambino, per esempio 15/03/${now.year}.` }
            : {})}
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
          error={placeWarning}
        />
        {empty && (
          <button
            type="button"
            class={`${buttonClass('ghost', 'sm')} mt-2 self-start`}
            onClick={() =>
              fill({
                code: '',
                cognome: EXAMPLE.cognome,
                nome: EXAMPLE.nome,
                sesso: EXAMPLE.sesso,
                data: EXAMPLE.data,
                placeCode: EXAMPLE.place,
                placeValidFrom: '',
                estero: false,
              })
            }
          >
            Prova con un esempio (Mario Rossi, dati di fantasia)
          </button>
        )}
      </form>

      <div class="md:sticky md:top-20">
        <ResultCard
          label={neonato ? 'Codice fiscale del bambino' : 'Il tuo codice fiscale'}
          value={result?.code ?? null}
          placeholder={grouped}
          shareTitle="Codice fiscale calcolato con Fiscometro"
          explainOpen
          stickyOnMobile
          actions={
            result ? (
              <>
                <button
                  type="button"
                  class={buttonClass('ghost')}
                  onClick={() => downloadCfImage(result.code)}
                >
                  Scarica immagine
                </button>
                <button type="button" class={buttonClass('ghost')} onClick={() => window.print()}>
                  Stampa o salva PDF
                </button>
              </>
            ) : null
          }
          footer={
            result ? (
              <>
                <p class="mt-5 rounded-input border border-warning bg-bg p-3 text-sm text-ink">
                  <strong>Omocodia.</strong> Se due persone hanno lo stesso codice, l’Agenzia delle
                  Entrate sostituisce alcune cifre con lettere. Il codice ufficiale è quello sulla
                  tua tessera sanitaria.
                </p>
                {nextLinks.length > 0 && (
                  <p class="no-print mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    {nextLinks.map((link) => (
                      <a key={link.href} href={link.href}>
                        {link.label}
                      </a>
                    ))}
                  </p>
                )}
              </>
            ) : null
          }
        >
          <CFBreakdown
            code={partial}
            animate={Boolean(result)}
            {...(explanations ? { explanations } : {})}
          />
        </ResultCard>
        <Recenti
          items={recenti}
          onSelect={fill}
          onClear={() => {
            clearRecenti();
            setRecenti([]);
          }}
        />
      </div>
    </div>
  );
}

function parseIso(iso: string): DateParts {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return { year, month, day };
}
