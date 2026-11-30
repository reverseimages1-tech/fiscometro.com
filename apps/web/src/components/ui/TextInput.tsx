import { useId } from 'preact/hooks';
import { inputClass } from '../../lib/ui';
import { Field, describedBy } from './Field';

export interface TextInputProps {
  label: string;
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  name?: string;
  hint?: string | undefined;
  error?: string | undefined;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: 'text' | 'numeric' | 'decimal' | 'email' | 'tel' | 'search';
  maxLength?: number;
  required?: boolean;
  autoCapitalize?: 'off' | 'none' | 'on' | 'sentences' | 'words' | 'characters';
  spellcheck?: boolean;
  /** Monospace + uppercase look (codice fiscale input). */
  mono?: boolean;
  onBlur?: () => void;
}

/** Text field: label always above (never floating), inline error message (spec §4, §6 #6). */
export function TextInput(props: TextInputProps) {
  const autoId = useId();
  const id = props.id ?? autoId;
  const { error, hint } = props;

  return (
    <Field id={id} label={props.label} hint={hint} error={error}>
      <input
        id={id}
        name={props.name}
        type="text"
        class={props.mono ? `${inputClass} font-mono tracking-[0.06em] uppercase` : inputClass}
        value={props.value}
        onInput={(e) => props.onValueChange(e.currentTarget.value)}
        onBlur={props.onBlur}
        placeholder={props.placeholder}
        autoComplete={props.autoComplete}
        inputMode={props.inputMode}
        maxLength={props.maxLength}
        required={props.required}
        autoCapitalize={props.autoCapitalize}
        spellcheck={props.spellcheck}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
      />
    </Field>
  );
}
