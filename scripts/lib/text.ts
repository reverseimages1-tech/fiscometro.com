// Helpers shared by the import scripts.

/** RFC 4180 CSV parser (quoted fields, "" escapes, commas and newlines inside quotes). */
export function parseCsv(input: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let quoted = false;
  const text = input.charCodeAt(0) === 0xfeff ? input.slice(1) : input;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i] as string;
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else field += ch;
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c !== ''));
}

const PARTICLES = new Set([
  'di',
  'del',
  'dello',
  'della',
  'dei',
  'degli',
  'delle',
  'de',
  'da',
  'dal',
  'dallo',
  'dalla',
  'dai',
  'dagli',
  'dalle',
  'in',
  'nel',
  'nello',
  'nella',
  'nei',
  'negli',
  'nelle',
  'sul',
  'sullo',
  'sulla',
  'sui',
  'sugli',
  'sulle',
  'al',
  'allo',
  'alla',
  'ai',
  'agli',
  'alle',
  'e',
  'ed',
  'con',
  'su',
  'a',
  'per',
  'tra',
  'fra',
]);
const ELIDED = new Set(["d'", "dell'", "nell'", "sull'", "all'", "dall'", "l'", "de'"]);

const capitalize = (w: string) => (w ? w[0]?.toUpperCase() + w.slice(1) : w);

/**
 * "REGGIO NELL'EMILIA" → "Reggio nell'Emilia", "SANT'ANGELO DEI LOMBARDI" → "Sant'Angelo dei
 * Lombardi", "FORLI'" → "Forli'". Only used for names ISTAT does not list (ceased comuni).
 */
export function titleCaseIt(upper: string): string {
  return upper
    .toLowerCase()
    .split(/(\s+|-|\/)/)
    .map((token, i) => {
      if (/^(\s+|-|\/)$/.test(token)) return token;
      // Split on apostrophes: "nell'emilia" → ["nell'", "emilia"]
      const pieces = token.match(/[^']+'?|'/g) ?? [token];
      return pieces
        .map((piece, j) => {
          const first = i === 0 && j === 0;
          if (!first && (ELIDED.has(piece) || (j === 0 && PARTICLES.has(piece)))) return piece;
          return capitalize(piece);
        })
        .join('');
    })
    .join('');
}

/** "01/01/1900 00:00:00" or "1900-01-01" → "1900-01-01"; open end dates → null. */
export function isoDate(value: string): string | null {
  const v = value.trim();
  const it = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(v);
  const iso = it ? `${it[3]}-${it[2]}-${it[1]}` : /^\d{4}-\d{2}-\d{2}/.exec(v)?.[0];
  if (!iso) throw new Error(`Unrecognised date: ${value}`);
  return iso.startsWith('9999') ? null : iso;
}

/** JSON array with one record per line: compact, but readable diffs when data changes. */
export function jsonLines(records: readonly unknown[]): string {
  return `[\n${records.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`;
}
