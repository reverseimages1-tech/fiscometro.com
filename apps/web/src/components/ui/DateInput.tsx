import { useEffect, useId, useState } from 'preact/hooks';
import {
  compareDates,
  formatDateInput,
  formatItalianDate,
  parseItalianDate,
  type DateParseError,
  type DateParts,
} from '@fiscometro/calc-core';
import { inputClass } from '../../lib/ui';
import { Field, describedBy } from './Field';

const MESSAGES: Record<Exclude<DateParseError, 'empty'>, string> = {
  incomplete: 'Data incompleta: usa il formato gg/mm/aaaa.',
  'invalid-format': 'Formato non valido: usa gg/mm/aaaa.',
  'invalid-month': 'Il mese deve essere tra 01 e 12.',
  'invalid-day': 'Questo giorno non esiste nel mese indicato.',
};

export interface DateInputProps {
  label: string;
  /** Raw text as typed ("10/12/19"). */
  value: string;
  onValueChange: (value: string) => void;
  /** Called with the parsed date when valid and within min/max, otherwise null. */
  onDateChange?: (date: DateParts | null) => void;
  min?: DateParts;
  max?: DateParts;
  /** Message when the date is after `max` (e.g. "La data non può essere nel futuro."). */
  maxMessage?: string;
  minMessage?: string;
  id?: string;
  hint?: string;
  required?: boolean;
  autoComplete?: string;
}

function validate(
  value: string,
  props: DateInputProps,
): { date: DateParts | null; error?: string; complete: boolean } {
  const parsed = parseItalianDate(value);
  if (!parsed.ok) {
    if (parsed.error === 'empty') {
      return {
        date: null,
        complete: false,
        ...(props.required && { error: 'Inserisci una data.' }),
      };
    }
    return { date: null, error: MESSAGES[parsed.error], complete: parsed.error !== 'incomplete' };
  }
  const { date } = parsed;
  if (props.max && compareDates(date, props.max) > 0) {
    return {
      date: null,
      complete: true,
      error: props.maxMessage ?? `La data non può essere dopo il ${formatItalianDate(props.max)}.`,
    };
  }
  if (props.min && compareDates(date, props.min) < 0) {
    return {
      date: null,
      complete: true,
      error:
        props.minMessage ?? `La data non può essere prima del ${formatItalianDate(props.min)}.`,
    };
  }
  return { date, complete: true };
}

/**
 * Masked "gg/mm/aaaa" field (spec §4: faster than native date pickers on mobile).
 * Slashes are inserted while typing; errors appear once the date is complete or on blur.
 */
export function DateInput(props: DateInputProps) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const [touched, setTouched] = useState(false);
  const { value, onDateChange } = props;

  const result = validate(value, props);
  const showError = (touched || result.complete) && result.error ? result.error : undefined;
  const hint = props.hint ?? 'Formato gg/mm/aaaa, per esempio 10/12/1985.';
  const iso = result.date ? formatItalianDate(result.date) : null;

  // Notify only when the parsed date actually changes.
  useEffect(() => {
    onDateChange?.(result.date);
  }, [iso]);

  return (
    <Field id={id} label={props.label} hint={hint} error={showError}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete={props.autoComplete ?? 'off'}
        placeholder="gg/mm/aaaa"
        maxLength={10}
        required={props.required}
        class={`${inputClass} tabular-nums`}
        value={value}
        onInput={(e) => {
          const input = e.currentTarget;
          const deleting = (e as unknown as InputEvent).inputType?.startsWith('delete');
          // When deleting, keep what the user left; when typing, apply the mask.
          const next = deleting
            ? input.value.replace(/[^\d/]/g, '').slice(0, 10)
            : formatDateInput(input.value);
          if (input.value !== next) input.value = next;
          props.onValueChange(next);
        }}
        onBlur={() => setTouched(true)}
        aria-invalid={showError ? true : undefined}
        aria-describedby={describedBy(id, hint, showError)}
      />
    </Field>
  );
}
