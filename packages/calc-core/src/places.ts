import { toIsoDate, type DateParts } from './date/date';
import { createSearchIndex, type SearchIndex } from './text/search';

/** A comune or foreign state with the period its code was valid (packages/data). */
export interface Place {
  /** Codice catastale (Belfiore) or Z code. */
  code: string;
  name: string;
  /** Provincia sigla; null for foreign states. */
  prov: string | null;
  /** ISO dates. validTo null = still valid. */
  validFrom: string;
  validTo: string | null;
  kind: 'comune' | 'estero';
  /** Other official name, also searchable (e.g. "Bozen"). */
  altName?: string | null;
  /** Ceased foreign states: the states that replaced it. */
  successors?: string[] | null;
}

export interface PlaceMatch {
  place: Place;
  /** False when the code exists but was not valid on the given date. */
  validAtDate: boolean;
  /**
   * Other places with the same code on the same date. Rare source-data overlaps
   * (e.g. D588 = Filago and Marne in 1861–1928 in the ANPR archive); the UI shows them all.
   */
  alsoValid?: Place[];
}

function validOn(place: Place, iso: string): boolean {
  return place.validFrom <= iso && (place.validTo === null || iso <= place.validTo);
}

/** Days between an ISO date and a validity period (0 if inside). For "closest period" only. */
function distance(place: Place, iso: string): number {
  if (iso < place.validFrom) return Date.parse(place.validFrom) - Date.parse(iso);
  if (place.validTo !== null && iso > place.validTo)
    return Date.parse(iso) - Date.parse(place.validTo);
  return 0;
}

export interface PlaceLookup {
  /**
   * The place with this code, as it was on `date` (spec §17 #2: comuni storici).
   * Without a date: the current record (or the latest one for ceased places).
   */
  byCode(code: string, date?: DateParts): PlaceMatch | null;
  /** Name search (accent-insensitive). With a date, places valid on that date come first. */
  search(
    query: string,
    options?: { date?: DateParts; kind?: Place['kind']; limit?: number },
  ): PlaceMatch[];
  /**
   * Builds the name-search index ahead of the first search (e.g. when a field gets focus).
   * Search indexes are built lazily: pages that only look up codes never pay for them.
   */
  prepareSearch(kind?: Place['kind']): void;
}

const searchTexts = (p: Place) => {
  const texts = p.prov ? [p.name, `${p.name} ${p.prov}`] : [p.name];
  return p.altName ? [...texts, p.altName] : texts;
};

export function createPlaceLookup(places: readonly Place[]): PlaceLookup {
  const byCode = new Map<string, Place[]>();
  for (const place of places) {
    const list = byCode.get(place.code) ?? [];
    list.push(place);
    byCode.set(place.code, list);
  }
  // One lazy index per kind, so a foreign-state search is never crowded out by comuni.
  const indexes = new Map<Place['kind'] | 'all', SearchIndex<Place>>();
  const indexFor = (kind: Place['kind'] | 'all') => {
    let index = indexes.get(kind);
    if (!index) {
      index = createSearchIndex(
        kind === 'all' ? places : places.filter((p) => p.kind === kind),
        searchTexts,
      );
      indexes.set(kind, index);
    }
    return index;
  };

  return {
    byCode(code, date) {
      const list = byCode.get(code.trim().toUpperCase());
      if (!list?.length) return null;
      if (!date) {
        const latest = [...list].sort((a, b) =>
          (b.validTo ?? '9999-12-31').localeCompare(a.validTo ?? '9999-12-31'),
        )[0] as Place;
        return { place: latest, validAtDate: latest.validTo === null };
      }
      const iso = toIsoDate(date);
      const [exact, ...others] = list.filter((p) => validOn(p, iso));
      if (exact) {
        return others.length
          ? { place: exact, validAtDate: true, alsoValid: others }
          : { place: exact, validAtDate: true };
      }
      const closest = [...list].sort((a, b) => distance(a, iso) - distance(b, iso))[0] as Place;
      return { place: closest, validAtDate: false };
    },

    search(query, options = {}) {
      const { date, kind, limit = 10 } = options;
      const iso = date ? toIsoDate(date) : null;
      const seen = new Set<string>();
      const matches: PlaceMatch[] = [];
      for (const place of indexFor(kind ?? 'all').search(query, limit * 6)) {
        const validAtDate = iso ? validOn(place, iso) : place.validTo === null;
        // One entry per code + name; prefer the record valid at the date.
        const key = `${place.code}|${place.name}`;
        if (seen.has(key)) continue;
        seen.add(key);
        matches.push({ place, validAtDate });
      }
      // Valid places first, otherwise keep search ranking (stable sort).
      matches.sort((a, b) => Number(b.validAtDate) - Number(a.validAtDate));
      return matches.slice(0, limit);
    },

    prepareSearch(kind) {
      indexFor(kind ?? 'all');
    },
  };
}
