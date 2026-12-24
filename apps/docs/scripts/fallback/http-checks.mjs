/** Contrôles HTTP : le serveur doit répondre comme le décrit `dist/_headers`. */
import { REQUIRED_HEADERS } from '../headers/policy.mjs';

const OK = 200;
const MOVED = 301;
const NOT_FOUND = 404;
const MISSING_ASSET = '/_astro/pp-absent.js';

/**
 * @param {string} text contenu de `_headers`
 * @returns {Record<string, Record<string, string>>} chemin, puis nom en minuscules
 */
export function parseHeadersFile(text) {
  const rules = {};
  let current;
  for (const line of text.split('\n').filter(Boolean)) {
    if (!line.startsWith(' ')) {
      current = rules[line] = {};
      continue;
    }
    const [name, ...value] = line.trim().split(': ');
    current[name.toLowerCase()] = value.join(': ');
  }
  return rules;
}

/**
 * @param {string} path
 * @param {Record<string, unknown>} actual
 * @param {[string, string | undefined][]} expected
 */
function differences(path, actual, expected) {
  return expected
    .filter(([name, value]) => value === undefined || actual[name] !== value)
    .map(([name]) => `${path} : en-tête ${name} différent de _headers (${actual[name]})`);
}

/**
 * Chemins demandés, avec leur statut et leurs en-têtes propres.
 * @param {ReturnType<typeof parseHeadersFile>} rules
 * @param {{ asset: string, notFound: string }} site
 */
function cases(rules, { asset, notFound }) {
  const own = (rule) => [['cache-control', rules[rule]?.['cache-control']]];
  return [
    { path: '/', status: OK, extra: [['cache-control', 'no-cache']] },
    { path: asset, status: OK, extra: own('/_astro/*') },
    { path: '/sw.js', status: OK, extra: own('/sw.js') },
    { path: '/pp-absent', status: NOT_FOUND, body: notFound },
    { path: MISSING_ASSET, status: NOT_FOUND, body: notFound, uncached: true },
    { path: '/_headers', status: NOT_FOUND, body: notFound },
    { path: '/_redirects', status: NOT_FOUND, body: notFound },
    { path: '/index.html', status: MOVED, extra: [['location', '/']] },
  ];
}

/**
 * @param {(path: string) => Promise<{ status: number, headers: object, body: string }>} get
 * @param {{ headers: string, asset: string, notFound: string }} site
 * @returns {Promise<string[]>} échecs
 */
export async function checkHttp(get, site) {
  const rules = parseHeadersFile(site.headers);
  const shared = REQUIRED_HEADERS.map((name) => name.toLowerCase()).map((name) => [
    name,
    rules['/*']?.[name],
  ]);
  const failures = [];
  for (const { path, status, body, uncached, extra = [] } of cases(rules, site)) {
    const answer = await get(path);
    if (answer.status !== status) failures.push(`${path} : statut ${answer.status}`);
    if (body !== undefined && answer.body !== body) failures.push(`${path} : corps ≠ 404.html`);
    if (uncached && answer.headers['cache-control'] !== undefined) {
      failures.push(`${path} : cache-control posé sur une 404`);
    }
    failures.push(...differences(path, answer.headers, [...shared, ...extra]));
  }
  return failures;
}
