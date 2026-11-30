import { describe, expect, it } from 'vitest';
import {
  compareDates,
  daysInMonth,
  formatDateInput,
  formatItalianDate,
  isLeapYear,
  parseItalianDate,
  toIsoDate,
} from '../src';

describe('calendar helpers', () => {
  it('knows leap years', () => {
    expect([2024, 2000, 1996].map(isLeapYear)).toEqual([true, true, true]);
    expect([2023, 1900, 2100].map(isLeapYear)).toEqual([false, false, false]);
  });

  it('knows month lengths', () => {
    expect(daysInMonth(2024, 2)).toBe(29);
    expect(daysInMonth(2023, 2)).toBe(28);
    expect(daysInMonth(2026, 4)).toBe(30);
    expect(daysInMonth(2026, 12)).toBe(31);
  });

  it('compares and formats dates', () => {
    const a = { year: 1985, month: 12, day: 10 };
    const b = { year: 1985, month: 12, day: 11 };
    expect(compareDates(a, b)).toBeLessThan(0);
    expect(compareDates(b, a)).toBeGreaterThan(0);
    expect(compareDates(a, { ...a })).toBe(0);
    expect(toIsoDate(a)).toBe('1985-12-10');
    expect(formatItalianDate({ year: 2001, month: 2, day: 3 })).toBe('03/02/2001');
  });
});

describe('parseItalianDate', () => {
  it('parses valid dates', () => {
    expect(parseItalianDate('10/12/1985')).toEqual({
      ok: true,
      date: { year: 1985, month: 12, day: 10 },
    });
    expect(parseItalianDate('1.2.2000')).toEqual({
      ok: true,
      date: { year: 2000, month: 2, day: 1 },
    });
    expect(parseItalianDate('29/02/2024').ok).toBe(true);
  });

  it.each([
    ['', 'empty'],
    ['10/12', 'incomplete'],
    ['10/12/19', 'incomplete'],
    ['abc', 'invalid-format'],
    ['10/13/1985', 'invalid-month'],
    ['31/02/2026', 'invalid-day'],
    ['29/02/2023', 'invalid-day'],
    ['00/01/2000', 'invalid-day'],
  ])('rejects %j with %s', (input, error) => {
    expect(parseItalianDate(input)).toEqual({ ok: false, error });
  });
});

describe('formatDateInput', () => {
  it.each([
    ['', ''],
    ['1', '1'],
    ['10', '10/'],
    ['101', '10/1'],
    ['1012', '10/12/'],
    ['101219', '10/12/19'],
    ['10121985', '10/12/1985'],
    ['1012198599', '10/12/1985'],
    ['1/2/1985', '01/02/1985'],
    ['10/12/1985', '10/12/1985'],
    ['1.2.85', '01/02/85'],
    ['ab12cd', '12/'],
  ])('%j → %j', (raw, expected) => {
    expect(formatDateInput(raw)).toBe(expected);
  });
});
