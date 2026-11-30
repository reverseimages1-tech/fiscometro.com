import { useId } from 'preact/hooks';
import { labelClass } from '../../lib/ui';

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  legend: string;
  options: SegmentedOption<T>[];
  value: T | null;
  onValueChange: (value: T) => void;
  name?: string;
}

/**
 * Native radio group styled as a segmented control (e.g. Sesso: Maschio / Femmina).
 * Arrow keys and screen readers work out of the box.
 */
export function SegmentedControl<T extends string>({
  legend,
  options,
  value,
  onValueChange,
  name,
}: SegmentedControlProps<T>) {
  const autoName = useId();
  const groupName = name ?? autoName;

  return (
    <fieldset class="flex flex-col gap-1.5">
      <legend class={`${labelClass} mb-1.5`}>{legend}</legend>
      <div class="inline-flex w-full rounded-input border border-border-strong bg-bg p-1 sm:w-auto">
        {options.map((option) => (
          <label key={option.value} class="relative flex-1 sm:flex-none">
            <input
              type="radio"
              class="peer sr-only"
              name={groupName}
              value={option.value}
              checked={value === option.value}
              onChange={() => onValueChange(option.value)}
            />
            <span class="flex h-10 cursor-pointer items-center justify-center rounded-[7px] px-5 text-[15px] font-medium text-muted transition-colors select-none peer-checked:bg-surface peer-checked:font-semibold peer-checked:text-primary peer-checked:shadow-card peer-focus-visible:outline-3 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-primary hover:text-ink">
              {option.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
