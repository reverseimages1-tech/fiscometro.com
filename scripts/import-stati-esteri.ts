// ANPR Tabella 2 (current states) + ISTAT "Paesi esteri cessati" (ceased states)
// → packages/data/stati-esteri.json. Run: pnpm data:import
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { RAW_DIR, SOURCES, readRaw } from './fetch-data.ts';
import { DATA_DIR } from './import-comuni.ts';
import { readFirstSheet, toRecords } from './lib/xlsx.ts';
import { isoDate, jsonLines, titleCaseIt } from './lib/text.ts';
import type { StatoEsteroRecord } from '../packages/data/src/types.ts';

function importAnpr(): StatoEsteroRecord[] {
  const rows = toRecords(readFirstSheet(readRaw(SOURCES.statiEsteri)));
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
          successors: null,
          source: 'anpr',
        };
      })
  );
}

// One row per (ceased state, successor):
// "1991 S 1 802 Z135 SU SUN Unione Sovietica 243 Ucraina"
const ROW = /^(\d{4}) ([ST]) (\d) (\d{3}) (Z\d{3}|n\.d) (\S+) (\S+) (.+?) (\d{3}) (.+)$/;

/**
 * ISTAT gives only the year a state ceased. validTo = 31 December of that year (so births
 * in that year still match); validFrom = 1 January of the year it was created when the same
 * list shows it as a successor (Serbia e Montenegro, 2003), else 1900-01-01 as in ANPR.
 * Z codes are never reused, so lookups by code are exact either way.
 */
function importCessati(): StatoEsteroRecord[] {
  readRaw(SOURCES.statiCessati); // validates the file
  const pdf = join(RAW_DIR, SOURCES.statiCessati.file);
  const out = spawnSync('pdftotext', ['-raw', '-enc', 'UTF-8', '-f', '1', '-l', '1', pdf, '-'], {
    encoding: 'utf8',
  });
  if (out.status !== 0) {
    throw new Error(`pdftotext failed (install poppler-utils): ${out.stderr || out.error}`);
  }
  const rows = out.stdout
    .split(/\r?\n/)
    .map((line) => ROW.exec(line.trim()))
    .filter((m): m is RegExpExecArray => m !== null)
    .map((m) => ({
      year: m[1] as string,
      tipo: m[2] === 'S' ? ('stato' as const) : ('territorio' as const),
      code: m[5] as string,
      iso3: m[7] === 'n.d' ? null : (m[7] as string),
      name: (m[8] as string).trim(),
      successor: (m[10] as string).trim(),
    }));
  if (rows.length < 20) throw new Error(`Unexpected PDF layout: only ${rows.length} rows parsed`);

  const createdIn = new Map(rows.map((r) => [r.successor, r.year]));
  const byCode = new Map<string, StatoEsteroRecord>();
  for (const r of rows) {
    if (r.code === 'n.d') continue; // no Z code: cannot appear in a codice fiscale
    const existing = byCode.get(r.code);
    if (existing) {
      existing.successors?.push(r.successor);
      continue;
    }
    const created = createdIn.get(r.name);
    byCode.set(r.code, {
      code: r.code,
      name: r.name,
      altName: null,
      iso3: r.iso3,
      tipo: r.tipo,
      validFrom: created ? `${created}-01-01` : '1900-01-01',
      validTo: `${r.year}-12-31`,
      successors: [r.successor],
      source: 'istat-cessati',
    });
  }
  return [...byCode.values()];
}

export function importStatiEsteri(): StatoEsteroRecord[] {
  const current = importAnpr();
  const ceased = importCessati();
  const clash = ceased.filter((c) => current.some((s) => s.code === c.code));
  if (clash.length) throw new Error(`Ceased state codes also in ANPR: ${clash.map((c) => c.code)}`);
  return [...current, ...ceased].sort((a, b) => a.name.localeCompare(b.name, 'it'));
}

if (import.meta.main) {
  const records = importStatiEsteri();
  writeFileSync(join(DATA_DIR, 'stati-esteri.json'), jsonLines(records));
  console.log(
    `stati-esteri.json: ${records.length} records (${records.filter((r) => r.validTo).length} ceased)`,
  );
}
