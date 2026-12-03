// Downloads the official source files into data-raw/ (git-ignored) and records
// size + SHA-256 in data-raw/manifest.json. Run: pnpm data:fetch
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const RAW_DIR = resolve(import.meta.dirname, '../data-raw');

interface Source {
  file: string;
  url: string;
  page: string;
  /** The server refuses scripts: the editor saves the file into data-raw/ by hand. */
  manual?: boolean;
  /** First bytes the file must start with (rejects HTML error pages). */
  magic?: string;
}

export const SOURCES = {
  comuni: {
    file: 'ANPR_archivio_comuni.csv',
    url: 'https://www.anagrafenazionale.interno.it/wp-content/uploads/ANPR_archivio_comuni.csv',
    page: 'https://www.anagrafenazionale.interno.it/area-tecnica/tabelle-di-decodifica/',
  },
  istatComuni: {
    file: 'Elenco-comuni-italiani.xlsx',
    url: 'https://www.istat.it/storage/codici-unita-amministrative/Elenco-comuni-italiani.xlsx',
    page: 'https://www.istat.it/it/archivio/6789',
    magic: 'PK',
  },
  statiEsteri: {
    file: 'tabella_2_statiesteri.xlsx',
    url: 'https://www.anagrafenazionale.interno.it/wp-content/uploads/tabella_2_statiesteri.xlsx',
    page: 'https://www.anagrafenazionale.interno.it/area-tecnica/tabelle-di-decodifica/',
    magic: 'PK',
  },
  // ISTAT "Elenco dei Paesi esteri cessati" (2018). ISTAT's own download links are dead (404);
  // this is the copy published by the Comune di Venezia, whose server blocks scripts.
  statiCessati: {
    file: 'Elenco_Paesi_esteri_cessati.pdf',
    url: 'https://www.comune.venezia.it/sites/comune.venezia.it/files/documenti/amministrazione_trasparente/servizi_al_cittadino/Elenco_Paesi_esteri_cessati.pdf',
    page: 'https://www.istat.it/en/classification/codes-of-foreign-territorial-units/',
    manual: true,
    magic: '%PDF',
  },
} as const satisfies Record<string, Source>;

/** Reads a raw file, refusing anything that is not the expected format. */
export function readRaw(source: Source): Buffer {
  const path = join(RAW_DIR, source.file);
  if (!existsSync(path)) {
    throw new Error(
      `Missing data-raw/${source.file}. ${source.manual ? `Download it in a browser from ${source.url}` : 'Run pnpm data:fetch'}`,
    );
  }
  const bytes = readFileSync(path);
  if (source.magic && bytes.subarray(0, source.magic.length).toString('latin1') !== source.magic) {
    throw new Error(
      `data-raw/${source.file} is not a valid file (an HTML error page?). Download it again from ${source.url}`,
    );
  }
  return bytes;
}

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

async function main(): Promise<void> {
  mkdirSync(RAW_DIR, { recursive: true });
  const manifest: Record<string, unknown> = {};
  for (const [key, source] of Object.entries(SOURCES) as [string, Source][]) {
    if (source.manual) {
      try {
        const bytes = readRaw(source);
        const fetchedAt = statSync(join(RAW_DIR, source.file)).mtime.toISOString();
        manifest[key] = {
          ...source,
          bytes: bytes.length,
          sha256: sha256(bytes),
          lastModified: null,
          fetchedAt,
        };
        console.log(`${source.file}: ${bytes.length} bytes (saved by hand)`);
      } catch (error) {
        console.warn(`SKIPPED ${source.file}: ${(error as Error).message}`);
      }
      continue;
    }
    const res = await fetch(source.url, { headers: { 'User-Agent': 'fiscometro-data-import' } });
    if (!res.ok) throw new Error(`${source.url}: HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    writeFileSync(join(RAW_DIR, source.file), bytes);
    readRaw(source); // validates the magic bytes
    manifest[key] = {
      ...source,
      bytes: bytes.length,
      sha256: sha256(bytes),
      lastModified: res.headers.get('last-modified'),
      fetchedAt: new Date().toISOString(),
    };
    console.log(`${source.file}: ${bytes.length} bytes`);
  }
  writeFileSync(join(RAW_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) await main();
