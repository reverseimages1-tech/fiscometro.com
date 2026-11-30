import { describe, expect, it } from 'vitest';
import { createSearchIndex, normalizeForSearch, stripAccents } from '../src';

describe('normalize', () => {
  it('strips accents', () => {
    expect(stripAccents('Forlì Città Perché')).toBe('Forli Citta Perche');
  });

  it('normalises for search', () => {
    expect(normalizeForSearch("  Sant'Agata-sul   Santerno ")).toBe('sant agata sul santerno');
    expect(normalizeForSearch('D’Amico')).toBe('d amico');
    expect(normalizeForSearch('IVA 22%')).toBe('iva 22');
  });
});

describe('createSearchIndex', () => {
  const comuni = [
    { name: 'Romano di Lombardia' },
    { name: 'Roma' },
    { name: 'Forlì' },
    { name: 'Castel Romano' },
    { name: "Sant'Agata Bolognese" },
  ];
  const index = createSearchIndex(comuni, (c) => c.name);
  const names = (q: string) => index.search(q).map((c) => c.name);

  it('returns nothing for an empty query', () => {
    expect(names('  ')).toEqual([]);
  });

  it('ranks exact, then prefix, then word prefix', () => {
    expect(names('roma')).toEqual(['Roma', 'Romano di Lombardia', 'Castel Romano']);
    expect(names('rom')).toEqual(['Roma', 'Romano di Lombardia', 'Castel Romano']);
  });

  it('ignores accents and case', () => {
    expect(names('FORLI')).toEqual(['Forlì']);
  });

  it('matches across apostrophes and multiple words in any order', () => {
    expect(names('santagata')).toEqual(["Sant'Agata Bolognese"]);
    expect(names('bolognese sant')).toEqual(["Sant'Agata Bolognese"]);
  });

  it('allows small gaps (subsequence)', () => {
    expect(names('frl')).toEqual(['Forlì']);
  });

  it('searches every text of an item and respects the limit', () => {
    const tools = [
      { name: 'Calcolo IVA', keywords: ['aggiungi iva'] },
      { name: 'Scorporo IVA', keywords: ['togli iva', 'imponibile'] },
    ];
    const toolIndex = createSearchIndex(tools, (t) => [t.name, ...t.keywords]);
    expect(toolIndex.search('imponibile').map((t) => t.name)).toEqual(['Scorporo IVA']);
    expect(toolIndex.search('iva', 1)).toHaveLength(1);
  });
});
