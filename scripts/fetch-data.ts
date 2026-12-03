// Downloads the official ANPR source files into data-raw/ (git-ignored) and records
// date + SHA-256 in data-raw/manifest.json. Run: pnpm data:fetch
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const RAW_DIR = resolve(import.meta.dirname, '../data-raw');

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
  },
  statiEsteri: {
    file: 'tabella_2_statiesteri.xlsx',
    url: 'https://www.anagrafenazionale.interno.it/wp-content/uploads/tabella_2_statiesteri.xlsx',
    page: 'https://www.anagrafenazionale.interno.it/area-tecnica/tabelle-di-decodifica/',
  },
} as const;

async function main(): Promise<void> {
  mkdirSync(RAW_DIR, { recursive: true });
  const manifest: Record<string, unknown> = {};
  for (const [key, source] of Object.entries(SOURCES)) {
    const res = await fetch(source.url, { headers: { 'User-Agent': 'fiscometro-data-import' } });
    if (!res.ok) throw new Error(`${source.url}: HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    writeFileSync(join(RAW_DIR, source.file), bytes);
    manifest[key] = {
      ...source,
      bytes: bytes.length,
      sha256: createHash('sha256').update(bytes).digest('hex'),
      lastModified: res.headers.get('last-modified'),
      fetchedAt: new Date().toISOString(),
    };
    console.log(`${source.file}: ${bytes.length} bytes`);
  }
  writeFileSync(join(RAW_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
}

if (import.meta.main) await main();
