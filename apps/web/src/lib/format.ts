const monthYear = new Intl.DateTimeFormat('it-IT', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const fullDate = new Intl.DateTimeFormat('it-IT', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'UTC',
});
const euro = new Intl.NumberFormat('it-IT', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function toDate(value: Date | string): Date {
  return typeof value === 'string' ? new Date(`${value.slice(0, 10)}T00:00:00Z`) : value;
}

/** "novembre 2026" */
export function formatMonthYear(value: Date | string): string {
  return monthYear.format(toDate(value));
}

/** "28/11/2026" */
export function formatDate(value: Date | string): string {
  return fullDate.format(toDate(value));
}

/** "2026-11-28" */
export function toIsoDay(value: Date | string): string {
  return toDate(value).toISOString().slice(0, 10);
}

/** "1.234,56 €" (always Italian format, spec §6 #15) */
export function formatEuro(value: number): string {
  return euro.format(value);
}
