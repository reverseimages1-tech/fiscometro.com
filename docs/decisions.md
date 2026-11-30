# Decisions log

Decisions that change or refine `docs/spec.md`. Newest first.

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
