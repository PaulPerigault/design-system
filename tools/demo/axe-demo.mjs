// Audit axe (WCAG 2.2 AA) de chaque page du site de démonstration compilé, en clair et en sombre.
// usage : node tools/demo/axe-demo.mjs <dossier du site>. Échoue (code 1) à la première violation.
import { isMain } from './is-main.mjs';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';
import { CSP_COLLECTOR, siteHeaders } from './headers-demo.mjs';
import {
  focusProblems,
  layoutProblems,
  printProblems,
  shiftProblems,
  spacingProblems,
} from './page-checks-demo.mjs';

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
};

export function pagesOf(dist, dir = '') {
  return readdirSync(join(dist, dir)).flatMap((name) => {
    const rel = join(dir, name);
    if (statSync(join(dist, rel)).isDirectory()) return pagesOf(dist, rel);
    return name === 'index.html'
      ? [`/${dir}${dir ? '/' : ''}`]
      : name === '404.html'
        ? ['/404.html']
        : [];
  });
}

function serve(dist) {
  const headers = siteHeaders(dist);
  return createServer((req, res) => {
    try {
      const path = decodeURIComponent((req.url ?? '/').split('?')[0]);
      const file = join(dist, path.endsWith('/') ? `${path}index.html` : path);
      if (!resolve(file).startsWith(`${dist}/`)) throw new Error('hors du dossier servi');
      res.writeHead(200, {
        ...headers,
        'content-type': TYPES[extname(file)] ?? 'application/octet-stream',
      });
      res.end(readFileSync(file));
    } catch {
      res.writeHead(404).end();
    }
  });
}

async function auditPage(context, base, path, scheme) {
  const page = await context.newPage();
  await page.addInitScript(CSP_COLLECTOR);
  const response = await page.goto(`${base}${path}`);
  const found = [];
  if (!response?.ok()) found.push(`${scheme} ${path} : statut ${response?.status()}`);
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  for (const v of violations)
    found.push(`${scheme} ${path} : ${v.id} (${v.nodes.length}) ${v.help}`);
  found.push(...(await shiftProblems(page, `${scheme} ${path}`)));
  found.push(...(await layoutProblems(page, `${scheme} ${path}`)));
  const violations2 = await page.evaluate(() => window.__csp ?? []);
  found.push(...violations2.map((v) => `${scheme} ${path} : violation de CSP ${v}`));
  found.push(...(await printProblems(page, `${scheme} ${path}`)));
  found.push(...(await focusProblems(page, `${scheme} ${path}`)));
  found.push(...(await spacingProblems(page, `${scheme} ${path}`)));
  await page.close();
  return found;
}

async function main(site) {
  const dist = resolve(site, 'dist');
  const server = serve(dist).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  const problems = [];
  for (const scheme of ['light', 'dark']) {
    const context = await browser.newContext({
      colorScheme: scheme,
      viewport: { width: 320, height: 800 },
    });
    for (const path of pagesOf(dist))
      problems.push(...(await auditPage(context, base, path, scheme)));
    await context.close();
  }
  await browser.close();
  server.close();
  console.log(`axe : ${pagesOf(dist).length} pages x 2 thèmes, ${problems.length} violation(s)`);
  for (const line of problems) console.error(line);
  if (problems.length > 0) process.exit(1);
}

if (isMain(import.meta.url)) {
  const [site] = process.argv.slice(2);
  if (!site) throw new Error('usage : node tools/demo/axe-demo.mjs <site>');
  await main(site);
}
