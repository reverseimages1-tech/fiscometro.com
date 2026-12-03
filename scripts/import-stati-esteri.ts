// ANPR Tabella 2 (Stati esteri) → packages/data/stati-esteri.json. Run: pnpm data:import
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAW_DIR, SOURCES } from './fetch-data.ts';
import { DATA_DIR } from './import-comuni.ts';
import { readFirstSheet, toRecords } from './lib/xlsx.ts';
import { isoDate, jsonLines, titleCaseIt } from './lib/text.ts';
import type { StatoEsteroRecord } from '../packages/data/src/types.ts';

export function importStatiEsteri(): StatoEsteroRecord[] {
  const rows = toRecords(readFirstSheet(readFileSync(join(RAW_DIR, SOURCES.statiEsteri.file))));
  return (
    rows
      // Only entries with their own Z code that can be a place of birth.
      .filter((r) => /^Z\d{3}$/.test(r.CODAT ?? '') && r.NASCITA === 'S')
      .map((r): StatoEsteroRecord => {
        const istatName = (r.DENOMINAZIONEISTAT ?? '').trim();
        const name =
          istatName && istatName !== istatName.toUpperCase()
            ? istatName
            : titleCaseIt(istatName || (r.DENOMINAZIONE ?? ''));
        const anpr = titleCaseIt((r.DENOMINAZIONE ?? '').trim());
        const tipo = (r.TIPO ?? '').toLowerCase();
        return {
          code: r.CODAT as string,
          name,
          altName: anpr.toLowerCase() !== name.toLowerCase() ? anpr : null,
          iso3: r.CODISO3166_1_ALPHA3 || null,
          tipo: tipo === 'stato' || tipo === 'territorio' ? tipo : 'altro',
          validFrom: isoDate(r.DATAINIZIOVALIDITA ?? '') as string,
          validTo: isoDate(r.DATAFINEVALIDITA ?? ''),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name, 'it'))
  );
}

if (import.meta.main) {
  const records = importStatiEsteri();
  writeFileSync(join(DATA_DIR, 'stati-esteri.json'), jsonLines(records));
  console.log(
    `stati-esteri.json: ${records.length} records (${records.filter((r) => r.validTo).length} ceased)`,
  );
}
