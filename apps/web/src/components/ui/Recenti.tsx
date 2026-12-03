import type { RecentCf } from '../../lib/recenti';
import { buttonClass } from '../../lib/ui';

interface RecentiProps {
  items: RecentCf[];
  onSelect: (item: RecentCf) => void;
  onClear: () => void;
}

/** Last calculations, saved only on this device (spec §6 #9). */
export function Recenti({ items, onSelect, onClear }: RecentiProps) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="recenti-title" class="no-print mt-6">
      <div class="flex items-center justify-between gap-3">
        <h2 id="recenti-title" class="text-base md:text-lg">
          Recenti
        </h2>
        <button type="button" class={buttonClass('ghost', 'sm')} onClick={onClear}>
          Cancella
        </button>
      </div>
      <p class="text-sm text-muted">Salvati solo su questo dispositivo, mai sui nostri server.</p>
      <ul class="mt-2 divide-y divide-border rounded-input border border-border bg-surface">
        {items.map((item) => (
          <li key={item.code}>
            <button
              type="button"
              class="flex w-full flex-wrap items-center justify-between gap-x-3 px-3 py-2.5 text-left hover:bg-primary/10"
              onClick={() => onSelect(item)}
            >
              <span class="text-sm text-ink">
                {item.cognome} {item.nome}
              </span>
              <span class="font-mono text-sm tracking-[0.06em] text-muted">{item.code}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
