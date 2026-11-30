/** Joins truthy class names. */
export function cx(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(' ');
}

export type ButtonVariant = 'primary' | 'secondary' | 'ghost';
export type ButtonSize = 'md' | 'sm';

/** Shared button classes for Preact and Astro. md = 48px tap target (spec §4). */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md'): string {
  return cx(
    'inline-flex items-center justify-center gap-2 rounded-input font-semibold no-underline transition-colors',
    'disabled:cursor-not-allowed disabled:opacity-50',
    size === 'md' ? 'h-12 px-5 text-[15px]' : 'h-9 px-3 text-sm',
    variant === 'primary' &&
      'bg-primary text-on-primary hover:bg-primary-hover hover:text-on-primary disabled:hover:bg-primary',
    variant === 'secondary' &&
      'border border-border-strong bg-surface text-ink hover:border-primary hover:text-primary',
    variant === 'ghost' && 'text-primary hover:bg-primary/10 hover:text-primary-hover',
  );
}

/** Shared text input classes (label always above, never floating). */
export const inputClass = cx(
  'h-12 w-full rounded-input border border-border-strong bg-surface px-3.5 text-base text-ink',
  'placeholder:text-muted',
  'aria-[invalid=true]:border-error aria-[invalid=true]:outline-error',
);

export const labelClass = 'text-sm font-semibold text-ink md:text-[15px]';
