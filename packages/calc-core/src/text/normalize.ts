/** Removes diacritics: "Forlì" → "Forli", "Città" → "Citta". */
export function stripAccents(input: string): string {
  return input.normalize('NFD').replace(/\p{M}/gu, '');
}

/**
 * Normalises text for search: no accents, lowercase, apostrophes/hyphens/punctuation
 * become spaces, whitespace collapsed. "Sant'Agata-sul Santerno" → "sant agata sul santerno".
 */
export function normalizeForSearch(input: string): string {
  return stripAccents(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
