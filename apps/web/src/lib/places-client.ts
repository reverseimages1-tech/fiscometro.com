import { createPlaceLookup, type Place, type PlaceLookup } from '@fiscometro/calc-core';

/** [code, name, prov, validFrom yyyymmdd, validTo yyyymmdd or 0, altName or ''] */
type CompactComune = [string, string, string, number, number, string];
/** [code, name, validFrom, validTo or 0, altName or '', successors] */
type CompactEstero = [string, string, number, number, string, string[]];

export interface CompactPlaces {
  v: 1;
  c: CompactComune[];
  e: CompactEstero[];
}

const iso = (n: number) => {
  const s = String(n);
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
};

export function expandPlaces(data: CompactPlaces): Place[] {
  return [
    ...data.c.map(([code, name, prov, from, to, altName]): Place => ({
      code,
      name,
      prov,
      validFrom: iso(from),
      validTo: to ? iso(to) : null,
      kind: 'comune',
      altName: altName || null,
    })),
    ...data.e.map(([code, name, from, to, altName, successors]): Place => ({
      code,
      name,
      prov: null,
      validFrom: iso(from),
      validTo: to ? iso(to) : null,
      kind: 'estero',
      altName: altName || null,
      successors: successors.length ? successors : null,
    })),
  ];
}

const loads = new Map<string, Promise<PlaceLookup>>();

/** Fetches the place list once per page and builds the lookup (search + code/date). */
export function loadPlaceLookup(url: string): Promise<PlaceLookup> {
  let promise = loads.get(url);
  if (!promise) {
    promise = fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<CompactPlaces>;
      })
      .then((data) => createPlaceLookup(expandPlaces(data)));
    promise.catch(() => loads.delete(url)); // allow a retry
    loads.set(url, promise);
  }
  return promise;
}

/** "Roma (RM)", "Pakistan (Stato estero)" */
export function placeLabel(place: Place): string {
  return place.kind === 'estero' ? `${place.name} (Stato estero)` : `${place.name} (${place.prov})`;
}
