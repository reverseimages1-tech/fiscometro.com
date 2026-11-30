# Fiscometro — Website Build Spec (A to Z)

Nov 28, 2026 · @Muhammad Tariq

## 1. Overview

**Fiscometro.com** Italy ka sab se tez, saaf aur bharosemand fiscal calculator hub hoga. Launch par 10 tools, month 6 tak 25+. Ye doc implementation-ready spec hai: repo bana kar Claude Code ko sprint by sprint yahi diya jayega.

**Tagline (IT):** *Calcola il tuo fisco in un clic.* — "Ek click mein apna tax calculate karo."

### Goals (12 mahine)

| Goal | Target |
| --- | --- |
| Tools live | 25+ |
| Core Web Vitals | LCP < 1.8s, CLS < 0.05, INP < 200ms (mobile) |
| Lighthouse | 95+ (Performance, SEO, Accessibility, Best Practices) |
| Rankings | codice fiscale inverso top 5 (month 6), calcolo codice fiscale top 10 (month 12) |
| Accuracy | 0 galat codice fiscale (golden tests 100% pass) |

### Product principles

1. **Result pehle, baaki baad mein.** Tool hamesha fold ke upar; result type karte hi turant (koi "Calcola" button ka reload nahi).
2. **Samjhao, sirf jawab mat do.** Har result ke saath breakdown: kaunsa character/number kahan se aaya.
3. **Privacy by design.** Saari calculation browser mein; naam, birth date, salary kabhi server par nahi jate.
4. **Speed = ranking.** Static HTML, har tool page par JS < 50 KB.
5. **Trust signals har jagah.** Official sources, "Aggiornato al" date, editor ka asli naam, "Come lavoriamo" page, disclaimer.
6. **Mobile-first.** Italy ka zyada traffic phone se aata hai — design phone par pehle, desktop baad mein.
7. **Sarkari site jaisa nahi dikhna.** Koi Repubblica emblem, koi "ufficiale" claim nahi; apni alag brand identity.

## 2. Tech stack aur architecture

**Faisla:** Astro (static site) + Preact islands + TypeScript + Tailwind CSS, pnpm monorepo. Calculation logic ek alag pure-TypeScript package mein, jo browser, tests aur future API teeno jagah chale.

| Layer | Choice | Kyun |
| --- | --- | --- |
| Framework | **Astro** (latest stable), `output: 'static'` | Har page pure HTML; JS sirf tool widget par (islands). SEO + speed ke liye best. |
| Interactive UI | **Preact** islands (`client:visible`) | React jaisa, lekin \~4 KB. |
| Language | **TypeScript** strict mode | Tax/CF logic mein type errors = galat result. |
| Styling | **Tailwind CSS** + design tokens (CSS variables) | Consistent design, chhoti CSS. |
| Content | **MDX** + Astro Content Collections (zod schema) | Har tool/guide ka text + frontmatter (title, editor, updatedAt, sources). |
| Calc engine | `packages/calc-core` (pure TS, zero dependencies) | Ek hi code: browser + Vitest. |
| Data | `packages/data` (JSON, build-time generated) | Comuni, stati esteri, tax parameters per year. |
| Search | Build-time JSON index + chhota fuzzy matcher | Comune autocomplete offline; ⌘K tool search. |
| Fonts | Self-hosted (`@fontsource`) | Google Fonts ka GDPR issue nahi, speed fast. |
| Tests | **Vitest** (unit/golden), **Playwright** (e2e), Lighthouse CI | Accuracy + performance gate. |
| Analytics | Self-hosted **Umami** ya Plausible + Google Search Console | Cookie-less analytics, consent kam chahiye. |
| Hosting | Docker + **Caddy** on Hetzner (EU) + **Cloudflare** free CDN | Static files, auto HTTPS, Italy tak fast. |

### Request flow

1. User Google se `fiscometro.com/codice-fiscale-inverso/` kholta hai.
2. Cloudflare cached static HTML deta hai (server tak request aksar jati hi nahi).
3. Page turant dikhta hai; tool widget ka JS jab screen par aaye tab load hota hai.
4. User type karta hai, `calc-core` browser mein result nikalta hai — **koi network call nahi**.
5. Ads (AdSense) sirf consent ke baad load hote hain, result ke neeche reserved slot mein.

### Kya NAHI use karna

- WordPress/Elementor: heavy, plugins ka bojh, tool UX limited.
- Next.js SSR / server rendering: is site ko server ki zaroorat nahi.
- Koi server-side storage of CF/salary data (GDPR).

## 3. Repo structure + CLAUDE.md

Repo ka naam `fiscometro` (private GitHub). Neeche wali structure aur `CLAUDE.md` file Sprint 0 mein Claude Code banayega.

```text
fiscometro/
├─ apps/
│  └─ web/                      # Astro site
│     ├─ src/
│     │  ├─ components/         # UI: Button, Input, ResultCard, AdSlot, FAQ...
│     │  ├─ islands/            # Preact tools: CodiceFiscaleTool.tsx, IvaTool.tsx...
│     │  ├─ layouts/            # BaseLayout, ToolLayout, GuideLayout
│     │  ├─ content/
│     │  │  ├─ tools/           # codice-fiscale-inverso.mdx (text, FAQ, sources)
│     │  │  └─ guide/           # guides (MDX)
│     │  ├─ pages/              # routes (index, [tool], guide/[slug], legal)
│     │  ├─ styles/tokens.css   # design tokens
│     │  └─ lib/seo.ts          # meta, schema helpers
│     └─ public/                # favicon, robots.txt, og fallback
├─ packages/
│  ├─ calc-core/                # pure TS: codiceFiscale/, iva/, tfr/, naspi/...
│  │  └─ test/golden/           # golden test cases (JSON)
│  └─ data/                     # generated JSON: comuni, stati-esteri, tax/2026.json
├─ scripts/                     # import-comuni.ts, import-stati-esteri.ts
├─ docs/                        # is spec ka copy, decisions log
├─ infra/                       # Dockerfile, Caddyfile, docker-compose.yml
├─ .github/workflows/ci.yml     # test + build + lighthouse + deploy
└─ CLAUDE.md
```

### CLAUDE.md (repo root mein ye file daalo)

```markdown
# Fiscometro — instructions for Claude

## What this is
Italian fiscal calculator hub (codice fiscale, IVA, TFR, stipendio netto...).
All UI text and content in ITALIAN. Code, comments, commits in English.

## Golden rules
1. Accuracy first: every calc in packages/calc-core has golden tests. Never change
   a formula without adding/updating tests. `pnpm test` must pass before commit.
2. Privacy: calculations run in the browser only. Never send user inputs
   (names, dates, CF, salary) to any server, log, or analytics event.
3. Performance budget per tool page: JS <= 50 KB gz, LCP < 1.8 s, CLS < 0.05.
   Islands use client:visible. No heavy libraries.
4. Tax parameters live ONLY in packages/data/tax/<year>.json with a `source`
   URL for every value. Never hardcode rates in components.
5. SEO: one canonical URL per tool, trailing slash, unique title/description,
   WebApplication + BreadcrumbList schema. Never create duplicate routes.
6. Accessibility: labels on every input, keyboard usable, contrast AA.
7. Never imply the site is official/government. Always show the disclaimer.

## Commands
pnpm dev | pnpm test | pnpm build | pnpm lint | pnpm lhci

## Workflow
Work sprint by sprint (docs/spec). Small PR-sized commits. Ask before adding
any dependency. Never touch infra/ or deploy without explicit approval.
```

## 4. Design system

**Look:** modern fintech jaisa — saaf safed space, gehra "ocean blue" (bharosa), ek garam saffron accent (energy). Sarkari portals jaisa grey/green-white-red look nahi.

### Brand

- **Naam/wordmark:** `fiscometro` (lowercase), heading font, "metro" thoda halka weight.
- **Logo icon:** ek gauge/meter dial jiski sui (needle) ek ✓ tick banati hai — "metro" + "sahi jawab".
- **Voice (Italian copy):** dosti bhara, seedha, "tu" form ("Calcola il tuo codice fiscale"), jargon ke saath hamesha simple explanation.

### Color tokens

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | #F6F8FB | #0B1220 | Page background |
| `--surface` | #FFFFFF | #111A2E | Cards, tool panel |
| `--ink` | #0F172A | #E5E7EB | Main text |
| `--muted` | #64748B | #94A3B8 | Secondary text |
| `--border` | #E2E8F0 | #1F2A44 | Borders, dividers |
| `--primary` | #0E5A8A | #4FA3D9 | Buttons, links, focus ring |
| `--primary-hover` | #0B4870 | #7BBCE6 | Hover |
| `--accent` | #F2A541 | #F2A541 | Highlights, badges (ink text ke saath, kabhi white text nahi) |
| `--success` | #16A34A | #22C55E | Valid code, done |
| `--error` | #DC2626 | #F87171 | Invalid input |
| `--warning` | #D97706 | #FBBF24 | Omocodia/attention notes |

**CF breakdown colors** (16 characters ke 7 hisse, har ek ka apna halka background): cognome = blue, nome = violet, anno = teal, mese = amber, giorno/sesso = rose, comune = indigo, controllo = green. Sab AA contrast ke saath ink text.

### Typography

| Role | Font | Size (mobile / desktop) | Weight |
| --- | --- | --- | --- |
| H1 | Manrope | 30 / 40 px | 800 |
| H2 | Manrope | 22 / 28 px | 700 |
| H3 | Manrope | 18 / 20 px | 700 |
| Body | Inter | 16 / 17 px, line-height 1.65 | 400 |
| UI labels | Inter | 14 / 15 px | 500–600 |
| Result numbers & codice fiscale | JetBrains Mono | 24 / 32 px, `tabular-nums`, letter-spacing 0.06em | 600 |

Fonts self-hosted, sirf Latin subset, `font-display: swap`, headings ka font preload.

### Spacing, radius, shadow

- Spacing scale (4 px base): 4, 8, 12, 16, 24, 32, 48, 64.
- Radius: inputs 10 px, cards 16 px, pills 999 px.
- Shadow: cards par sirf ek halka shadow (`0 1px 2px rgba(15,23,42,.06), 0 8px 24px rgba(15,23,42,.06)`).
- Content max-width 1120 px; text column 720 px; tool panel 640 px.

### Components (Sprint 1 mein banenge)

| Component | Notes |
| --- | --- |
| Button | primary / secondary / ghost; height 48 px (mobile tap target) |
| TextInput | floating label nahi — label hamesha upar; inline error message |
| DateInput | ek masked field `gg/mm/aaaa` + validation (native date picker mobile par slow lagta hai) |
| SegmentedControl | Sesso: Maschio / Femmina |
| ComuneCombobox | fuzzy search, keyboard ↑↓ Enter, "Nato all'estero?" toggle se stati esteri list |
| ResultCard | bada mono result + Copy + Share + "Spiega" breakdown |
| CFBreakdown | 16 boxes, color-coded segments, tap par explanation |
| Accordion (FAQ) | `<details>` based, JS ke bina chale |
| Breadcrumbs, RelatedTools, SourceBox, EditorBox, UpdatedBadge | Har tool page par |
| AdSlot | fixed min-height (CLS zero), label "Pubblicità" |
| ToolSearch (⌘K / search icon) | saare tools ka instant search |
| Toast | "Copiato!" type confirmations |

## 5. Layout aur page templates

Teen templates poori site chalate hain: **Homepage**, **Tool page**, **Guide page**. Har tool page ka structure same hoga taake Google aur users dono ko pattern samajh aaye.

### Header (sticky, 64 px)

```text
[◔✓ fiscometro]   Codice fiscale ▾  Lavoro ▾  IVA & Tasse ▾  Guide    [🔍 Cerca uno strumento… ⌘K]  [☾]
```

- Mobile: logo + search icon + hamburger; menu full-screen sheet mein categories.
- Mega-menu categories: **Codice fiscale** (calcolo, inverso, verifica, estero, neonato, catastale) · **Lavoro** (stipendio netto, TFR, tredicesima, NASpI, pensione) · **IVA & Tasse** (IVA, scorporo, IRPEF, IMU, ravvedimento, interessi legali).

### Homepage

```text
┌──────────────────────────────────────────────────────────┐
│ H1: Calcolo Codice Fiscale online, gratis e istantaneo             │
│ Sub: Calcola, verifica o decodifica il codice fiscale in 5 secondi. │
│ ┌── TOOL PANEL ────────────────────┐   ┌── RESULT ───────────┐   │
│ │ Cognome | Nome                        │   │ RSSMRA85T10H501? │   │
│ │ Sesso [M|F]  Data di nascita          │   │ [Copia] [Spiega] │   │
│ │ Comune (o Stato estero)                │   │ breakdown boxes  │   │
│ └─────────────────────────────────────┘   └──────────────────┘   │
│ Trust strip: ✓ Gratis  ✓ Dati mai salvati  ✓ Aggiornato 2026       │
├──────────────────────────────────────────────────────────┤
│ [Ad slot 1 — result ke neeche]                                     │
│ "Tutti gli strumenti": 3 category cards, har card mein 4–6 tool links │
│ "Come si calcola il codice fiscale" (short explainer + link guide)  │
│ FAQ (6) · Fonti · Editor box                                       │
└──────────────────────────────────────────────────────────┘
```

Homepage par hi main codice fiscale calculator hoga (competitors bhi yahi karte hain), kyunki "calcolo codice fiscale" ka sab se bada keyword homepage ko jaata hai.

### Tool page (har tool ka same template)

```text
Breadcrumb: Home › Codice fiscale › Codice fiscale inverso
H1: Codice Fiscale Inverso: decodifica il codice fiscale
Intro: 1–2 lines, keyword naturally
[Updated badge: Aggiornato a novembre 2026 · Fonti verificate]
┌ TOOL PANEL (desktop: inputs left, result right / mobile: stacked) ┐
└─────────────────────────────────────────────────────────────┘
[Ad slot 1]
H2 Come funziona  (step list / breakdown visual)
H2 Esempio pratico (worked example, fake data)
[Ad slot 2 — in-content, sirf 600+ words ke baad]
H2 Domande frequenti (FAQ accordion)
H2 Strumenti correlati (3–4 cards)
SourceBox: Fonti ufficiali + disclaimer
EditorBox: editor ka naam + "Come lavoriamo" link
```

- Desktop par right sidebar nahi (content focus + CLS-safe); sirf ek sticky "Strumenti correlati" mini-list 1280 px+ screens par.
- Mobile: result aane par neeche ek chhoti sticky bar: result + Copy button.

### Guide page

Breadcrumb → H1 → summary box ("In breve", 3 bullets) → table of contents → content (H2/H3) → embedded tool CTA card ("Calcolalo subito") → FAQ → sources → editor box.

### Footer

4 columns: Codice fiscale · Lavoro · IVA & Tasse · Fiscometro (Chi siamo, Metodologia, Contatti, Privacy, Cookie, Termini). Neeche disclaimer line: *"Fiscometro non è un sito della Pubblica Amministrazione. I risultati hanno valore indicativo."*

## 6. UX details jo use karne mein maza dein

Yehi cheezein Fiscometro ko competitors ke purane PHP forms se alag karengi aur users ko wapas laayengi.

| # | Feature | Kaise kaam karega |
| --- | --- | --- |
| 1 | **Live result** | Har input ke saath result update; adhoora ho to grey placeholder `RSS MRA __ _ __ ____ _`. Koi page reload nahi. |
| 2 | **Animated breakdown** | Result aate hi 16 characters ek ek karke color segments mein "slot" hon (150 ms stagger). `prefers-reduced-motion` par animation off. |
| 3 | **"Spiega" mode** | Kisi bhi segment par tap → chhota popover: "MRA = consonanti del nome: M, R + vocale A". |
| 4 | **Smart comune search** | "rom" likhte hi Roma (RM) upar; accents ignore ("forli" → Forlì); provincia sigla bhi dikhe; band ho chuke comuni "soppresso" badge ke saath. |
| 5 | **Estero toggle** | "Nato all'estero?" on karte hi comune field → stato estero list (Pakistan, Romania, Albania… Z-codes). |
| 6 | **Inline validation** | Galat date (31/02) ya 16 se kam characters par turant halka laal message, kabhi alert() nahi. |
| 7 | **Inverso: galti dhoondo** | Agar check character galat hai to bataye "L'ultimo carattere dovrebbe essere X" aur galat position highlight kare. |
| 8 | **Copy + Share** | Copy button → toast "Copiato!"; Share mobile par native share sheet. URL mein data kabhi nahi (privacy). |
| 9 | **Recenti (local only)** | Pichle 5 calculations sirf user ke browser (localStorage) mein, "Cancella" button ke saath; default off nahi, lekin clear message: "salvati solo su questo dispositivo". |
| 10 | **Keyboard-first** | Tab order logical, Enter se agla field, ⌘K / Ctrl+K se tool search. |
| 11 | **Dark mode** | System preference follow, header toggle se override. |
| 12 | **Print / PDF** | Clean print stylesheet: sirf result + breakdown + date (ads aur menu hide). |
| 13 | **Next step suggestions** | Result ke neeche context links: CF ke baad "Verifica il codice" / "Calcola lo stipendio netto". |
| 14 | **Empty states** | Pehli baar aane par example button: "Prova con un esempio" (Mario Rossi, fake data). |
| 15 | **Number formatting** | Italian format hamesha: `1.234,56 €`, input mein bhi comma decimal accept. |

**Rule:** koi popup, newsletter modal, ya auto-playing video nahi. Ye UX aur Core Web Vitals dono kharab karte hain.

## 7. Phase 1 tools — spec

Sab tools `packages/calc-core` mein pure functions honge (input → output, koi side-effect nahi). Tax/contribution ki koi bhi rate code mein hardcode nahi hogi — sirf `packages/data/tax/<year>.json` se, source URL ke saath.

### 7.1 Calcolo codice fiscale (`/`)

**Inputs:** cognome, nome, sesso (M/F), data di nascita, comune di nascita **ya** stato estero. **Output:** 16-character code + breakdown + omocodia note.

**Algorithm (DM 23/12/1976):**

1. **Cognome (3):** consonants in order; 3 se kam hon to vowels; phir bhi kam to `X`.
2. **Nome (3):** agar consonants ≥ 4 → 1st, 3rd, 4th consonant; warna consonants, phir vowels, phir `X`.
3. **Anno (2):** birth year ke aakhri 2 digits.
4. **Mese (1):** `A B C D E H L M P R S T` (Jan–Dec).
5. **Giorno (2):** din 01–31; **female ke liye +40** (41–71).
6. **Comune (4):** codice catastale/Belfiore (jaise H501 = Roma) ya stato estero ka `Z` code.
7. **Carattere di controllo (1):** odd positions (1,3,5…15) odd-table se, even positions even-table se; total `mod 26` → A–Z.

**Normalisation:** uppercase; accents hatao (À→A, È→E…); spaces, apostrophes, hyphens hatao ("D'Amico" → DAMICO); double names/surnames ek saath jodo. **Edge cases:** chhote naam ("Bo" → BOX), sirf vowels wale naam, 29 Feb leap year check, future date reject, band ho chuke comuni (birth date ke waqt jo comune valid tha woh use ho). **Omocodia:** result ke neeche info box: "Se due persone hanno lo stesso codice, l'Agenzia sostituisce alcune cifre con lettere. Il codice ufficiale è quello sulla tua tessera sanitaria."

### 7.2 Codice fiscale inverso (`/codice-fiscale-inverso/`)

**Input:** 16-char code. **Output:** sesso, data di nascita, comune/stato, validità check character, omocodia flag. **Rules:**

- Format regex check (letters/digits sahi positions par, omocodia letters allowed).
- Omocodia decode: positions 7, 8, 10, 11, 13, 14, 15 par `L M N P Q R S T U V` → `0–9`.
- Day > 40 → female (day − 40).
- Century: agar YY current year ke YY se bada hai → 19YY, warna 20YY; 100+ saal ki age par note dikhao.
- Comune lookup code + birth date se (soppressi comuni bhi).
- Naam/cognome reverse nahi ho sakte — UI mein saaf likho: "Dal codice non è possibile risalire al nome".

### 7.3 Verifica codice fiscale (`/verifica-codice-fiscale/`)

**Formal verification** (format + date + comune + check character) aur optional: user apna data daale to match check ("I dati corrispondono ✓"). Disclaimer + link: "Per verificare l'esistenza in Anagrafe Tributaria usa il servizio gratuito dell'Agenzia delle Entrate." (Hum registry check nahi karte.)

### 7.4 Codice fiscale estero (`/codice-fiscale-estero/`) aur 7.5 Neonato (`/codice-fiscale-neonato/`)

Wahi engine (7.1). Estero page par estero toggle pehle se on + guide (stranieri ke liye CF kaise milta hai). Neonato page par current-year date defaults + guide (birth registration ke waqt CF kaun assign karta hai). Content alag, code same.

### 7.6 Calcolo IVA (`/calcolo-iva/`) aur 7.7 Scorporo IVA (`/scorporo-iva/`)

- **Aggiungi IVA:** `lordo = imponibile × (1 + aliquota)`; `iva = lordo − imponibile`.
- **Scorporo:** `imponibile = lordo ÷ (1 + aliquota)`; `iva = lordo − imponibile`.
- Aliquote chips: 22%, 10%, 5%, 4% + custom. Rounding: 2 decimals, half-up. Bulk mode: multiple rows ka table + totale.

### 7.8 Calcolo TFR (`/calcolo-tfr/`)

**Inputs:** RAL per year (ya ek RAL + annual growth), start/end date, part-time %, inflation index (data file se). **Output:** TFR lordo accumulated per year table + total, rivalutazione, estimated tax note. **Rules (parameters data file mein):** annual quota = retribuzione utile ÷ 13,5; contributo 0,50% deduct; annual rivalutazione = 1,5% fisso + 75% of ISTAT FOI inflation; imposta sostitutiva on rivalutazione. Final tax (tassazione separata) sirf "stima" label ke saath.

### 7.9 Calcolo NASpI (`/calcolo-naspi/`)

**Inputs:** last 4 years ki retribuzione imponibile + weeks contributed, age. **Output:** monthly amount (first month), decalage table month-by-month, total durata. **Rules:** INPS formula (75% upto threshold + 25% above, monthly cap, monthly reduction after a set month; durata = half of contributed weeks). **Thresholds har saal INPS circolare se data file mein update.**

### 7.10 Calcolo tredicesima (`/calcolo-tredicesima/`)

**Inputs:** retribuzione lorda mensile, mesi lavorati (≥ 15 din wala mahina full count), part-time. **Output:** tredicesima lorda + "netto stimato" (approx tax, clear disclaimer).

### Har tool ke acceptance criteria

- [ ] Golden tests pass (CF: 50+ cases, independent sources se cross-checked; tax tools: 10+ cases official worked examples (Agenzia/INPS) se verified)
- [ ] Keyboard + screen reader se poora use ho sake
- [ ] Mobile 360 px width par sab fit
- [ ] Island JS ≤ 50 KB gz
- [ ] Italian copy fact-check protocol (section 16) se pass

## 8. Data sources + data pipeline

Codice fiscale ki accuracy poori tarah comuni aur stati esteri ke **sahi codes + un ki validity dates** par tiki hai. Sab data official public sources se, build-time JSON mein convert hoga.

### Sources

| Data | Official source | Notes |
| --- | --- | --- |
| Current comuni (codice catastale, provincia, regione) | [ISTAT — Elenco dei comuni italiani](https://www.istat.it/it/archivio/6789) (permalink xlsx, last update 21 Feb 2026) | Permalink har update par same rehta hai, script seedha use kare |
| Soppressi comuni (1861 se) | ISTAT SITUAS (same page par "comuni soppressi" list) | Purane logon ke CF ke liye zaroori |
| Code validity periods | ANPR archivio storico comuni ([ANPR docs](https://docs.italia.it/projects/anpr/downloads/pdf/bozza), Tabella 03 Comuni, Tabella 02 Stati Esteri) | Example: ek hi comune ka code merger ke baad badal sakta hai, is liye validity date zaroori |
| Stati esteri (Z-codes) | [ISTAT — Codici delle unità territoriali estere](https://www.istat.it/en/classification/codes-of-foreign-territorial-units/) | Band ho chuke stati bhi (Jugoslavia, URSS…) |
| Cross-check | [Agenzia delle Entrate — T4 Tabella codici catastali](https://www.agenziaentrate.gov.it/portale/documents/20143/448384/T4_codicicatastali_comuni_20_01_2020.pdf/d4fa70bd-f4bd-caba-24cb-5cc3611237c0) | Sirf verification ke liye (2020 version) |
| Tax/contribution parameters | Agenzia delle Entrate, INPS circolari, MEF, ISTAT (FOI index for TFR) | Har value ke saath source URL + effective date |

### Pipeline

1. `scripts/import-comuni.ts`: ISTAT + ANPR files `data-raw/` mein (git LFS ya manual download) → parse → `packages/data/comuni.json`.
2. `scripts/import-stati-esteri.ts` → `packages/data/stati-esteri.json`.
3. Build step ek compact search index banaye (naam normalized, accents hatake) → autocomplete ke liye.
4. **Data tests:** total comuni count ISTAT se match; known codes check (Roma = H501, Milano = F205); koi duplicate active code nahi; har record ka valid date range.
5. CI mein monthly job: ISTAT permalink check, change ho to PR banaye ("data: comuni update").

### JSON shapes

```ts
// comuni.json
{ code: "H501", name: "Roma", prov: "RM", region: "Lazio",
  validFrom: "1861-03-17", validTo: null, istat: "058091" }

// stati-esteri.json
{ code: "Z222", name: "Pakistan", validFrom: "...", validTo: null }

// tax/2026.json  (har value ke saath source)
{ year: 2026,
  iva: { rates: [22, 10, 5, 4], source: "https://..." },
  tfr: { divisor: 13.5, contribution: 0.005, revalFixed: 0.015,
         revalInflationShare: 0.75, source: "https://..." },
  naspi: { threshold: null, cap: null, source: "INPS circolare 2026 — TODO" },
  checkedBy: "editor", checkedAt: "" }
```

Note: `Z222` sirf format example hai — asli codes import script se aayenge. Jo values abhi unknown hain (jaise NASpI 2026 thresholds) woh `null` + TODO rahengi, aur tool tab tak "coming soon" dikhayega. **Andaze ki value kabhi nahi dalni.**

## 9. Technical SEO spec

Har page static HTML, ek canonical URL, unique title/description aur structured data ke saath launch hoga. Ye checklist CI mein automated tests ke roop mein bhi chalegi.

### URL rules

- Lowercase, Italian keywords, hyphens, **trailing slash hamesha** (`/calcolo-iva/`). Bina slash wala URL 301 se slash wale par.
- Koi `.php`, `.html`, query-param duplicate nahi. `www` → non-www 301 (ya ulta, lekin ek hi).
- Guides: `/guide/<slug>/`. Legal: `/privacy/`, `/cookie/`, `/termini/`.
- `<html lang="it">`; hreflang ki zaroorat nahi (sirf Italian).

### Title + meta templates (Phase 1 examples)

| URL | `<title>` (≤ 60 chars) | Meta description (≤ 155 chars) |
| --- | --- | --- |
| `/` | Calcolo Codice Fiscale Online Gratis – Fiscometro | Calcola il codice fiscale in 5 secondi: gratis, preciso e senza salvare i tuoi dati. Con spiegazione carattere per carattere. |
| `/codice-fiscale-inverso/` | Codice Fiscale Inverso: Decodifica Online – Fiscometro | Inserisci il codice fiscale e scopri data e luogo di nascita, sesso e validità. Calcolo inverso gratuito e istantaneo. |
| `/verifica-codice-fiscale/` | Verifica Codice Fiscale Online (Controllo Gratis) | Controlla se un codice fiscale è formalmente corretto e se corrisponde ai dati anagrafici. Gratis, nessun dato salvato. |
| `/calcolo-iva/` | Calcolo IVA Online 22%, 10%, 4% – Fiscometro | Aggiungi l'IVA a un importo in un clic: aliquote 22%, 10%, 5% e 4%, con imponibile, imposta e totale. |
| `/scorporo-iva/` | Scorporo IVA Online: Calcola l'Imponibile | Scorpora l'IVA da un prezzo lordo e ottieni imponibile e imposta. Aliquote 22%, 10%, 5%, 4%. |

(Final Italian copy Claude likhega aur editor approve karega; ye starting templates hain.)

### Structured data (JSON-LD)

- Har tool: `WebApplication` (name, url, applicationCategory `FinanceApplication`, operatingSystem `Any`, `offers.price` 0, `inLanguage` it) + `BreadcrumbList`.
- Guides: `Article` (author, dateModified).
- Homepage: `Organization` + `WebSite` (with `SearchAction` for tool search).
- `FAQPage` markup optional rakho: Google 2023 se FAQ rich results zyada tar sirf government/health sites ko dikhata hai, is liye is se ranking boost ki ummeed mat rakho.

### Indexing

- `sitemap-index.xml` (Astro sitemap integration), `lastmod` = content ka `updatedAt`.
- `robots.txt`: sab pages allow.
- Programmatic `/codice-catastale/<comune>/` pages: sirf woh index karo jin par unique data ho (code, provincia, regione, validity, example CF); baaki `noindex`. Pehle top 500 comuni (population ke hisaab se) launch karo, Search Console mein indexing dekh kar badhao.
- Custom 404 jo search + popular tools dikhaye.

### Internal linking

- Har tool page par 3–4 related tools (data-driven: `related` field MDX frontmatter mein).
- Har guide mein relevant tool ka CTA card.
- Breadcrumbs har page par. Header mega-menu + footer se har tool 1 click door.
- Anchor text natural Italian ("calcola il TFR"), har baar same exact keyword nahi.

### Social / OG

- Har page ka build-time OG image (1200×630) — brand gradient + tool name + logo.
- `og:title`, `og:description`, `twitter:card=summary_large_image`.

### Performance budget (CI mein fail ho agar toota)

| Metric | Budget |
| --- | --- |
| LCP (mobile, 4G) | < 1.8 s |
| CLS | < 0.05 |
| INP | < 200 ms |
| Island JS per page | ≤ 50 KB gzipped |
| CSS | ≤ 30 KB gzipped |
| Fonts | ≤ 3 files preload, WOFF2, Latin subset |
| Images | AVIF/WebP, width/height attributes, lazy below fold |

## 10. Content spec + workflow

Har tool page ka text 800–1,500 words native-quality Italian mein **Claude likhega**, MDX file mein. Publish se pehle har page fact-check protocol (section 16) se guzrega aur tum (editor) final approve karoge.

### MDX frontmatter (zod schema se enforced)

```yaml
title: "Codice Fiscale Inverso: decodifica il codice fiscale"
seoTitle: "Codice Fiscale Inverso: Decodifica Online – Fiscometro"
description: "Inserisci il codice fiscale e scopri data e luogo di nascita..."
primaryKeyword: "codice fiscale inverso"
secondaryKeywords: ["calcolo codice fiscale inverso", "calcolo inverso codice fiscale"]
category: "codice-fiscale"
tool: "CodiceFiscaleInverso"
related: ["verifica-codice-fiscale", "calcolo-codice-fiscale", "codice-catastale"]
editor: "<tumhara asli naam>"
aiAssisted: true
factCheckedAt: 2026-11-28
updatedAt: 2026-11-28
sources:
  - { label: "Agenzia delle Entrate — Codice fiscale", url: "https://..." }
faq:
  - { q: "Dal codice fiscale si può risalire al nome?", a: "No..." }
```

### Har tool page ka content outline

1. **Intro (50–80 words):** tool kya karta hai, primary keyword pehle 100 words mein.
2. **Come funziona:** step-by-step, user ki bhasha mein.
3. **Esempio pratico:** fake person ka poora example (Mario Rossi), har step dikhaya.
4. **Casi particolari:** omocodia, nati all'estero, comuni soppressi (tool ke hisaab se).
5. **Domande frequenti:** 5–8 sawal (Google "Le persone hanno chiesto anche" + Ahrefs questions se).
6. **Fonti** + disclaimer.

### Writing rules

- "Tu" form, chhote sentences, har jargon ka simple explanation.
- Koi AI-generated filler nahi; har paragraph user ka ek sawal answer kare.
- Numbers Italian format (`1.234,56 €`), dates `gg/mm/aaaa`.
- Kabhi "ufficiale" claim nahi; tax tools par "stima indicativa".

### Workflow (har page)

1. Claude Code tool + page skeleton banata hai.
2. Claude Italian content likhta hai (MDX), har fact ke saath official source link.
3. Fact-check protocol (section 16): har number/rule official source se match, golden tests pass.
4. Tum (editor) final check karte ho (links khulte hain, numbers source se match, disclaimer mojood) aur PR approve karte ho.
5. PR merge → CI test + Lighthouse → auto deploy.
6. Har January (legge di bilancio ke baad) saare tax pages ka update sprint.

### Phase 1 guides (5)

- Come si calcola il codice fiscale (passo per passo)
- Omocodia: cos'è e perché il codice cambia
- Codice fiscale per stranieri: come ottenerlo
- TFR: come si calcola e quando viene pagato
- Scorporo IVA: formula ed esempi

## 11. Ads, cookie consent, analytics

Ads kamai ka main zariya hain, lekin result aur UX ko kabhi block nahi karenge. Consent ke bina koi ad ya tracking cookie load nahi hogi.

### Ad placement rules

| Slot | Jagah | Size | Rule |
| --- | --- | --- | --- |
| 1 | Tool panel / result ke **neeche** | mobile 300×250, desktop responsive (max 728×90 ya 336×280) | Kabhi inputs aur result ke beech nahi (accidental clicks = AdSense policy risk) |
| 2 | Content ke beech (600+ words ke baad) | responsive in-article | Sirf lambe pages par |
| 3 | Footer ke upar | responsive | Optional |

- Har slot ka **fixed min-height** reserved (CLS zero). Ad load na ho to khali jagah collapse nahi karni.
- Shuru mein **Auto ads off** (layout control + CLS). Baad mein A/B test.
- Slot 2 aur 3 lazy-load (`IntersectionObserver`).
- Print stylesheet mein ads hide.

### Cookie consent (EEA requirement)

- AdSense ke saath **Google-certified CMP** zaroori hai. Sab se aasan: AdSense ka built-in "Privacy & messaging" consent message (free, certified).
- **Google Consent Mode v2** enable karo: consent se pehle ads/analytics tags "denied" state mein.
- Banner Italian mein, "Accetta" aur "Rifiuta" barabar visible (Italy ka Garante is par strict hai), "Personalizza" option.
- Footer mein "Preferenze cookie" link hamesha, taake user baad mein choice badal sake.

### Analytics

- **Umami** (self-hosted, Hetzner par) — cookie-less, IP store nahi. Privacy policy mein clearly batao.
- **Events (bina input values ke):** `tool_view`, `tool_result` (sirf tool name), `copy_click`, `share_click`, `related_click`. **Kabhi CF, naam, date ya salary event mein nahi.**
- Google Search Console + Bing Webmaster Tools day 1 se.
- Monthly dashboard: top pages, CTR, positions (GSC), RPM per page (AdSense).

## 12. Legal + trust pages

YMYL (tax) niche mein trust pages ranking aur AdSense approval dono ke liye zaroori hain. Sab Italian mein, launch se pehle live.

| Page | URL | Kya hoga |
| --- | --- | --- |
| Chi siamo | `/chi-siamo/` | Team, mission, asli log (photo + naam), kaise kamate hain (ads) |
| Metodologia e fonti | `/metodologia/` | Har tool ka formula kahan se aaya, update policy (har January), review process |
| Redazione | `/redazione/` | Editor (tum) ka asli profile + saaf likha ho ke content AI ki madad se likha aur official sources se check kiya jata hai |
| Contatti | `/contatti/` | Email form (sirf naam, email, message), response time |
| Privacy policy | `/privacy/` | GDPR: kya collect hota hai (lagbhag kuch nahi), Umami, AdSense, CMP, rights |
| Cookie policy | `/cookie/` | Cookies ki list (ads), preferences link |
| Termini e condizioni | `/termini/` | Results indicativi hain, liability limit |
| Disclaimer | footer + har tool page | "Fiscometro non è un sito della Pubblica Amministrazione…" |

Footer mein company details (business naam, registered address, contact email). Privacy policy aur termini kisi EU privacy lawyer ya trusted template service se review karwao — ye legal documents hain, khud improvise mat karo.

## 13. Hosting, deploy, CI/CD

Site static files hai, is liye Hetzner server par bojh bohat kam hoga. Lekin us server par pehle se bohat si live sites aur APIs chal rahi hain, is liye **koi bhi server change step by step aur approval ke baad hi hoga.**

### Server setup (pehle check, phir change)

1. **Sirf read-only check:** port 80/443 par kya chal raha hai (Nginx/Apache/Caddy?), free disk/RAM, Docker installed hai ya nahi.
2. Agar pehle se reverse proxy chal raha hai → naya web server port 80/443 par **mat** lagao. Us proxy mein sirf ek naya vhost `fiscometro.com` jodo jo static folder serve kare (ya `127.0.0.1:8081` par chhota container).
3. Alag Linux user `deploy` (sirf `/var/www/fiscometro` par write access), SSH key login.
4. Folder layout: `/var/www/fiscometro/releases/<git-sha>/` + `current` symlink → instant rollback.

### Cloudflare (free plan)

- DNS proxied (orange cloud), SSL **Full (strict)**, "Always use HTTPS", Brotli on.
- Cache rule: HTML + assets cache; deploy ke baad API se cache purge.
- Hashed assets (`/_astro/*`) par 1 saal cache (`immutable`).

### CI/CD (GitHub Actions)

```text
push / PR → install (pnpm) → lint + typecheck → unit + golden tests
          → build → Playwright e2e → Lighthouse CI (budgets)
main par merge → rsync build to server releases/<sha> → switch symlink
          → Cloudflare cache purge → smoke test (homepage 200, 1 tool works)
```

- Koi bhi test ya budget fail → deploy nahi.
- Secrets (SSH key, Cloudflare token) sirf GitHub Actions secrets mein.

### Monitoring

- Uptime check (Uptime Kuma self-hosted ya koi free uptime service) har 1 minute, down hone par alert.
- Search Console coverage errors ka weekly check.
- Monthly: dependency updates (Renovate/Dependabot) + data import job.

## 14. QA, testing, launch checklist

Galat codice fiscale ya galat tax result is site ki sab se badi nakami hogi, is liye testing har sprint ka hissa hai, aakhir ka kaam nahi.

### Test layers

| Layer | Tool | Kya check hota hai |
| --- | --- | --- |
| Golden tests | Vitest | CF: 50+ real-format cases (male/female, estero, soppressi comuni, omocodia, chhote naam, accents), **do independent sources se cross-check**. Tax tools: official guides/circolari ke worked examples se 10+ cases per tool |
| Property tests | Vitest + fast-check | Random valid inputs: calcolo → inverso → wahi data wapas; check char hamesha valid |
| Data tests | Vitest | Comuni count, known codes, no duplicate active codes |
| E2E | Playwright | Har tool: input → result, copy button, keyboard-only flow, mobile viewport 360 px |
| Accessibility | axe (Playwright ke andar) | 0 serious/critical issues |
| Performance | Lighthouse CI | Budgets (section 9) |
| SEO | custom test | Har page: 1 H1, unique title/description, canonical, JSON-LD valid, no broken links |

### Launch checklist

- [ ] 10 Phase 1 tools live, golden tests 100% pass
- [ ] Har tool page ka Italian content fact-check checklist (section 16) pass + `updatedAt` filled
- [ ] Legal + trust pages live (section 12)
- [ ] CMP consent banner kaam kar raha hai (Accetta/Rifiuta test)
- [ ] Lighthouse 95+ har page (mobile)
- [ ] Sitemap submit: Google Search Console + Bing
- [ ] Umami live, koi personal data event mein nahi (manual check)
- [ ] 404 page, redirects (non-slash → slash, www → non-www)
- [ ] OG images har page par
- [ ] Uptime monitoring + rollback ek baar test kiya
- [ ] AdSense application (site live + content ke baad)

## 15. Sprint plan for Claude Code + pehla prompt

Launch \~6–7 hafton mein: 7 sprints, har sprint ek hafte ka andaza. Har sprint ke end par tum review karoge, phir agla sprint shuru hoga.

| Sprint | Kaam | Done kab maana jayega |
| --- | --- | --- |
| **0 — Setup** | pnpm monorepo, Astro + Preact + Tailwind + TS strict, `CLAUDE.md`, ESLint/Prettier, Vitest, GitHub Actions (lint + test + build) | `pnpm build` aur CI green; blank homepage local par chale |
| **1 — Design system** | Tokens (section 4), fonts, saare base components, Header/Footer/BaseLayout, `/dev/components` preview page, dark mode | Har component mobile + desktop + dark mein sahi; axe 0 issues |
| **2 — Data + CF engine** | Import scripts (comuni, stati esteri), `calc-core/codiceFiscale` (calcolo, inverso, formal verifica, omocodia), golden + property tests | 50+ golden tests pass; round-trip property test pass |
| **3 — CF tools UI** | Homepage tool, inverso, verifica, estero, neonato; ComuneCombobox, CFBreakdown animation, Copy/Share, recenti (local), Correttore CF, Omocodia explorer, result card PNG/PDF | E2E pass; island JS ≤ 50 KB; Lighthouse 95+ |
| **4 — Money tools** | IVA, scorporo, TFR, tredicesima, NASpI (NASpI sirf tab live jab 2026 params data file mein hon) + `tax/2026.json` | Official worked examples wale test cases pass |
| **5 — SEO + trust + ads** | ToolLayout (breadcrumb, FAQ, sources, editor box), JSON-LD, sitemap, OG images, 404, legal pages, CMP + Consent Mode v2, AdSlot, Umami, PWA, llms.txt, robots.txt (AI bots), IndexNow ping, security headers | SEO tests pass; consent flow test pass |
| **6 — Deploy + launch** | Server read-only check, Caddy/Nginx vhost (approval ke baad), rsync deploy + rollback, Cloudflare, monitoring, launch checklist | Live site, checklist 100% |

**Phase 2 (launch ke baad):** salary tools (stipendio netto, IRPEF, pensione, IMU, ravvedimento, interessi legali), codice catastale programmatic pages, guides, bulk CF (free), scadenzario fiscale, confronta offerte, embeddable widget.

### Repo mein Claude Code ko pehla prompt

```text
Read docs/spec.md (Fiscometro build spec) and CLAUDE.md first.
We are starting Sprint 0 only.

Goal: set up the pnpm monorepo exactly as in spec section 3:
apps/web (Astro, static output, Preact islands, Tailwind, TypeScript strict),
packages/calc-core (pure TS, Vitest), packages/data, scripts/, infra/ (empty for now).
Add ESLint + Prettier, a GitHub Actions workflow (install, lint, typecheck,
test, build), and a minimal Italian homepage (lang="it") using BaseLayout.

Rules: ask me before adding any dependency not listed in the spec;
do not touch any server or deploy; small commits with clear messages.
When done, show me: the tree, how to run it, and what is left for Sprint 1.
```

Is doc ko markdown mein export karke repo mein `docs/spec.md` naam se rakhna, taake Claude Code har sprint mein ise padh sake.

## 16. Content ownership, fact-check aur AI transparency

**Faisla:** saara Italian content Claude likhega. **Tum editor ho**, asli naam ke saath, aur har page publish karne se pehle final approve karoge. Koi fake reviewer, fake commercialista ya fake credentials nahi — ye Google ke trust signals aur imaandari dono ke khilaf hai.

### Kyun ye important hai

- Google AI se likha content allow karta hai, lekin bina value ke bohat se pages banana "scaled content abuse" ho sakta hai. Google ki guidance publish se pehle fact-check aur human review par zor deti hai. ([Google: generative AI content guidance](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content))
- **EU AI Act Article 50** 2 August 2026 se lagu hai. Jo log AI-generated text public interest ke maamlon par inform karne ke liye publish karte hain, unhe disclose karna hota hai. Exception tab hai jab content human review / editorial control se guzre aur koi editorial responsibility le. Tax info shayad is daire mein aaye, is liye: (1) tum asli review karo aur editor ke taur par responsibility lo, (2) phir bhi "Come lavoriamo" page par saaf likho ke content AI ki madad se likha jata hai. Final legal confirmation ke liye EU lawyer se ek baar pooch lena.

### Fact-check protocol (har page, har update)

- [ ] Har rate, threshold, date ya rule ka official source link (Agenzia delle Entrate, INPS, MEF, ISTAT, Gazzetta Ufficiale) + "verificato il" date
- [ ] Har formula ke golden tests pass, aur page ka worked example code se generate ho (copy-paste numbers nahi)
- [ ] Koi claim bina source ke nahi; shak ho to sentence hata do
- [ ] Tax results par "stima indicativa" + disclaimer
- [ ] Page ke neeche "Cronologia aggiornamenti" (kab kya badla)
- [ ] Tum (editor): links khol ke dekho, numbers source se match, phir approve

### Content quality rules (AI content ko genuinely useful banane ke liye)

- Har page par kuch aisa ho jo doosri sites par nahi: interactive tool, worked example jo tool khud calculate kare, comparison tables, aur edge cases (omocodia, estero, soppressi comuni).
- Generic intro/filler nahi. Pehla paragraph seedha jawab de.
- Programmatic pages (codice catastale) sirf jahan har page par asli unique data ho; baaki `noindex`.
- **Optional lekin recommended:** top 10 pages ka ek baar native Italian proofreading (freelance marketplace par chhota sa kaam). Main achhi Italian likhta hoon, lekin native ki ek nazar language ke risk ko aur kam karti hai.

## 17. Unique features (competitors ke paas nahi)

Top competitors (codicefiscaleonline.com, codicefiscale.com) ke paas sirf 2–3 basic pages hain. Neeche wale features Fiscometro ko "sirf ek aur calculator" se alag banayenge — sab browser mein, sab free.

| # | Feature | User ko kya milta hai | Phase / Sprint |
| --- | --- | --- | --- |
| 1 | **Correttore codice fiscale** | Galat CF daalo → batata hai kaunsa character galat hai aur sahi hone wale possible codes suggest karta hai (check character se) | Phase 1 / Sprint 3 |
| 2 | **Comuni storici** | Birth date ke hisaab se sahi code: band ho chuke ya merge hue comuni ka purana code (simple calculators sirf aaj ki list use karte hain) | Phase 1 / Sprint 2–3 |
| 3 | **Omocodia explorer** | Kisi bhi omocodic code ko base code mein decode karo, aur possible variants ki list ("omocodia" 700/mo, KD 2) | Phase 1 / Sprint 3 |
| 4 | **Bulk CF — free** | CSV/Excel upload → hazaron codes calculate ya formal verify, sab browser mein (data upload nahi hota). Professionals ke liye bada reason wapas aane ka | Phase 2 |
| 5 | **Live breakdown + "Spiega"** | Har character color-coded aur explained | Phase 1 / Sprint 3 |
| 6 | **PWA (installable app)** | Phone par "Aggiungi a schermata Home", offline bhi chale | Phase 1 / Sprint 5 |
| 7 | **Result card / PDF** | Result ka clean PNG ya PDF download (data URL mein nahi) | Phase 1 / Sprint 3 |
| 8 | **Charts** | TFR har saal kaise badhta hai, stipendio netto ka breakdown (tasse, contributi, netto) | Phase 1–2 |
| 9 | **Confronta offerte** | Do job offers ka stipendio netto side by side | Phase 2 |
| 10 | **Scadenzario fiscale** | Tax deadlines calendar + .ics subscribe ("scadenze fiscali 2026" 1.3K/mo) — retention tool | Phase 2 |
| 11 | **Embeddable widget** | Doosri sites hamara CF calculator laga sakein (brand credit link, nofollow) → brand + backlinks | Phase 2 |
| 12 | **⌘K tool search + dark mode + AA accessibility** | Tez navigation, aankhon ke liye aaram, sab ke liye usable | Phase 1 |

## 18. Retention — user baar baar kyun aaye

Calculator sites par log aksar ek baar aate hain. Fiscometro ka goal hai ke user use bookmark kare, install kare, aur har tax season mein wapas aaye — bina popups ke.

| Lever | Kaise | Kab |
| --- | --- | --- |
| **Ek jagah sab tools** | CF ke baad stipendio, TFR, IVA ke context links ("Ti potrebbe servire anche…") | Phase 1 |
| **Recenti (local)** | Pichle calculations sirf user ke device par, ek click mein dobara | Phase 1 |
| **PWA install** | Teesri visit par chhota inline banner "Installa Fiscometro" (popup nahi, dismiss hone ke baad dobara nahi) | Phase 1 |
| **Scadenzario + .ics** | Calendar app mein tax deadlines subscribe → har mahine yaad aata hai | Phase 2 |
| **Avvisi email (optional)** | Footer/page mein inline form: "Ricevi le novità fiscali" — double opt-in, EU provider, sirf important updates (jaise January ke naye rates) | Phase 2 |
| **Saalana "Novità 2027"** | Har January legge di bilancio ke baad updated tools + ek guide ("Cosa cambia nel 2027") | Har saal |
| **Speed + no annoyance** | Koi popup, auto-video, cookie wall jaisa jhanjhat nahi — log wahin wapas jate hain jahan kaam aasan ho | Hamesha |

Retention ko measure karo: Umami mein returning visitors %, PWA installs, .ics subscriptions.

## 19. AI search + doosre search engines

Google ke saath Bing aur AI assistants (ChatGPT, Perplexity, Claude, Copilot) bhi traffic aur brand mentions laate hain. Asli kaam crawlable HTML aur saaf, citation-worthy content hai; special files sirf chhota bonus hain.

### llms.txt — lagayenge, lekin ummeed kam

- Google ne saaf kaha hai ke Search aur AI Overviews llms.txt use nahi karte: na faida, na nuksan. ([Optimizely summary](https://www.optimizely.com/field-notes/articles/does-llms-txt-work/), [DEV summary of Google's guide](https://dev.to/alifar/google-says-llmstxt-does-not-affect-search-or-ai-overviews-what-seo-teams-should-do-2f81))
- Banane mein 10 minute lagte hain, is liye build-time par auto-generate karo (tools list + guides + Metodologia), bas.

```markdown
# Fiscometro
> Calcolatori fiscali italiani gratuiti: codice fiscale, IVA, TFR, stipendio netto.
> Calcoli nel browser, fonti ufficiali, aggiornato al 2026.

## Strumenti
- [Calcolo codice fiscale](https://fiscometro.com/): calcola il codice fiscale da dati anagrafici
- [Codice fiscale inverso](https://fiscometro.com/codice-fiscale-inverso/): decodifica un codice fiscale
## Metodologia
- [Metodologia e fonti](https://fiscometro.com/metodologia/)
```

### Jo AI citations ke liye sach mein kaam aata hai

- **Answer-first:** har page ka pehla paragraph seedha jawab ("Il codice fiscale ha 16 caratteri…"), phir detail.
- **Facts tables:** rates, thresholds aur month codes saaf HTML tables mein (AI aur featured snippets dono inhe uthate hain).
- **Structured data** (section 9) + consistent brand naam "Fiscometro" har jagah.
- **Entity signals:** `Organization` schema mein `sameAs` (social profiles), "Chi siamo" aur editor page.
- **Brand mentions:** Italian forums/communities par genuine jawab jahan link sach mein madad kare (spam nahi).

### robots.txt — AI crawlers

- **Allow:** Googlebot, Bingbot, Applebot, OAI-SearchBot, ChatGPT-User, PerplexityBot, ClaudeBot. Visibility ke liye answer/search bots ko block nahi karna.
- Training-only bots (jaise GPTBot, Google-Extended) ka faisla tumhara: shuru mein allow (brand visibility zyada), baad mein badal sakte ho.
- Bot names badalte rehte hain — har 6 mahine robots.txt review.

### Bing + IndexNow

- Bing Webmaster Tools mein site add + sitemap submit (day 1). Bing ka index kayi doosre search aur AI products bhi use karte hain, is liye ye skip nahi karna.
- **IndexNow:** har deploy ke baad changed URLs IndexNow API ko ping (CI step) → Bing aur IndexNow wale engines jaldi crawl karte hain.

### Measure

- Google Search Console (AI features ka traffic bhi Performance report mein aata hai), Bing Webmaster Tools.
- Umami referrers: `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `claude.ai` — monthly check.

## 20. Google 2026 updates compliance + security

2026 mein Google ne ab tak Discover core update (Feb), spam update (March), aur do broad core updates (March aur May) roll out kiye hain, aur October 2026 mein AI-content guidance update ki. Har baar message ek hi hai: **log ke liye useful, original content; scale ke liye bekaar pages nahi.**

### Compliance checklist

| Risk (Google policy) | Hamare yahan kahan ho sakta hai | Hal |
| --- | --- | --- |
| Scaled content abuse | Codice catastale ke hazaron programmatic pages, AI se likhe pages | Launch par 10 strong pages; catastale sirf top 500 comuni + unique data; baaki `noindex` |
| Doorway pages | Estero / neonato pages jo same engine use karte hain | Har page ka alag user intent + alag content (stranieri ki process, neonato registration); agar farq na ho to merge |
| Low-effort / unoriginal content (rater guidelines) | Generic intros, rewritten Wikipedia jaisa text | Section 16 ke quality rules + interactive tool + code-generated examples |
| YMYL trust | Tax/salary info | Asli editor, official sources, "Cronologia aggiornamenti", disclaimer |
| Page experience | Ads, heavy JS | Ads result ke neeche, CWV budgets (section 9) |

**Core update ke time:** naye pages ka bada batch core update ke beech mein publish mat karo; GSC mein update dates annotate karo aur 2 hafte baad data dekho.

### Security headers (Caddy/Nginx config)

| Header | Value |
| --- | --- |
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` |
| `Content-Security-Policy` | Pehle `Report-Only` mode mein; allow sirf apna domain + AdSense/CMP + Umami domains |
| `X-Content-Type-Options` | `nosniff` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(), geolocation=()` |
| `X-Frame-Options` / `frame-ancestors` | `SAMEORIGIN` (widget page ke liye alag rule, phase 2) |

Third-party scripts sirf teen: AdSense, CMP, Umami. Koi aur script add karne se pehle approval.

## Sources

- [ISTAT — Codici dei comuni, delle province e delle regioni](https://www.istat.it/it/archivio/6789) (elenco comuni permalink, comuni soppressi)
- [ISTAT — Codici delle unità territoriali estere](https://www.istat.it/en/classification/codes-of-foreign-territorial-units/)
- [ANPR — documentazione (Tabella Comuni, Tabella Stati Esteri)](https://docs.italia.it/projects/anpr/downloads/pdf/bozza)
- [Agenzia delle Entrate — T4 Tabella dei codici catastali dei comuni](https://www.agenziaentrate.gov.it/portale/documents/20143/448384/T4_codicicatastali_comuni_20_01_2020.pdf/d4fa70bd-f4bd-caba-24cb-5cc3611237c0)
- [Agenzia delle Entrate — Verifica partita IVA](https://www.agenziaentrate.gov.it/portale/verifica-partita-iva)
- Keyword aur competitor data: Ahrefs (Italy), 27 Nov 2026 — detail "Italy Codice Fiscale + Tax Tools — A to Z Plan" doc mein.

* [Google Search — Guidance on using generative AI content](https://developers.google.com/search/docs/fundamentals/using-gen-ai-content)
* [Search Engine Land — May 2026 core update complete](https://searchengineland.com/google-may-2026-core-update-rollout-is-now-complete-479119)
* [EU AI Act Article 50 — practical guide](https://artificialintelligenceact.eu/?p=6131%2F) · [DLA Piper — EU AI transparency guidelines (Aug 2026)](https://www.dlapiper.com/en-gl/insights/publications/2026/08/the-eus-new-guidelines-on-ai-transparency)
* [Optimizely — Does llms.txt work?](https://www.optimizely.com/field-notes/articles/does-llms-txt-work/)
* Ahrefs (Italy), 28 Nov 2026: scadenze fiscali 2026 (1.3K), omocodia (700, KD 2)
