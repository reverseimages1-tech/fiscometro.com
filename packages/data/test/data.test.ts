import { describe, expect, it } from 'vitest';
import { createPlaceLookup, decodeCodiceFiscale } from '@fiscometro/calc-core';
import { COMUNI, STATI_ESTERI, toPlaces } from '../src';
import sources from '../sources.json';

// Spec §8 step 4: data tests.
const ISO = /^\d{4}-\d{2}-\d{2}$/;
/** Known overlap in the ANPR source: Filago and Marne both have D588 in 1861–1928. */
const KNOWN_OVERLAPS = new Set(['D588']);

describe('comuni.json', () => {
  const active = COMUNI.filter((c) => c.validTo === null);

  it('active comuni count matches ISTAT', () => {
    expect(active.length).toBe(sources.counts.istatComuniActive);
    expect(active.length).toBeGreaterThan(7800);
  });

  it('no duplicate active codes', () => {
    const codes = active.map((c) => c.code);
    expect(new Set(codes).size).toBe(codes.length);
  });

  it('every record is well formed with a valid date range', () => {
    for (const c of COMUNI) {
      expect(c.code, c.name).toMatch(/^[A-Z]\d{3}$/);
      expect(c.name.trim(), c.code).toBe(c.name);
      expect(c.name.length, c.code).toBeGreaterThan(1);
      expect(c.validFrom, c.code).toMatch(ISO);
      if (c.validTo !== null) {
        expect(c.validTo, c.code).toMatch(ISO);
        expect(c.validTo >= c.validFrom, `${c.code} ${c.name}`).toBe(true);
      }
    }
  });

  it('periods of the same code never overlap (except known source quirks)', () => {
    const byCode = new Map<string, typeof COMUNI>();
    for (const c of COMUNI) byCode.set(c.code, [...(byCode.get(c.code) ?? []), c]);
    const overlaps: string[] = [];
    for (const [code, list] of byCode) {
      const sorted = [...list].sort((a, b) => a.validFrom.localeCompare(b.validFrom));
      for (let i = 1; i < sorted.length; i++) {
        const prev = sorted[i - 1]!;
        if (prev.validTo === null || sorted[i]!.validFrom <= prev.validTo) overlaps.push(code);
      }
    }
    expect(overlaps.filter((c) => !KNOWN_OVERLAPS.has(c))).toEqual([]);
  });

  it.each([
    ['H501', 'Roma', 'RM', 'Lazio'],
    ['F205', 'Milano', 'MI', 'Lombardia'],
    ['F839', 'Napoli', 'NA', 'Campania'],
    ['L219', 'Torino', 'TO', 'Piemonte'],
    ['A944', 'Bologna', 'BO', 'Emilia-Romagna'],
    ['D704', 'Forlì', 'FC', 'Emilia-Romagna'],
    ['A001', 'Abano Terme', 'PD', 'Veneto'],
    ['A952', 'Bolzano', 'BZ', 'Trentino-Alto Adige/Südtirol'],
  ])('known active code %s = %s (%s)', (code, name, prov, region) => {
    expect(active.find((c) => c.code === code)).toMatchObject({ name, prov, region });
  });

  it('keeps the bilingual name', () => {
    expect(active.find((c) => c.code === 'A952')?.altName).toBe('Bozen');
  });
});

describe('stati-esteri.json', () => {
  it('Z codes, unique, well formed', () => {
    const codes = STATI_ESTERI.map((s) => s.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const s of STATI_ESTERI) {
      expect(s.code).toMatch(/^Z\d{3}$/);
      expect(s.validFrom).toMatch(ISO);
    }
    expect(STATI_ESTERI.length).toBeGreaterThan(190);
  });

  it.each([
    ['Z404', "Stati Uniti d'America"],
    ['Z236', 'Pakistan'],
    ['Z129', 'Romania'],
    ['Z114', 'Regno Unito'],
    ['Z700', 'Australia'],
  ])('%s = %s', (code, name) => {
    expect(STATI_ESTERI.find((s) => s.code === code)?.name).toBe(name);
  });

  it('includes the 6 ceased states with a Z code (ISTAT Elenco Paesi esteri cessati)', () => {
    const ceased = STATI_ESTERI.filter((s) => s.source === 'istat-cessati').map((s) => [
      s.code,
      s.name,
      s.validTo,
    ]);
    expect(ceased.sort()).toEqual([
      ['Z105', 'Cecoslovacchia', '1992-12-31'],
      ['Z111', 'Repubblica Democratica Tedesca', '1990-12-31'],
      ['Z118', 'Repubblica Socialista Federale di Jugoslavia', '2003-12-31'],
      ['Z135', 'Unione Sovietica', '1991-12-31'],
      ['Z157', 'Serbia e Montenegro', '2006-12-31'],
      ['Z250', 'Yemen del Sud', '1990-12-31'],
    ]);
  });

  it('ceased states list their successors; current states have none', () => {
    const urss = STATI_ESTERI.find((s) => s.code === 'Z135');
    expect(urss?.successors).toHaveLength(15);
    expect(urss?.successors).toContain('Ucraina');
    expect(STATI_ESTERI.find((s) => s.code === 'Z157')?.validFrom).toBe('2003-01-01');
    expect(
      STATI_ESTERI.filter((s) => s.source === 'anpr').every((s) => s.successors === null),
    ).toBe(true);
  });
});

describe('place lookup by birth date (comuni storici, spec §17 #2)', () => {
  const lookup = createPlaceLookup(toPlaces());
  const on = (year: number, month = 6, day = 1) => ({ year, month, day });

  it('Fiumicino: part of Roma (H501) until 1992, then its own code M297', () => {
    expect(lookup.byCode('H501', on(1980))?.place.name).toBe('Roma');
    expect(lookup.byCode('M297', on(2000))).toMatchObject({
      place: { name: 'Fiumicino' },
      validAtDate: true,
    });
    expect(lookup.byCode('M297', on(1980))?.validAtDate).toBe(false);
  });

  it('decodes a codice fiscale of someone born in the USSR', () => {
    const decoded = decodeCodiceFiscale('VNVLGO85C50Z135T', { year: 2026, month: 12, day: 4 });
    if (!decoded.ok) throw new Error(decoded.error);
    expect(lookup.byCode(decoded.value.codiceLuogo, decoded.value.dataNascita)).toMatchObject({
      place: { name: 'Unione Sovietica', kind: 'estero' },
      validAtDate: true,
    });
    // After 1991 the code is no longer valid for a new birth, but it is still recognised.
    expect(lookup.byCode('Z135', on(1995))).toMatchObject({
      place: { name: 'Unione Sovietica' },
      validAtDate: false,
    });
    expect(lookup.search('jugoslavia', { kind: 'estero', limit: 1 })[0]?.place.code).toBe('Z118');
  });

  it('Borgo Panigale (B027) existed until 1937', () => {
    expect(lookup.byCode('B027', on(1930))).toMatchObject({
      place: { name: 'Borgo Panigale' },
      validAtDate: true,
    });
    expect(lookup.byCode('B027', on(1950))?.validAtDate).toBe(false);
  });

  it('reports the D588 source ambiguity instead of hiding it', () => {
    const match = lookup.byCode('D588', on(1900));
    expect([match?.place.name, ...(match?.alsoValid ?? []).map((p) => p.name)].sort()).toEqual([
      'Filago',
      'Marne',
    ]);
  });

  it('finds the comune of a decoded codice fiscale', () => {
    const decoded = decodeCodiceFiscale('MRTMTT91D08F205J', { year: 2026, month: 12, day: 4 });
    if (!decoded.ok) throw new Error(decoded.error);
    const { codiceLuogo, dataNascita } = decoded.value;
    expect(lookup.byCode(codiceLuogo, dataNascita)?.place).toMatchObject({
      name: 'Milano',
      prov: 'MI',
    });
  });

  it('search: accent-insensitive, current comuni first, foreign states too', () => {
    expect(lookup.search('forli', { limit: 1 })[0]?.place.name).toBe('Forlì');
    expect(lookup.search('roma', { kind: 'comune', limit: 1 })[0]?.place).toMatchObject({
      name: 'Roma',
      prov: 'RM',
    });
    expect(lookup.search('pakistan', { kind: 'estero', limit: 1 })[0]?.place.code).toBe('Z236');
  });
});
