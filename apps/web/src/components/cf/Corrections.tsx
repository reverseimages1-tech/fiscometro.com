import type { Correction } from '@fiscometro/calc-core';
import { buttonClass, cx } from '../../lib/ui';

interface Props {
  original: string;
  corrections: Correction[];
  onApply: (code: string) => void;
}

const KIND: Record<Correction['kind'], string> = {
  controllo: 'Ultimo carattere corretto',
  scambio: 'Due caratteri invertiti',
  sostituzione: 'Un carattere diverso',
};

/** Correttore codice fiscale (spec §17 #1): valid codes one typo away, changed characters highlighted. */
export function Corrections({ original, corrections, onApply }: Props) {
  if (!corrections.length) {
    return (
      <p class="text-sm text-muted">
        Nessuna correzione semplice trovata: controlla il codice carattere per carattere sulla
        tessera sanitaria.
      </p>
    );
  }
  return (
    <div>
      <h3 class="text-base">Forse intendevi…</h3>
      <ul class="mt-2 space-y-2">
        {corrections.map((c) => (
          <li
            key={c.code}
            class="flex flex-wrap items-center justify-between gap-2 rounded-input border border-border bg-bg px-3 py-2"
          >
            <span>
              <span class="font-mono text-lg tracking-[0.06em]" aria-label={c.code}>
                {[...c.code].map((ch, i) => (
                  <span
                    key={i}
                    class={cx(c.positions.includes(i) && 'rounded bg-accent px-0.5 text-[#0f172a]')}
                  >
                    {ch}
                  </span>
                ))}
              </span>
              <span class="block text-xs text-muted">
                {KIND[c.kind]} (posizione {c.positions.map((p) => p + 1).join(' e ')}, era «
                {c.positions.map((p) => original[p]).join('')}»)
              </span>
            </span>
            <button
              type="button"
              class={buttonClass('secondary', 'sm')}
              onClick={() => onApply(c.code)}
            >
              Usa questo
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
