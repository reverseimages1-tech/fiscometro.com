// ANPR archivio comuni (all comuni since 1861, with validity periods) + ISTAT current list
// (official names and regions) → packages/data/comuni.json. Run: pnpm data:import
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { RAW_DIR, SOURCES } from './fetch-data.ts';
import { readFirstSheet, toRecords } from './lib/xlsx.ts';
import { isoDate, jsonLines, parseCsv, titleCaseIt } from './lib/text.ts';
import type { ComuneRecord } from '../packages/data/src/types.ts';

export const DATA_DIR = resolve(import.meta.dirname, '../packages/data');

const dayBefore = (iso: string) =>
  new Date(Date.parse(`${iso}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);

export function importComuni(): { records: ComuneRecord[]; istatActive: number } {
  // ISTAT: current comuni with properly cased names and region names.
  const istat = toRecords(readFirstSheet(readFileSync(join(RAW_DIR, SOURCES.istatComuni.file))));
  const istatByCode = new Map(istat.map((r) => [r['Codice Catastale del Comune'] as string, r]));
  const regionById = new Map(istat.map((r) => [r['Codice Regione'], r['Denominazione Regione']]));

  const [header = [], ...rows] = parseCsv(readFileSync(join(RAW_DIR, SOURCES.comuni.file), 'utf8'));
  const col = (name: string) => {
    const i = header.indexOf(name);
    if (i < 0) throw new Error(`ANPR CSV: missing column ${name}`);
    return i;
  };
  const C = {
    from: col('DATAISTITUZIONE'),
    to: col('DATACESSAZIONE'),
    istat: col('CODISTAT'),
    code: col('CODCATASTALE'),
    name: col('DENOMINAZIONE_IT'),
    alt: col('ALTRADENOMINAZIONE'),
    region: col('IDREGIONE'),
    prov: col('SIGLAPROVINCIA'),
  };

  // Some 19th/20th-century comuni have no codice catastale ("ND"): they cannot appear in a CF.
  const withCode = rows.filter((r) => /^[A-Z]\d{3}$/.test((r[C.code] ?? '').trim()));
  const raw: ComuneRecord[] = withCode.map((r) => {
    const code = (r[C.code] ?? '').trim();
    const upper = (r[C.name] ?? '').trim();
    const current = istatByCode.get(code);
    // ISTAT spelling when the name is the same as today's (ignoring case/accents), else title case.
    const sameName =
      current &&
      current['Denominazione in italiano']
        ?.normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toUpperCase() ===
        upper.normalize('NFD').replace(/\p{M}/gu, '').replace(/'$/, '').toUpperCase();
    const alt = (r[C.alt] ?? '').trim();
    return {
      code,
      name: sameName ? (current['Denominazione in italiano'] as string) : titleCaseIt(upper),
      altName:
        sameName && current['Denominazione altra lingua']
          ? current['Denominazione altra lingua']
          : alt
            ? titleCaseIt(alt)
            : null,
      prov: (r[C.prov] ?? '').trim(),
      region: regionById.get(r[C.region] ?? '') ?? null,
      validFrom: isoDate(r[C.from] ?? '') as string,
      validTo: isoDate(r[C.to] ?? ''),
      istat: (r[C.istat] ?? '').trim(),
    };
  });

  // Merge consecutive periods of the same code + name (province or ISTAT-code changes only),
  // keeping the latest province/region. Fewer rows to ship to the browser.
  raw.sort((a, b) => a.code.localeCompare(b.code) || a.validFrom.localeCompare(b.validFrom));
  const merged: ComuneRecord[] = [];
  for (const rec of raw) {
    const prev = merged.at(-1);
    if (
      prev &&
      prev.code === rec.code &&
      prev.name === rec.name &&
      prev.validTo !== null &&
      dayBefore(rec.validFrom) <= prev.validTo
    ) {
      Object.assign(prev, { ...rec, validFrom: prev.validFrom });
    } else {
      merged.push({ ...rec });
    }
  }
  merged.sort(
    (a, b) => a.name.localeCompare(b.name, 'it') || a.validFrom.localeCompare(b.validFrom),
  );
  return { records: merged, istatActive: istat.length };
}

if (import.meta.main) {
  const { records, istatActive } = importComuni();
  writeFileSync(join(DATA_DIR, 'comuni.json'), jsonLines(records));
  const active = records.filter((r) => r.validTo === null).length;
  console.log(`comuni.json: ${records.length} records, ${active} active (ISTAT: ${istatActive})`);
}
