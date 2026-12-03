import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  computeCodiceFiscale,
  decodeCodiceFiscale,
  omocodiaVariants,
  verifyCodiceFiscale,
  type DateParts,
} from '../src';
import { referenceCheckChar } from './reference-check-char';

const TODAY: DateParts = { year: 2026, month: 12, day: 4 };

// Names with accents, apostrophes, spaces and hyphens, as people really type them.
const nameChar = fc.constantFrom(
  ...'abcdefghijklmnopqrstuvwxyzàèéìòùABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  ' ',
  "'",
  '-',
);
const name = fc
  .array(nameChar, { minLength: 1, maxLength: 24 })
  .map((chars) => chars.join(''))
  .filter((s) => /[a-zà-ùA-Z]/.test(s));

// The code stores only YY, so round-trips are unique within the last 100 years.
const birthDate = fc
  .date({
    min: new Date('1926-12-05T00:00:00Z'),
    max: new Date('2026-12-04T00:00:00Z'),
    noInvalidDate: true,
  })
  .map((d) => ({ year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }));

const luogo = fc
  .tuple(fc.constantFrom(...'ABCDEFGHILMZ'.split('')), fc.integer({ min: 0, max: 999 }))
  .map(([l, n]) => `${l}${String(n).padStart(3, '0')}`);

const person = fc.record({
  cognome: name,
  nome: name,
  sesso: fc.constantFrom('M' as const, 'F' as const),
  dataNascita: birthDate,
  codiceLuogo: luogo,
});

describe('property: calcolo → inverso returns the same data (spec §14)', () => {
  it('round-trips sesso, date and place; check char always valid', () => {
    fc.assert(
      fc.property(person, (p) => {
        const result = computeCodiceFiscale(p, TODAY);
        if (!result.ok) return false;
        expect(result.code).toHaveLength(16);
        expect(result.code[15]).toBe(referenceCheckChar(result.code));

        const decoded = decodeCodiceFiscale(result.code, TODAY);
        if (!decoded.ok) return false;
        expect(decoded.value).toMatchObject({
          sesso: p.sesso,
          dataNascita: p.dataNascita,
          codiceLuogo: p.codiceLuogo,
          checkCharValid: true,
          omocodico: false,
        });
        expect(verifyCodiceFiscale(result.code, TODAY, p).matchesData).toBe(true);
        return true;
      }),
      { numRuns: 2000 },
    );
  });

  it('every omocodia variant decodes to the same person', () => {
    fc.assert(
      fc.property(person, (p) => {
        const result = computeCodiceFiscale(p, TODAY);
        if (!result.ok) return false;
        for (const variant of omocodiaVariants(result.code)) {
          const decoded = decodeCodiceFiscale(variant, TODAY);
          if (!decoded.ok) return false;
          expect(decoded.value).toMatchObject({
            baseCode: result.code,
            sesso: p.sesso,
            dataNascita: p.dataNascita,
            omocodico: true,
            checkCharValid: true,
          });
        }
        return true;
      }),
      { numRuns: 300 },
    );
  });

  it('a single changed character is caught by the check character (except W/Y-style swaps)', () => {
    fc.assert(
      fc.property(
        person,
        fc.integer({ min: 0, max: 14 }),
        fc.integer({ min: 1, max: 25 }),
        (p, pos, shift) => {
          const result = computeCodiceFiscale(p, TODAY);
          if (!result.ok) return false;
          const ch = result.code[pos] as string;
          if (!/[A-Z]/.test(ch)) return true; // letters only: digits keep the format valid elsewhere
          const changed = String.fromCharCode(65 + ((ch.charCodeAt(0) - 65 + shift) % 26));
          const code = result.code.slice(0, pos) + changed + result.code.slice(pos + 1);
          const decoded = decodeCodiceFiscale(code, TODAY);
          // Either the format/date breaks, or the check character no longer matches.
          return !decoded.ok || !decoded.value.checkCharValid || shift % 26 === 0;
        },
      ),
      { numRuns: 1000 },
    );
  });
});
