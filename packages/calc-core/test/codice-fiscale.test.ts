import { describe, expect, it } from 'vitest';
import {
  baseCode,
  computeCheckChar,
  computeCodiceFiscale,
  decodeCodiceFiscale,
  nameCode,
  omocodiaVariants,
  surnameCode,
  verifyCodiceFiscale,
  type DateParts,
  type Sesso,
} from '../src';
import golden from './golden/codice-fiscale.json';
import { referenceCheckChar } from './reference-check-char';

const TODAY: DateParts = { year: 2026, month: 12, day: 4 };

function parseIso(iso: string): DateParts {
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return { year, month, day };
}

describe('golden cases (54)', () => {
  it('has at least 50 cases', () => {
    expect(golden.cases.length).toBeGreaterThanOrEqual(50);
  });

  it.each(golden.cases)('$cognome $nome → $expected', (c) => {
    const result = computeCodiceFiscale(
      {
        cognome: c.cognome,
        nome: c.nome,
        sesso: c.sesso as Sesso,
        dataNascita: parseIso(c.dataNascita),
        codiceLuogo: c.codiceLuogo,
      },
      TODAY,
    );
    expect(result).toMatchObject({ ok: true, code: c.expected });
    // Engine and independent reference agree on the check character.
    expect(computeCheckChar(c.expected.slice(0, 15))).toBe(referenceCheckChar(c.expected));
  });

  it.each(golden.cases)('decodes $expected back to the same data', (c) => {
    const result = decodeCodiceFiscale(c.expected, TODAY);
    if (!result.ok) throw new Error(result.error);
    const born = parseIso(c.dataNascita);
    const { dataNascita, alternativeYear } = result.value;
    expect(result.value).toMatchObject({
      sesso: c.sesso,
      codiceLuogo: c.codiceLuogo,
      checkCharValid: true,
      omocodico: false,
      estero: c.codiceLuogo.startsWith('Z'),
    });
    expect({ month: dataNascita.month, day: dataNascita.day }).toEqual({
      month: born.month,
      day: born.day,
    });
    expect([dataNascita.year, alternativeYear]).toContain(born.year);
  });
});

describe('published partial examples (en.wikipedia.org/wiki/Italian_fiscal_code)', () => {
  it.each([
    ['Rossi', 'RSS'],
    ['Masi', 'MSA'],
    ['Fo', 'FOX'],
    ['Hu', 'HUX'],
  ])('cognome %s → %s', (input, code) => {
    expect(surnameCode(input)).toBe(code);
  });

  it.each([
    ['Marco', 'MRC'],
    ['Paola', 'PLA'],
    ['Na', 'NAX'],
    ['Riccardo', 'RCR'],
    ['Martina', 'MTN'],
  ])('nome %s → %s', (input, code) => {
    expect(nameCode(input)).toBe(code);
  });

  it('known weakness: swapping W and Y keeps the check character valid (it.wikipedia.org)', () => {
    for (const code of ['MRYWLM80A01H501H', 'MRWYLM80A01H501H']) {
      const result = decodeCodiceFiscale(code, TODAY);
      expect(result.ok && result.value.checkCharValid).toBe(true);
    }
  });
});

describe('computeCodiceFiscale errors', () => {
  const base = {
    cognome: 'Rossi',
    nome: 'Mario',
    sesso: 'M' as const,
    dataNascita: { year: 1985, month: 12, day: 10 },
    codiceLuogo: 'H501',
  };

  it('rejects missing names, impossible or future dates and bad place codes', () => {
    expect(computeCodiceFiscale({ ...base, cognome: " ' - " }, TODAY)).toEqual({
      ok: false,
      errors: ['cognome-mancante'],
    });
    expect(computeCodiceFiscale({ ...base, nome: '' }, TODAY)).toEqual({
      ok: false,
      errors: ['nome-mancante'],
    });
    expect(
      computeCodiceFiscale({ ...base, dataNascita: { year: 2023, month: 2, day: 29 } }, TODAY),
    ).toEqual({ ok: false, errors: ['data-non-valida'] });
    expect(
      computeCodiceFiscale({ ...base, dataNascita: { year: 2026, month: 12, day: 5 } }, TODAY),
    ).toEqual({ ok: false, errors: ['data-futura'] });
    expect(computeCodiceFiscale({ ...base, codiceLuogo: 'H50' }, TODAY)).toEqual({
      ok: false,
      errors: ['codice-luogo-non-valido'],
    });
  });

  it('accepts lowercase place codes and returns the 7 parts', () => {
    const result = computeCodiceFiscale({ ...base, codiceLuogo: ' h501 ' }, TODAY);
    expect(result).toEqual({
      ok: true,
      code: 'RSSMRA85T10H501O',
      parts: {
        cognome: 'RSS',
        nome: 'MRA',
        anno: '85',
        mese: 'T',
        giorno: '10',
        comune: 'H501',
        controllo: 'O',
      },
    });
  });
});

describe('decodeCodiceFiscale', () => {
  it('cleans input and picks the century', () => {
    const r = decodeCodiceFiscale(' rssmra85t10h501o ', TODAY);
    expect(r.ok && r.value.dataNascita).toEqual({ year: 1985, month: 12, day: 10 });
    expect(r.ok && r.value.alternativeYear).toBeNull();

    // YY 25 <= 26 → 2025, with 1925 as the alternative (100+ years old).
    const r2 = decodeCodiceFiscale('FNTGNN25E05L219', TODAY);
    expect(r2.ok).toBe(false);
    const code = `FNTGNN25E05L219${referenceCheckChar('FNTGNN25E05L219')}`;
    const r3 = decodeCodiceFiscale(code, TODAY);
    expect(r3.ok && r3.value.dataNascita.year).toBe(2025);
    expect(r3.ok && r3.value.alternativeYear).toBe(1925);
  });

  it('uses the previous century for a date later this year', () => {
    const first15 = 'RSSMRA26T31H501'; // 31/12/26, after today (04/12/2026)
    const r = decodeCodiceFiscale(first15 + referenceCheckChar(first15), TODAY);
    expect(r.ok && r.value.dataNascita).toEqual({ year: 1926, month: 12, day: 31 });
  });

  it('reports a wrong check character and the expected one', () => {
    const r = decodeCodiceFiscale('RSSMRA85T10H501A', TODAY);
    expect(r.ok && r.value.checkCharValid).toBe(false);
    expect(r.ok && r.value.expectedCheckChar).toBe('O');
  });

  it.each([
    ['RSSMRA85T10H501', 'lunghezza'],
    ['RSSMRA85T10H5011', 'formato'],
    ['RSS1RA85T10H501O', 'formato'],
    ['RSSMRA85F10H501O', 'formato'], // F is not a month letter
    ['RSSMRA85T32H501O', 'giorno-non-valido'],
    ['RSSMRA85T00H501O', 'giorno-non-valido'],
    ['RSSMRA85T35H501O', 'giorno-non-valido'],
    ['RSSMRA85B31H501O', 'data-non-valida'], // 31 February
    ['RSSMRA85D31H501O', 'data-non-valida'], // 31 April
  ])('%s → %s', (code, error) => {
    expect(decodeCodiceFiscale(code, TODAY)).toMatchObject({ ok: false, error });
  });

  it('detects foreign births', () => {
    const r = decodeCodiceFiscale('MLLSNT82P65Z404U', TODAY);
    expect(r.ok && r.value).toMatchObject({
      sesso: 'F',
      dataNascita: { year: 1982, month: 9, day: 25 },
      codiceLuogo: 'Z404',
      estero: true,
    });
  });
});

describe('omocodia', () => {
  const variants = omocodiaVariants('RSSMRA85T10H501O');

  it('lists 7 variants, replacing digits from the right', () => {
    expect(variants).toHaveLength(7);
    expect(variants[0]?.slice(0, 15)).toBe('RSSMRA85T10H50M');
    expect(variants[1]?.slice(0, 15)).toBe('RSSMRA85T10H5LM');
    expect(variants[6]?.slice(0, 15)).toBe('RSSMRAURTMLHRLM');
  });

  it('gives each variant a valid check character (independent reference)', () => {
    for (const v of variants) expect(v[15]).toBe(referenceCheckChar(v));
  });

  it('decodes every variant to the same person and base code', () => {
    for (const v of variants) {
      const r = decodeCodiceFiscale(v, TODAY);
      if (!r.ok) throw new Error(`${v}: ${r.error}`);
      expect(r.value).toMatchObject({
        omocodico: true,
        baseCode: 'RSSMRA85T10H501O',
        sesso: 'M',
        dataNascita: { year: 1985, month: 12, day: 10 },
        codiceLuogo: 'H501',
        checkCharValid: true,
      });
      expect(baseCode(v)).toBe('RSSMRA85T10H501O');
    }
  });
});

describe('verifyCodiceFiscale', () => {
  const data = {
    cognome: 'Rossi',
    nome: 'Mario',
    sesso: 'M' as const,
    dataNascita: { year: 1985, month: 12, day: 10 },
    codiceLuogo: 'H501',
  };

  it('formally valid code matching the data', () => {
    const r = verifyCodiceFiscale('RSSMRA85T10H501O', TODAY, data);
    expect(r.formallyValid).toBe(true);
    expect(r.matchesData).toBe(true);
    expect(Object.values(r.match ?? {})).toEqual(['ok', 'ok', 'ok', 'ok', 'ok']);
  });

  it('omocodic code still matches the data', () => {
    const r = verifyCodiceFiscale(omocodiaVariants('RSSMRA85T10H501O')[2] as string, TODAY, data);
    expect(r).toMatchObject({ formallyValid: true, matchesData: true });
  });

  it('points at the fields that differ', () => {
    const r = verifyCodiceFiscale('RSSMRA85T10H501O', TODAY, {
      ...data,
      nome: 'Marco',
      sesso: 'F',
    });
    expect(r.matchesData).toBe(false);
    expect(r.match).toMatchObject({ nome: 'diverso', sesso: 'diverso', cognome: 'ok' });
  });

  it('only compares the fields given', () => {
    const r = verifyCodiceFiscale('RSSMRA85T10H501O', TODAY, { cognome: 'Rossi' });
    expect(r.match).toMatchObject({ cognome: 'ok', nome: 'non-indicato' });
    expect(r.matchesData).toBe(true);
  });

  it('formally invalid codes', () => {
    expect(verifyCodiceFiscale('RSSMRA85T10H501A', TODAY).formallyValid).toBe(false);
    expect(verifyCodiceFiscale('ABC', TODAY)).toMatchObject({
      formallyValid: false,
      decodeError: 'lunghezza',
    });
  });
});
