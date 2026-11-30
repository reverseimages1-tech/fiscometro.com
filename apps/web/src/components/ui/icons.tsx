// Small inline icons (no icon library, spec §2 performance budget).
const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  'stroke-width': 2,
  'stroke-linecap': 'round',
  'stroke-linejoin': 'round',
  'aria-hidden': true,
} as const;

export function CopyIcon({ class: c = 'size-5' }: { class?: string }) {
  return (
    <svg {...base} class={c}>
      <rect x="9" y="9" width="12" height="12" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  );
}

export function ShareIcon({ class: c = 'size-5' }: { class?: string }) {
  return (
    <svg {...base} class={c}>
      <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" />
    </svg>
  );
}

export function InfoIcon({ class: c = 'size-5' }: { class?: string }) {
  return (
    <svg {...base} class={c}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}

export function SearchIcon({ class: c = 'size-5' }: { class?: string }) {
  return (
    <svg {...base} class={c}>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.5-3.5" />
    </svg>
  );
}

export function ChevronIcon({ class: c = 'size-4' }: { class?: string }) {
  return (
    <svg {...base} class={c}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}
