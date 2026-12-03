import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'preact/hooks';
import type { DateParts, Place, PlaceLookup } from '@fiscometro/calc-core';
import { Combobox, type ComboboxOption } from './Combobox';

export interface ComuneComboboxProps {
  lookup: PlaceLookup | null;
  /** Called on focus so the list starts loading at once. */
  onNeedData: () => void;
  loadFailed?: boolean;
  value: Place | null;
  onSelect: (place: Place | null) => void;
  estero: boolean;
  onEsteroChange: (estero: boolean) => void;
  /** Birth date: places valid on that date come first; ceased ones are marked. */
  date: DateParts | null;
  labelComune?: string;
  labelEstero?: string;
  error?: string | undefined;
}

const keyOf = (p: Place) => `${p.code}|${p.validFrom}`;

function toOption(place: Place, validAtDate: boolean): ComboboxOption {
  const ceased = place.validTo !== null;
  const option: ComboboxOption = {
    id: keyOf(place),
    label: place.name,
    detail: place.kind === 'comune' ? `${place.prov} · ${place.code}` : place.code,
  };
  if (ceased) option.badge = place.kind === 'comune' ? 'soppresso' : 'non più esistente';
  else if (!validAtDate) option.badge = 'non valido alla data';
  return option;
}

/**
 * Comune or foreign state of birth (spec §4, §6 #4–5): fuzzy, accent-insensitive search,
 * provincia shown, soppressi comuni marked, "Nato all'estero?" switch.
 */
export function ComuneCombobox(props: ComuneComboboxProps) {
  const { lookup, value, onSelect, estero, date } = props;
  const switchId = useId();
  const places = useRef(new Map<string, Place>());

  const search = useCallback(
    (query: string): ComboboxOption[] => {
      if (!lookup) return [];
      const results = lookup.search(query, {
        kind: estero ? 'estero' : 'comune',
        limit: 8,
        ...(date ? { date } : {}),
      });
      return results.map(({ place, validAtDate }) => {
        places.current.set(keyOf(place), place);
        return toOption(place, validAtDate);
      });
    },
    [lookup, estero, date],
  );

  const selected = useMemo(() => {
    if (!value) return null;
    places.current.set(keyOf(value), value);
    return toOption(value, true);
  }, [value]);

  // Build the search index once the user reaches this field, before the first keystroke
  // (not at page load: that would block the main thread for nothing on pages left unused).
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused || !lookup) return;
    const t = setTimeout(() => lookup.prepareSearch(estero ? 'estero' : 'comune'), 0);
    return () => clearTimeout(t);
  }, [focused, lookup, estero]);

  return (
    <div
      class="flex flex-col gap-2"
      onFocusCapture={() => {
        setFocused(true);
        props.onNeedData();
      }}
    >
      <label class="inline-flex w-fit cursor-pointer items-center gap-3 text-sm font-semibold text-ink md:text-[15px]">
        <input
          id={switchId}
          type="checkbox"
          role="switch"
          class="peer sr-only"
          checked={estero}
          onChange={(e) => {
            props.onEsteroChange(e.currentTarget.checked);
            onSelect(null);
          }}
        />
        <span
          aria-hidden="true"
          class="relative h-6 w-11 shrink-0 rounded-full border border-border-strong bg-bg transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary after:absolute after:top-0.5 after:left-0.5 after:size-4.5 after:rounded-full after:bg-border-strong after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:bg-on-primary"
        />
        Nato all’estero?
      </label>
      <Combobox
        key={estero ? 'estero' : 'comune'}
        label={
          estero
            ? (props.labelEstero ?? 'Stato estero di nascita')
            : (props.labelComune ?? 'Comune di nascita')
        }
        placeholder={estero ? 'Es. Romania' : 'Es. Roma'}
        hint={
          props.loadFailed
            ? 'Impossibile caricare l’elenco. Controlla la connessione e riprova.'
            : estero
              ? 'Cerca lo Stato di nascita, anche se oggi non esiste più.'
              : 'Scrivi il nome del comune: accenti e maiuscole non contano.'
        }
        error={props.error}
        search={search}
        value={selected}
        onSelect={(option) => onSelect(option ? (places.current.get(option.id) ?? null) : null)}
        emptyText={lookup ? 'Nessun risultato' : 'Caricamento dell’elenco…'}
      />
    </div>
  );
}
