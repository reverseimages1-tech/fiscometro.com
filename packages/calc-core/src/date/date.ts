/** A calendar date. `month` is 1–12. */
export interface DateParts {
  year: number;
  month: number;
  day: number;
}

export type DateParseError =
  'empty' | 'incomplete' | 'invalid-format' | 'invalid-month' | 'invalid-day';

export type DateParseResult = { ok: true; date: DateParts } | { ok: false; error: DateParseError };

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

export function isValidDate({ year, month, day }: DateParts): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 1000 &&
    year <= 9999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

/** Negative if a < b, 0 if equal, positive if a > b. */
export function compareDates(a: DateParts, b: DateParts): number {
  return a.year - b.year || a.month - b.month || a.day - b.day;
}

/** "1985-12-10" */
export function toIsoDate({ year, month, day }: DateParts): string {
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** "10/12/1985" */
export function formatItalianDate({ year, month, day }: DateParts): string {
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/** Parses an Italian date "gg/mm/aaaa" (also accepts "." or "-" as separators). */
export function parseItalianDate(input: string): DateParseResult {
  const value = input.trim();
  if (!value) return { ok: false, error: 'empty' };
  const match = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(value);
  if (!match) {
    return /^[\d/.-]+$/.test(value) && value.replace(/\D/g, '').length < 8
      ? { ok: false, error: 'incomplete' }
      : { ok: false, error: 'invalid-format' };
  }
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12) return { ok: false, error: 'invalid-month' };
  if (!isValidDate({ year, month, day })) return { ok: false, error: 'invalid-day' };
  return { ok: true, date: { year, month, day } };
}

/**
 * Input mask for "gg/mm/aaaa": keeps digits, inserts slashes, and pads a single-digit
 * day or month when the user types a separator ("1/2/1985" → "01/02/1985").
 */
export function formatDateInput(raw: string): string {
  let day = '';
  let month = '';
  let year = '';
  let field = 0;
  for (const ch of raw) {
    if (ch >= '0' && ch <= '9') {
      if (field === 0) {
        day += ch;
        if (day.length === 2) field = 1;
      } else if (field === 1) {
        month += ch;
        if (month.length === 2) field = 2;
      } else if (year.length < 4) {
        year += ch;
      }
    } else if ('/.- '.includes(ch)) {
      if (field === 0 && day.length === 1) {
        day = `0${day}`;
        field = 1;
      } else if (field === 1 && month.length === 1) {
        month = `0${month}`;
        field = 2;
      }
    }
  }
  if (field === 0) return day;
  if (field === 1) return `${day}/${month}`;
  return `${day}/${month}/${year}`;
}
