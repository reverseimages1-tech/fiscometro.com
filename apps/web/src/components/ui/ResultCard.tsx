import type { ComponentChildren } from 'preact';
import { useEffect, useId, useRef, useState } from 'preact/hooks';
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
  /** Extra buttons (e.g. download image, print). */
  actions?: ComponentChildren;
  /** Content under the buttons, always visible (notes). */
  footer?: ComponentChildren;
  /** Mobile: a small bar with the result + Copia when the card scrolls out of view (spec §5). */
  stickyOnMobile?: boolean;
  /** Called after a successful copy (e.g. to save the calculation in "Recenti"). */
  onCopy?: () => void;
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Fallback for browsers or in-app webviews that block the Clipboard API. */
function copyWithSelection(text: string): boolean {
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand('copy');
  } catch {
    return false;
  } finally {
    area.remove();
  }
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
  actions,
  footer,
  stickyOnMobile = false,
  onCopy,
}: ResultCardProps) {
  const id = useId();
  const toast = useToast();
  const ref = useRef<HTMLElement>(null);
  const [canShare, setCanShare] = useState(false);
  const [explain, setExplain] = useState(explainOpen);
  const [offscreen, setOffscreen] = useState(false);

  useEffect(() => setCanShare(typeof navigator.share === 'function'), []);

  useEffect(() => {
    if (!stickyOnMobile || !ref.current || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setOffscreen(!entry?.isIntersecting), {
      threshold: 0,
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [stickyOnMobile]);

  async function copy() {
    if (!value) return;
    if ((await writeClipboard(value)) || copyWithSelection(value)) {
      toast.show('Copiato!');
      onCopy?.();
    } else {
      toast.show('Copia non riuscita: seleziona il codice e copialo a mano');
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
      ref={ref}
      aria-labelledby={`${id}-label`}
      class="print-result rounded-card border border-border bg-surface p-5 shadow-card sm:p-6"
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

      <div class="no-print mt-4 flex flex-wrap gap-2">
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
        {actions}
      </div>

      {children && (
        <div id={`${id}-explain`} hidden={!explain} class="mt-5 border-t border-border pt-5">
          {children}
        </div>
      )}
      {footer}

      {stickyOnMobile && value && offscreen && (
        <div class="no-print fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-3 border-t border-border bg-surface px-4 py-3 shadow-card md:hidden">
          <span
            class={cx(
              'min-w-0 truncate text-lg font-semibold',
              mono && 'font-mono tracking-[0.06em]',
            )}
          >
            {value}
          </span>
          <button type="button" class={buttonClass('primary', 'sm')} onClick={copy}>
            <CopyIcon class="size-4" /> Copia
          </button>
        </div>
      )}
      {toast.node}
    </section>
  );
}
