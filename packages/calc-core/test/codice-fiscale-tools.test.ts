import { describe, expect, it } from 'vitest';
import {
  computeCodiceFiscale,
  decodeCodiceFiscale,
  explainCodiceFiscale,
  firstFormatError,
  suggestCorrections,
  type DateParts,
} from '../src';

const TODAY: DateParts = { year: 2026, month: 12, day: 4 };

describe('firstFormatError', () => {
  it('accepts valid partial input', () => {
    expect(firstFormatError('')).toBeNull();
    expect(firstFormatError('rss mra 85')).toBeNull();
    expect(firstFormatError('RSSMRA85T10H501O')).toBeNull();
    expect(firstFormatError('RSSMRAURTMLHRLMX')).toBeNull(); // omocodia letters in digit slots
  });

  it('points at the first misplaced character', () => {
    expect(firstFormatError('RSS1RA')).toEqual({ position: 3, expected: 'lettera' });
    expect(firstFormatError('RSSMRAA5')).toEqual({ position: 6, expected: 'cifra' });
    expect(firstFormatError('RSSMRA85F')).toEqual({ position: 8, expected: 'mese' });
    expect(firstFormatError('RSSMRA85T10H50AO')).toEqual({ position: 14, expected: 'cifra' });
  });
});

describe('suggestCorrections (correttore)', () => {
  it('returns nothing for a valid code', () => {
    expect(suggestCorrections('RSSMRA85T10H501O', TODAY)).toEqual([]);
  });

  it('fixes a wrong check character first', () => {
    const [first] = suggestCorrections('RSSMRA85T10H501A', TODAY);
    expect(first).toEqual({ code: 'RSSMRA85T10H501O', positions: [15], kind: 'controllo' });
  });

  it('finds swapped neighbours', () => {
    // H501 typed as H510
    const fixes = suggestCorrections('RSSMRA85T10H510O', TODAY);
    expect(fixes).toContainEqual({
      code: 'RSSMRA85T10H501O',
      positions: [13, 14],
      kind: 'scambio',
    });
  });

  it('finds a single wrong character, and every suggestion is formally valid', () => {
    const fixes = suggestCorrections('RSSMRA85T10H502O', TODAY, undefined, 100);
    expect(fixes.some((f) => f.code === 'RSSMRA85T10H501O' && f.kind === 'sostituzione')).toBe(
      true,
    );
    for (const f of fixes) {
      const r = decodeCodiceFiscale(f.code, TODAY);
      expect(r.ok && r.value.checkCharValid).toBe(true);
    }
  });

  it('can filter candidates (e.g. only known places)', () => {
    const fixes = suggestCorrections('RSSMRA85T10H502O', TODAY, (d) => d.codiceLuogo === 'H501');
    expect(fixes.every((f) => f.code.slice(11, 15) === 'H501')).toBe(true);
    expect(fixes.length).toBeGreaterThan(0);
  });

  it('ignores codes of the wrong length', () => {
    expect(suggestCorrections('RSSMRA85T10H501', TODAY)).toEqual([]);
  });
});

describe('explainCodiceFiscale', () => {
  it('explains every segment in plain Italian', () => {
    const input = {
      cognome: 'Rossi',
      nome: 'Mario',
      sesso: 'M' as const,
      dataNascita: { year: 1985, month: 12, day: 10 },
      luogo: 'Roma (RM)',
    };
    const result = computeCodiceFiscale({ ...input, codiceLuogo: 'H501' }, TODAY);
    if (!result.ok) throw new Error('unexpected');
    const e = explainCodiceFiscale(result.code, input);
    expect(e.cognome).toBe('RSS: le consonanti del cognome R, S e S.');
    expect(e.nome).toBe('MRA: le consonanti del nome M e R e la vocale A.');
    expect(e.anno).toContain('1985');
    expect(e.mese).toBe('T: la lettera di dicembre, il mese di nascita.');
    expect(e.giorno).toContain('10');
    expect(e.comune).toBe('H501: il codice catastale di Roma (RM).');
    expect(e.controllo).toContain('O');
  });

  it('covers 4+ consonants, X padding and female days', () => {
    const e = explainCodiceFiscale('FOXGFR90A41H501X', {
      cognome: 'Fo',
      nome: 'Gianfranco',
      sesso: 'F',
      dataNascita: { year: 1990, month: 1, day: 1 },
      luogo: 'Roma (RM)',
    });
    expect(e.cognome).toBe(
      'FOX: la consonante del cognome F, la vocale O e una X perché le lettere non bastano.',
    );
    expect(e.nome).toContain('6 consonanti');
    expect(e.giorno).toContain('più 40');
  });
});
