import { useEffect, useId, useMemo, useState } from 'preact/hooks';
import { cx, inputClass } from '../../lib/ui';
import { Field, describedBy } from './Field';

export interface ComboboxOption {
  id: string;
  label: string;
  /** Secondary text, e.g. "RM · H501". */
  detail?: string;
  /** Small badge, e.g. "soppresso". */
  badge?: string;
}

export interface ComboboxProps {
  label: string;
  /** Returns matching options for the typed text (fuzzy search lives in calc-core). */
  search: (query: string) => ComboboxOption[];
  value: ComboboxOption | null;
  onSelect: (option: ComboboxOption | null) => void;
  id?: string;
  hint?: string;
  error?: string | undefined;
  placeholder?: string;
  emptyText?: string;
}

/**
 * Autocomplete following the ARIA 1.2 combobox pattern: ↑ ↓ to move, Enter to choose,
 * Escape to close. Base for ComuneCombobox (Sprint 3).
 */
export function Combobox(props: ComboboxProps) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const listId = `${id}-list`;
  const { value, onSelect, search, error } = props;

  const [query, setQuery] = useState(value?.label ?? '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const options = useMemo(() => (query.trim() ? search(query) : []), [query, search]);
  const expanded = open && query.trim().length > 0;
  const activeOption = expanded ? options[active] : undefined;

  useEffect(() => {
    setQuery(value?.label ?? '');
  }, [value?.id]);

  useEffect(() => {
    if (activeOption) {
      document.getElementById(`${id}-opt-${activeOption.id}`)?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeOption?.id]);

  function choose(option: ComboboxOption) {
    onSelect(option);
    setQuery(option.label);
    setOpen(false);
  }

  function onKeyDown(e: KeyboardEvent) {
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        if (!open) setOpen(true);
        else setActive((i) => Math.min(i + 1, options.length - 1));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case 'Enter':
        if (expanded && activeOption) {
          e.preventDefault();
          choose(activeOption);
        }
        break;
      case 'Escape':
        if (expanded) {
          e.preventDefault();
          setOpen(false);
        }
        break;
    }
  }

  return (
    <Field id={id} label={props.label} hint={props.hint} error={error}>
      <div class="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          autoCapitalize="words"
          spellcheck={false}
          class={inputClass}
          placeholder={props.placeholder}
          value={query}
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={activeOption ? `${id}-opt-${activeOption.id}` : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(id, props.hint, error)}
          onInput={(e) => {
            setQuery(e.currentTarget.value);
            setOpen(true);
            setActive(0);
            if (value) onSelect(null);
          }}
          onKeyDown={onKeyDown}
          onBlur={() => setOpen(false)}
        />
        <ul
          id={listId}
          role="listbox"
          aria-label={props.label}
          hidden={!expanded}
          class="absolute inset-x-0 top-full z-30 mt-1 max-h-72 overflow-auto rounded-input border border-border bg-surface p-1 shadow-card"
        >
          {options.length === 0 ? (
            <li class="px-3 py-2.5 text-sm text-muted" role="presentation">
              {props.emptyText ?? 'Nessun risultato'}
            </li>
          ) : (
            options.map((option, i) => (
              <li
                key={option.id}
                id={`${id}-opt-${option.id}`}
                role="option"
                aria-selected={i === active}
                class={cx(
                  'flex cursor-pointer items-center justify-between gap-3 rounded-[7px] px-3 py-2.5',
                  i === active ? 'bg-primary/10' : '',
                )}
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus in the input
                  choose(option);
                }}
                onMouseMove={() => setActive(i)}
              >
                <span class="font-medium text-ink">
                  {option.label}
                  {option.badge && (
                    <span class="ml-2 rounded-full border border-warning px-2 py-px text-xs font-semibold text-warning-text">
                      {option.badge}
                    </span>
                  )}
                </span>
                {option.detail && (
                  <span class="shrink-0 font-mono text-sm text-muted">{option.detail}</span>
                )}
              </li>
            ))
          )}
        </ul>
        <span class="sr-only" aria-live="polite">
          {expanded
            ? options.length === 1
              ? '1 risultato disponibile'
              : `${options.length} risultati disponibili`
            : ''}
        </span>
      </div>
    </Field>
  );
}
