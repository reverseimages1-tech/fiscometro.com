// Performance budget gate (spec §9): per page, JS <= 50 KB gz, CSS <= 30 KB gz, <= 3 preloaded fonts.
// Counts every script a page loads: external modules (with their static imports),
// island component and renderer chunks, and inline scripts. Run after `astro build`.
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = resolve(import.meta.dirname, '../dist');
const BUDGET = { js: 50 * 1024, css: 30 * 1024, fontPreloads: 3 };

const gz = (buffer) => gzipSync(buffer, { level: 9 }).length;
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const distPath = (url) => join(DIST, url.split('?')[0]);

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

/** Adds a JS file and its static relative imports (not dynamic import()) to `seen`. */
function collectModule(file, seen) {
  if (seen.has(file)) return;
  seen.add(file);
  const code = readFileSync(file, 'utf8');
  const staticImport =
    /(?:^|[;\s}])(?:import|export)\s*(?:[\w$*{}\s,]*?from\s*)?["'](\.{1,2}\/[^"']+\.js)["']/g;
  for (const match of code.matchAll(staticImport)) {
    collectModule(resolve(dirname(file), match[1]), seen);
  }
}

const attrValues = (html, regex) => [...html.matchAll(regex)].map((m) => m[1]);

let failed = false;
const rows = [];

for (const file of htmlFiles(DIST)) {
  const html = readFileSync(file, 'utf8');
  const modules = new Set();
  const entries = [
    ...attrValues(html, /<script[^>]*\ssrc="([^"]+)"/g),
    ...attrValues(html, /<link[^>]*rel="modulepreload"[^>]*href="([^"]+)"/g),
    ...attrValues(html, /\s(?:component|renderer|before-hydration)-url="([^"]+)"/g),
  ].filter((url) => url.startsWith('/'));
  for (const url of entries) collectModule(distPath(url), modules);

  const inlineJs = attrValues(
    html,
    /<script(?![^>]*\ssrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g,
  );
  const js =
    [...modules].reduce((sum, f) => sum + gz(readFileSync(f)), 0) +
    inlineJs.reduce((sum, code) => sum + gz(Buffer.from(code)), 0);

  const css =
    attrValues(html, /<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"/g)
      .filter((url) => url.startsWith('/'))
      .reduce((sum, url) => sum + gz(readFileSync(distPath(url))), 0) +
    attrValues(html, /<style[^>]*>([\s\S]*?)<\/style>/g).reduce(
      (sum, code) => sum + gz(Buffer.from(code)),
      0,
    );

  const fonts = (html.match(/<link[^>]*rel="preload"[^>]*as="font"/g) ?? []).length;
  const page = `/${relative(DIST, file)
    .replaceAll('\\', '/')
    .replace(/index\.html$/, '')}`;
  const over = js > BUDGET.js || css > BUDGET.css || fonts > BUDGET.fontPreloads;
  failed ||= over;
  rows.push({ page, js: kb(js), css: kb(css), fonts, status: over ? 'OVER BUDGET' : 'ok' });
}

console.table(rows);
console.log(
  `Budget per page: JS ${kb(BUDGET.js)} gz, CSS ${kb(BUDGET.css)} gz, font preloads ${BUDGET.fontPreloads}`,
);
if (failed) {
  console.error('Performance budget exceeded.');
  process.exit(1);
}
