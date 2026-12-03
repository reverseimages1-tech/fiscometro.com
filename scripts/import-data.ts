// Runs all imports and writes packages/data/sources.json (where each file came from).
// Run: pnpm data:import (after pnpm data:fetch)
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAW_DIR } from './fetch-data.ts';
import { DATA_DIR, importComuni } from './import-comuni.ts';
import { importStatiEsteri } from './import-stati-esteri.ts';
import { jsonLines } from './lib/text.ts';

const { records: comuni, istatActive } = importComuni();
const stati = importStatiEsteri();
writeFileSync(join(DATA_DIR, 'comuni.json'), jsonLines(comuni));
writeFileSync(join(DATA_DIR, 'stati-esteri.json'), jsonLines(stati));

const manifest = JSON.parse(readFileSync(join(RAW_DIR, 'manifest.json'), 'utf8')) as Record<
  string,
  { url: string; page: string; lastModified: string | null; sha256: string; fetchedAt: string }
>;
const sources = Object.fromEntries(
  Object.entries(manifest).map(([key, m]) => [
    key,
    {
      url: m.url,
      page: m.page,
      lastModified: m.lastModified,
      sha256: m.sha256,
      fetchedAt: m.fetchedAt.slice(0, 10),
    },
  ]),
);
writeFileSync(
  join(DATA_DIR, 'sources.json'),
  `${JSON.stringify({ sources, counts: { comuniRecords: comuni.length, comuniActive: comuni.filter((c) => c.validTo === null).length, istatComuniActive: istatActive, statiEsteri: stati.length } }, null, 2)}\n`,
);
console.log(
  `comuni: ${comuni.length} records (${comuni.filter((c) => c.validTo === null).length} active, ISTAT ${istatActive}); stati esteri: ${stati.length}`,
);
