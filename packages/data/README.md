# @fiscometro/data

Build-time generated JSON (spec §8). **Do not edit by hand.**

```
pnpm data:fetch    # downloads official files into data-raw/ (git-ignored) + manifest with SHA-256
pnpm data:import   # regenerates comuni.json, stati-esteri.json, sources.json
pnpm test          # data tests (counts, known codes, overlaps, lookups)
```

| File                | Source                                                           | Content                                                                                                                                                          |
| ------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `comuni.json`       | ANPR archivio comuni (Tabella 03) + ISTAT Elenco comuni italiani | Every comune since 1861 with codice catastale and validity period; current names/regions from ISTAT. Consecutive periods with the same code and name are merged. |
| `stati-esteri.json` | ANPR Tabella 2 Stati esteri                                      | Foreign states/territories with a Z code that can be a place of birth.                                                                                           |
| `sources.json`      | `data-raw/manifest.json`                                         | URLs, Last-Modified, SHA-256 and fetch date of each source file; record counts.                                                                                  |
| `tax/<year>.json`   | Sprint 4                                                         | Tax parameters; every value with a `source` URL. Unknown values stay `null` + TODO, never a guess.                                                               |

Known limits (see `docs/decisions.md`):

- The ANPR table has **no ceased foreign states** (Jugoslavia, URSS, Cecoslovacchia…). They are
  missing until an official source with their Z codes and dates is added.
- The ANPR archive gives code **D588** to both Filago and Marne in 1861–1928; lookups return both.
- 28 historical rows without a codice catastale (`ND` in ANPR) are skipped: they cannot appear in a CF.
