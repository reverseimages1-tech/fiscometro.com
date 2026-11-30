# Decisions log

Decisions that change or refine `docs/spec.md`. Newest first.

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
