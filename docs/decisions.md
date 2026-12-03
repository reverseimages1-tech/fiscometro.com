# Decisions log

Decisions that change or refine `docs/spec.md`. Newest first.

## 2026-12-04: Sprint 3 codice fiscale tools

- **5 tool pages live:** `/` (calcolo), `/codice-fiscale-inverso/`, `/verifica-codice-fiscale/`,
  `/codice-fiscale-estero/`, `/codice-fiscale-neonato/`. Estero and neonato use the same
  calculator island (`toolMode`) with their own content and intent (spec §20 doorway rule).
- **Correttore and omocodia explorer** live on the inverso page (and the corrector on verifica)
  instead of separate pages; the tool registry has no separate entries for them yet.
- **Places data:** compact `/data/places-<hash>.json` (530 KB raw, ~100 KB brotli), prefetched,
  parsed on first interaction, search index built on field focus, one index per kind.
  First Lighthouse runs showed 2–3 s TBT when parsing/indexing on idle; now TBT ≈ 0.
- **Result card:** PNG drawn on a canvas in the browser (`codice-fiscale.png`, no data in the
  file name); "PDF" = the browser's print dialog with a print stylesheet (no PDF library).
- **Recenti:** last 5 calculations in localStorage, with a visible "Cancella" and the note
  "Salvati solo su questo dispositivo". The example button also saves (fictitious data).
- **Ad slots not placed yet:** AdSlot reserves space but stays off the pages until Sprint 5
  (CMP + AdSense); an empty "Pubblicità" box before then would look broken.
- **Content:** written from official pages actually read (Agenzia delle Entrate: codice fiscale
  "che cos'è", FAQ, verifica, correttezza formale; ANPR; ISTAT). `factCheckedAt` is null on all
  pages, so the badge does not say "Fonti verificate" until the editor approves (spec §16).
  Pages are 225–530 words of body text plus 180–275 words of FAQ (≈420–800 in total): below
  the 800–1,500 target in spec §10; to extend after the editor's review.
  To confirm by the editor: the omocodia substitution order (rightmost digit first) shown in the
  explorer is from DM 23/12/1976 practice, not from a page we read.
- **Links in text are underlined** (axe link-in-text-block, WCAG 1.4.1).
- **Lighthouse CI** (`@lhci/cli`, spec §2) runs in CI, 3 runs per page, reports kept on disk
  (not uploaded). Local scores swing with machine load: check `benchmarkIndex`.
- **Git identity:** commits from now on use the reverseimages1-tech noreply email (repo-local
  config). The first 13 commits keep the old email: the editor chose not to rewrite history.

## 2026-12-04: Sprint 2 data + codice fiscale engine

- **Data sources** (downloaded by `pnpm data:fetch`, approved by the editor):
  ANPR `ANPR_archivio_comuni.csv` (all comuni since 1861 with validity periods, updated
  4 Jun 2026), ANPR `tabella_2_statiesteri.xlsx` (12 Jan 2024), and ISTAT
  `Elenco-comuni-italiani.xlsx` (Feb 2026, spec §8 permalink) for official current names,
  regions and the count cross-check (ANPR and ISTAT both list 7,894 active comuni).
  ANPR's archive replaces "ISTAT SITUAS + ANPR docs" from spec §8: one file covers current
  and soppressi comuni with their dates.
- **Ceased foreign states (gap closed 2026-12-04):** the ANPR table has none, and ISTAT's own
  download links on its foreign-units page return 404. Source used: ISTAT "Elenco dei Paesi
  esteri cessati" (2018; Z codes credited to the Agenzia delle Entrate), as republished by the
  Comune di Venezia (PDF, Last-Modified 8 Nov 2019, SHA-256 `886d2fd4…105ce`). That server blocks
  scripts, so the editor saves it into `data-raw/` by hand (`manual: true` in fetch-data.ts);
  the import parses it with poppler's `pdftotext -raw` and refuses non-PDF files.
  Result: 6 states with a Z code: Z250 Yemen del Sud, Z111 Repubblica Democratica Tedesca
  (1990), Z135 Unione Sovietica (1991), Z105 Cecoslovacchia (1992), Z118 Jugoslavia (2003),
  Z157 Serbia e Montenegro (2006), each with its successor states. Yemen del Nord, Repubblica
  Federale Tedesca and Antille olandesi have no Z code ("n.d.") and are skipped.
  ISTAT gives only the year of cessation: `validTo` = 31 December of that year; `validFrom` =
  1 January of the creation year when the list shows it (Serbia e Montenegro, 2003), else
  1900-01-01 as ANPR does. Z codes are never reused, so lookups by code are exact.
- **D588** is given to both Filago and Marne in 1861–1928 in the ANPR archive. Kept as in the
  source; `PlaceLookup.byCode` returns both (`alsoValid`) so the UI can show the ambiguity.
- No xlsx library: `scripts/lib/xlsx.ts` reads the two simple sheets with `node:zlib`.
  Scripts run with Node's built-in TypeScript stripping (`node scripts/x.ts`), no `tsx`.
- **Golden tests:** 55 cases. 3 full codes are published (en.wikipedia.org: Moretti, Miller;
  RSSMRA85T10A562S), plus 9 published partial name codes and the it.wikipedia W/Y check-char
  weakness. The other 52 (including one born in the USSR, Z135) have their first 15
  characters derived by hand; check characters come
  from an independent reference implementation (`test/reference-check-char.ts`) that
  reproduces the published codes. Hand derivation and engine disagreed once ("Niccolò":
  4 consonants → NCL, not NCC): the hand value was wrong and was corrected.
- **Century rule (inverso):** YY > current YY → 19YY, else 20YY (spec §7.2), plus: if 20YY
  would be a future date, use 19YY. `alternativeYear` carries the 100-years-older reading.
- **Omocodia variants:** the 7 official progressive variants (rightmost digit first).
- Data JSON is one record per line (readable diffs) and excluded from Prettier.

## 2026-11-30: Sprint 1 design system

- **AA contrast fixes to spec §4 colours** (measured, WCAG 4.5:1 for text, 3:1 for UI borders):
  - Light `--muted` is `#5B6B80` instead of `#64748B` (spec value is 4.47:1 on `--bg`).
  - New `--success-text` `#15803D`, `--warning-text` `#B45309`, `--error-text` `#C81E1E` for
    status text in light mode; spec `--success`/`--warning` (~3:1) stay for fills and icons.
  - New `--border-strong` (light `#7C8BA0`, dark `#5E7196`) for input borders; spec `--border`
    (~1.2:1) stays for dividers and card edges.
  - New `--on-primary` for text on primary buttons: white in light, `#0B1220` in dark
    (white on dark-mode `#4FA3D9` fails).
  - CF segment colours: light uses Tailwind 100 tints, dark uses 900 shades, always with `--ink`.
- **CF breakdown animation staggers per segment (7 × 150 ms), not per character** (16 × 150 ms
  = 2.4 s felt too slow for "result first"). `STAGGER_MS` in `CFBreakdown.tsx`.
- **Fonts:** `@fontsource-variable/*` (one variable WOFF2 per family, Latin only). Manrope and
  Inter are preloaded; JetBrains Mono loads on demand. No fallback metric overrides yet:
  measure CLS with Lighthouse in Sprint 3 and add `size-adjust` fallbacks if needed.
- **Not-yet-live pages are never linked.** Menus and footer show them as text with an
  "in arrivo" badge, driven by `live` in `lib/tools.ts` / `lib/site.ts`.
- **axe + Playwright from Sprint 1** (spec lists them; CLAUDE.md said Sprint 3). Tests run on the
  production build at 360 px and 1280 px, light and dark. CI also runs a per-page JS/CSS budget.
- `/dev/components/` ships with `noindex`; exclude it from the sitemap in Sprint 5 and decide in
  Sprint 6 whether to drop it from production deploys.
- Search/normalisation and date parsing live in `calc-core` (pure, tested); they are reused
  by the comune autocomplete and CF engine in Sprint 2–3.

## 2026-11-30: Sprint 0 setup

- **Hosting: Cloudflare Workers (static assets)** instead of Docker + Caddy on Hetzner (spec §2, §13).
  No server is touched. The site is static files; the deploy config goes in `infra/` in Sprint 6.
  Analytics (Umami, spec §11) needs a new home (Umami Cloud or Plausible); decide before Sprint 5.
- **Monetisation: ads only.** No premium, subscription or paywalled features.
- **Content:** all Italian site content is written by Claude and follows spec §16
  (fact-check protocol, human editor approval).
- **TypeScript pinned to 6.0.x.** TS 7 is out, but typescript-eslint (`<6.1`) and
  `@astrojs/check` (`^5 || ^6`) don't support it yet. Revisit when they do.
- **Tailwind v4** via `@tailwindcss/vite` (the current way to use Tailwind with Astro).
  Design tokens are CSS variables mapped to Tailwind colors with `@theme inline`.
- **Node >= 22.23.4** (required by Astro 7). `.nvmrc` = `22`; CI uses the latest 22.x.
- **Approved tooling deps not named in the spec:** `@tailwindcss/vite`, `@astrojs/check`,
  `typescript-eslint`, `@eslint/js`, `eslint-plugin-astro`, `eslint-config-prettier`, `globals`,
  `prettier-plugin-astro`, `@types/node` (all dev or build-time; zero runtime JS).
