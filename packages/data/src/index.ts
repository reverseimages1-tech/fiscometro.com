// Generated data (scripts/import-*.ts). Do not edit the JSON by hand: run pnpm data:fetch && pnpm data:import.
import type { Place } from '@fiscometro/calc-core';
import comuniJson from '../comuni.json';
import statiJson from '../stati-esteri.json';
import type { ComuneRecord, StatoEsteroRecord } from './types';

export type { ComuneRecord, StatoEsteroRecord } from './types';

export const COMUNI = comuniJson as ComuneRecord[];
export const STATI_ESTERI = statiJson as StatoEsteroRecord[];

/** Comuni and foreign states as places for calc-core's createPlaceLookup. */
export function toPlaces(
  comuni: readonly ComuneRecord[] = COMUNI,
  stati: readonly StatoEsteroRecord[] = STATI_ESTERI,
): Place[] {
  return [
    ...comuni.map((c): Place => ({
      code: c.code,
      name: c.name,
      prov: c.prov,
      validFrom: c.validFrom,
      validTo: c.validTo,
      kind: 'comune',
    })),
    ...stati.map((s): Place => ({
      code: s.code,
      name: s.name,
      prov: null,
      validFrom: s.validFrom,
      validTo: s.validTo,
      kind: 'estero',
    })),
  ];
}
