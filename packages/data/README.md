# @fiscometro/data

Build-time generated JSON (spec §8). **Do not edit by hand.**

```
pnpm data:fetch    # downloads official files into data-raw/ (git-ignored) + manifest with SHA-256
pnpm data:import   # regenerates comuni.json, stati-esteri.json, sources.json
pnpm test          # data tests (counts, known codes, overlaps, lookups)
```

One file must be saved by hand, because its server blocks scripts:
`data-raw/Elenco_Paesi_esteri_cessati.pdf` from the URL in `scripts/fetch-data.ts`
(`statiCessati`). The import needs poppler's `pdftotext` (bundled with Git for Windows;
`apt install poppler-utils` on Linux).

| File                | Source                                                           | Content                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `comuni.json`       | ANPR archivio comuni (Tabella 03) + ISTAT Elenco comuni italiani | Every comune since 1861 with codice catastale and validity period; current names/regions from ISTAT. Consecutive periods with the same code and name are merged. |
| `stati-esteri.json` | ANPR Tabella 2 Stati esteri + ISTAT Elenco Paesi esteri cessati  | Foreign states/territories with a Z code that can be a place of birth, including 6 ceased states (URSS, Jugoslavia…) with their successors (`source` field).     |
| `sources.json`      | `data-raw/manifest.json`                                         | URLs, Last-Modified, SHA-256 and fetch date of each source file; record counts.                                                                                  |
| `tax/<year>.json`   | Sprint 4                                                         | Tax parameters; every value with a `source` URL. Unknown values stay `null` + TODO, never a guess.                                                               |

Known limits (see `docs/decisions.md`):

- Ceased foreign states have only the year of cessation in the source: `validTo` is 31 December
  of that year. Yemen del Nord, Repubblica Federale Tedesca and Antille olandesi have no Z code.
- The ANPR archive gives code **D588** to both Filago and Marne in 1861–1928; lookups return both.
- 28 historical rows without a codice catastale (`ND` in ANPR) are skipped: they cannot appear in a CF.
