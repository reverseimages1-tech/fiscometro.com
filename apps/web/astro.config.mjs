// @ts-check
import { defineConfig } from 'astro/config';
import preact from '@astrojs/preact';
import mdx from '@astrojs/mdx';
import tailwindcss from '@tailwindcss/vite';

// Static site: every page is plain HTML, JS only in Preact islands (spec §2).
export default defineConfig({
  site: 'https://fiscometro.com',
  output: 'static',
  trailingSlash: 'always',
  build: { format: 'directory' },
  integrations: [preact(), mdx()],
  vite: {
    plugins: [tailwindcss()],
  },
});
