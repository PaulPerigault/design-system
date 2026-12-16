// Poids transféré (gzip) de chaque page du site de démonstration : HTML, CSS et JS liés.
// Mesure affichée, jamais bloquante (D-106). usage : node tools/demo/weight-demo.mjs <site>
import { isMain } from './is-main.mjs';
import { appendFileSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { gzipSync } from 'node:zlib';
import { pagesOf } from './axe-demo.mjs';

const ASSET = /(?:href|src)="(\/_astro\/[^"]+\.(?:css|js))"/g;

export const gz = (buffer) => gzipSync(buffer, { level: 9 }).length;

/** Octets gzip d'une page : son HTML, puis chaque CSS et JS qu'elle référence (comptés une fois). */
export function pageWeight(dist, path) {
  const file = path.endsWith('.html') ? path : `${path}index.html`;
  const html = readFileSync(join(dist, file));
  const assets = [...new Set([...html.toString('utf8').matchAll(ASSET)].map((m) => m[1]))];
  const parts = { html: gz(html), css: 0, js: 0 };
  for (const asset of assets) {
    parts[asset.endsWith('.css') ? 'css' : 'js'] += gz(readFileSync(join(dist, asset)));
  }
  return { ...parts, total: parts.html + parts.css + parts.js };
}

export function table(dist) {
  const rows = pagesOf(dist)
    .sort()
    .map((path) => ({ path, ...pageWeight(dist, path) }));
  const head =
    '| page | HTML | CSS | JS | total (octets gzip) |\n| --- | ---: | ---: | ---: | ---: |';
  const lines = rows.map((r) => `| ${r.path} | ${r.html} | ${r.css} | ${r.js} | ${r.total} |`);
  return [head, ...lines].join('\n');
}

if (isMain(import.meta.url)) {
  const [site] = process.argv.slice(2);
  if (!site) throw new Error('usage : node tools/demo/weight-demo.mjs <site>');
  const text = table(resolve(site, 'dist'));
  console.log(text);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${text}\n`);
}
