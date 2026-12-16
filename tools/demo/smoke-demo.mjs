// Contrôles de cohérence du site de démonstration compilé : plan du site, titres, description,
// canonique, données structurées, flux RSS et liens internes. usage : node tools/demo/smoke-demo.mjs <site>
import { isMain } from './is-main.mjs';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pagesOf } from './axe-demo.mjs';

const TITLE_MAX = 70;
const DESCRIPTION_MAX = 160;
const pick = (html, pattern) => [...html.matchAll(pattern)].map((m) => m[1]);
const fileOf = (path) => (path.endsWith('.html') ? path : `${path}index.html`);

const validJson = (text) => {
  try {
    JSON.parse(text);
    return true;
  } catch {
    return false;
  }
};

/** Constats d'une page : un h1, langue, titre et description bornés, canonique, JSON-LD valide. */
export function pageProblems(html, path) {
  const title = pick(html, /<title>([^<]*)<\/title>/g)[0] ?? '';
  const description = pick(html, /<meta name="description" content="([^"]*)"/g)[0] ?? '';
  const notFound = path === '/404.html';
  const rules = [
    ['attribut lang absent', !/<html[^>]*\slang="[a-z]{2}/.test(html)],
    [`titre absent ou trop long (${title.length})`, title === '' || title.length > TITLE_MAX],
    [
      'description absente ou trop longue',
      description === '' || description.length > DESCRIPTION_MAX,
    ],
    ['il faut exactement un h1', !notFound && pick(html, /<h1[\s>]/g).length !== 1],
    ['canonique absente', !notFound && !/<link rel="canonical"/.test(html)],
    [
      'JSON-LD invalide',
      pick(html, /<script type="application\/ld\+json">([^<]*)<\/script>/g).some(
        (j) => !validJson(j),
      ),
    ],
  ];
  return rules.filter(([, failed]) => failed).map(([message]) => message);
}

/** Chemins internes (`/x/`) cités par `href`, sans ancre ni fichier statique. */
export function internalLinks(html) {
  return [...new Set(pick(html, /href="(\/[^"#?]*)"/g))].filter(
    (l) => !/\.[a-z0-9]+$/.test(l) || l.endsWith('.html'),
  );
}

function pagesAndLinks(dist) {
  return pagesOf(dist).flatMap((path) => {
    const html = readFileSync(join(dist, fileOf(path)), 'utf8');
    const broken = internalLinks(html).filter((link) => !existsSync(join(dist, fileOf(link))));
    return [
      ...pageProblems(html, path).map((p) => `${path} : ${p}`),
      ...broken.map((link) => `${path} : lien cassé ${link}`),
    ];
  });
}

function feedsProblems(dist) {
  const sitemap = readFileSync(join(dist, 'sitemap.xml'), 'utf8');
  const missing = pick(sitemap, /<loc>https?:\/\/[^/]+(\/[^<]*)<\/loc>/g).filter(
    (loc) => !existsSync(join(dist, fileOf(loc))),
  );
  const rss = readFileSync(join(dist, 'rss.xml'), 'utf8');
  return [
    ...missing.map((loc) => `plan du site : ${loc} n'existe pas`),
    ...(rss.startsWith('<?xml') && rss.includes('<item>') ? [] : ['rss.xml vide ou invalide']),
  ];
}

export const problemsOf = (dist) => [...pagesAndLinks(dist), ...feedsProblems(dist)];

if (isMain(import.meta.url)) {
  const [site] = process.argv.slice(2);
  if (!site) throw new Error('usage : node tools/demo/smoke-demo.mjs <site>');
  const problems = problemsOf(resolve(site, 'dist'));
  console.log(`smoke : ${problems.length} problème(s)`);
  for (const line of problems) console.error(line);
  if (problems.length > 0) process.exit(1);
}
