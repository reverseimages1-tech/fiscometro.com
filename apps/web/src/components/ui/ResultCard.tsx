import type { ComponentChildren } from 'preact';
import { useEffect, useId, useState } from 'preact/hooks';
import { buttonClass, cx } from '../../lib/ui';
import { CopyIcon, InfoIcon, ShareIcon } from './icons';
import { useToast } from './Toast';

export interface ResultCardProps {
  label: string;
  /** null while inputs are incomplete: the placeholder is shown instead. */
  value: string | null;
  placeholder: string;
  /** Monospace result (codice fiscale, amounts). */
  mono?: boolean;
  /** Title for the native share sheet. */
  shareTitle?: string;
  /** Breakdown shown by the "Spiega" button. */
  children?: ComponentChildren;
  /** Open the breakdown by default. */
  explainOpen?: boolean;
}

/**
 * Big result + Copia / Condividi / Spiega (spec §4, §6 #8).
 * Sharing sends the page URL only; user data never goes in a URL.
 */
export function ResultCard({
  label,
  value,
  placeholder,
  mono = true,
  shareTitle,
  children,
  explainOpen = false,
}: ResultCardProps) {
  const id = useId();
  const toast = useToast();
  const [canShare, setCanShare] = useState(false);
  const [explain, setExplain] = useState(explainOpen);

  useEffect(() => setCanShare(typeof navigator.share === 'function'), []);

  async function copy() {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      toast.show('Copiato!');
    } catch {
      toast.show('Copia non riuscita');
    }
  }

  async function share() {
    if (!value) return;
    try {
      await navigator.share({
        title: shareTitle ?? document.title,
        text: value,
        url: `${location.origin}${location.pathname}`,
      });
    } catch {
      // User closed the share sheet: nothing to do.
    }
  }

  return (
    <section
      aria-labelledby={`${id}-label`}
      class="rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
    >
      <h2 id={`${id}-label`} class="text-sm font-semibold text-muted md:text-[15px]">
        {label}
      </h2>
      <output
        aria-live="polite"
        class={cx(
          'mt-2 block text-2xl font-semibold break-all md:text-[32px]',
          mono && 'font-mono tracking-[0.06em] tabular-nums',
          value ? 'text-ink' : 'text-muted',
        )}
      >
        {value ?? placeholder}
      </output>

      <div class="mt-4 flex flex-wrap gap-2">
        <button type="button" class={buttonClass('primary')} onClick={copy} disabled={!value}>
          <CopyIcon /> Copia
        </button>
        {canShare && (
          <button type="button" class={buttonClass('secondary')} onClick={share} disabled={!value}>
            <ShareIcon /> Condividi
          </button>
        )}
        {children && (
          <button
            type="button"
            class={buttonClass('ghost')}
            aria-expanded={explain}
            aria-controls={`${id}-explain`}
            onClick={() => setExplain((v) => !v)}
          >
            <InfoIcon /> Spiega
          </button>
        )}
      </div>

      {children && (
        <div id={`${id}-explain`} hidden={!explain} class="mt-5 border-t border-border pt-5">
          {children}
        </div>
      )}
      {toast.node}
    </section>
  );
}
