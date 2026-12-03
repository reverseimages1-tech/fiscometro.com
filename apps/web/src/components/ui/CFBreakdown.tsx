import { useId, useState } from 'preact/hooks';
import { cx } from '../../lib/ui';

export type SegmentKey = 'cognome' | 'nome' | 'anno' | 'mese' | 'giorno' | 'comune' | 'controllo';

interface Segment {
  key: SegmentKey;
  label: string;
  start: number;
  end: number;
  color: string;
  /** Generic rule (DM 23/12/1976); tools pass a specific explanation instead. */
  rule: string;
}

export const CF_SEGMENTS: Segment[] = [
  {
    key: 'cognome',
    label: 'Cognome',
    start: 0,
    end: 3,
    color: 'bg-seg-cognome',
    rule: '3 lettere dal cognome: le consonanti in ordine, poi le vocali; se non bastano si aggiunge X.',
  },
  {
    key: 'nome',
    label: 'Nome',
    start: 3,
    end: 6,
    color: 'bg-seg-nome',
    rule: '3 lettere dal nome: con 4 o più consonanti si prendono la 1ª, la 3ª e la 4ª; altrimenti si procede come per il cognome.',
  },
  {
    key: 'anno',
    label: 'Anno',
    start: 6,
    end: 8,
    color: 'bg-seg-anno',
    rule: 'Le ultime due cifre dell’anno di nascita.',
  },
  {
    key: 'mese',
    label: 'Mese',
    start: 8,
    end: 9,
    color: 'bg-seg-mese',
    rule: 'Una lettera per il mese: A gennaio, B febbraio, C marzo, D aprile, E maggio, H giugno, L luglio, M agosto, P settembre, R ottobre, S novembre, T dicembre.',
  },
  {
    key: 'giorno',
    label: 'Giorno e sesso',
    start: 9,
    end: 11,
    color: 'bg-seg-giorno',
    rule: 'Il giorno di nascita; per le donne si aggiunge 40 (quindi da 41 a 71).',
  },
  {
    key: 'comune',
    label: 'Comune',
    start: 11,
    end: 15,
    color: 'bg-seg-comune',
    rule: 'Il codice catastale del comune di nascita, oppure il codice dello Stato estero (inizia con Z).',
  },
  {
    key: 'controllo',
    label: 'Controllo',
    start: 15,
    end: 16,
    color: 'bg-seg-controllo',
    rule: 'Il carattere di controllo, calcolato dagli altri 15: serve a scoprire gli errori di battitura.',
  },
];

/** Delay between segments when the result appears (spec §6 #2; off with reduced motion). */
const STAGGER_MS = 150;

export interface CFBreakdownProps {
  /** 16 characters; missing ones may be "_" or absent. */
  code: string;
  /** Specific explanation per segment ("MRA = consonanti del nome: M, R + vocale A"). */
  explanations?: Partial<Record<SegmentKey, string>>;
  animate?: boolean;
}

/** 16 colour-coded boxes in 7 segments; tap a segment to see where it comes from. */
export function CFBreakdown({ code, explanations = {}, animate = true }: CFBreakdownProps) {
  const id = useId();
  const [selected, setSelected] = useState<SegmentKey | null>(null);
  const chars = code.toUpperCase().padEnd(16, '_').slice(0, 16);
  const current = CF_SEGMENTS.find((s) => s.key === selected);

  return (
    <div>
      <div key={animate ? chars : undefined} class="flex flex-wrap gap-x-2 gap-y-3">
        {CF_SEGMENTS.map((segment, si) => {
          const isSelected = selected === segment.key;
          return (
            <button
              key={segment.key}
              type="button"
              class="group flex flex-col items-start gap-1 rounded-input text-left"
              aria-expanded={isSelected}
              aria-controls={`${id}-explanation`}
              onClick={() => setSelected(isSelected ? null : segment.key)}
            >
              <span class="flex gap-0.5">
                {[...chars.slice(segment.start, segment.end)].map((ch, ci) => (
                  <span
                    key={ci}
                    class={cx(
                      'flex h-10 w-7 items-center justify-center rounded-md font-mono text-lg font-semibold text-ink sm:h-11 sm:w-8 sm:text-xl',
                      segment.color,
                      animate && 'animate-cf-slot',
                      isSelected && 'ring-2 ring-primary ring-offset-2 ring-offset-surface',
                    )}
                    style={animate ? { animationDelay: `${si * STAGGER_MS}ms` } : undefined}
                  >
                    {ch === '_' ? '' : ch}
                  </span>
                ))}
              </span>
              {/* Accessible name = visible text ("RSS Cognome"), WCAG 2.5.3 */}
              <span class="sr-only"> </span>
              <span class="text-xs font-medium text-muted group-hover:text-ink">
                {segment.label}
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={`${id}-explanation`}
        aria-live="polite"
        class={cx('mt-4 rounded-input p-3 text-sm text-ink', current ? current.color : 'bg-bg')}
      >
        {current ? (
          <p>
            {/* Specific explanations already start with the characters ("55: …"). */}
            {explanations[current.key] ? (
              <>
                <strong>{current.label}.</strong> {explanations[current.key]}
              </>
            ) : (
              <>
                <strong>
                  {current.label} ({chars.slice(current.start, current.end).replaceAll('_', '·')}):
                </strong>{' '}
                {current.rule}
              </>
            )}
          </p>
        ) : (
          <p class="text-muted">Tocca un gruppo di caratteri per vedere da dove viene.</p>
        )}
      </div>
    </div>
  );
}
