import type { ComponentChildren } from 'preact';
import { labelClass } from '../../lib/ui';

export interface FieldProps {
  id: string;
  label: string;
  hint?: string | undefined;
  error?: string | undefined;
  children: ComponentChildren;
}

/** ids for aria-describedby, matching the elements Field renders. */
export function describedBy(id: string, hint?: string, error?: string): string | undefined {
  const ids = [hint && !error ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean);
  return ids.length ? ids.join(' ') : undefined;
}

/**
 * Label above, control, then hint or inline error. The error line keeps its height
 * so messages never shift the layout (CLS).
 */
export function Field({ id, label, hint, error, children }: FieldProps) {
  return (
    <div class="flex flex-col gap-1.5">
      <label for={id} class={labelClass}>
        {label}
      </label>
      {children}
      <div class="min-h-5 text-sm leading-5">
        {error ? (
          <p id={`${id}-error`} class="text-error-text">
            {error}
          </p>
        ) : hint ? (
          <p id={`${id}-hint`} class="text-muted">
            {hint}
          </p>
        ) : null}
      </div>
    </div>
  );
}
