// Build-time only: compact place list shipped to the browser as a separate, cacheable JSON file
// (~100 KB brotli, loaded on first use, outside the 50 KB JS budget).
import { createHash } from 'node:crypto';
import { COMUNI, STATI_ESTERI } from '@fiscometro/data';
import type { CompactPlaces } from './places-client';

const day = (iso: string | null) => (iso ? Number(iso.replaceAll('-', '')) : 0);

let cached: { json: string; hash: string; url: string } | undefined;

export function placesPayload(): { json: string; hash: string; url: string } {
  if (cached) return cached;
  const payload: CompactPlaces = {
    v: 1,
    c: COMUNI.map((c) => [
      c.code,
      c.name,
      c.prov,
      day(c.validFrom),
      day(c.validTo),
      c.altName ?? '',
    ]),
    e: STATI_ESTERI.map((s) => [
      s.code,
      s.name,
      day(s.validFrom),
      day(s.validTo),
      s.altName ?? '',
      s.successors ?? [],
    ]),
  };
  const json = JSON.stringify(payload);
  const hash = createHash('sha256').update(json).digest('hex').slice(0, 10);
  cached = { json, hash, url: `/data/places-${hash}.json` };
  return cached;
}
