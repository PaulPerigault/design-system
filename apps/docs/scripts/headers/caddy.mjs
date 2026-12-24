/** @typedef {import('./policy.mjs').Header} Header */
/** @typedef {import('./policy.mjs').HeaderRule} HeaderRule */
/** @typedef {import('./policy.mjs').Redirect} Redirect */

const ROOT_PATH = '/*';
const TAB = '\t';
// Caddy interprète `{…}` comme un paramètre, et une chaîne entre accents graves n'a pas d'échappement.
const UNSAFE_VALUE = /[`{}]/;

// Caddy remplace `{$NOM:défaut}` avant de lire le fichier : le contrôle en CI change ces valeurs.
const GLOBAL_OPTIONS = [
  'admin off',
  'key_type p384',
  'http_port {$FALLBACK_HTTP_PORT:80}',
  'https_port {$FALLBACK_HTTPS_PORT:443}',
  '{$FALLBACK_ISSUER:cert_issuer acme}',
];

// X25519 reste offert aux clients sans ML-KEM ; TLS 1.3 empêche de forcer ce repli.
const TLS = ['protocols tls1.3 tls1.3', 'curves x25519mlkem768 x25519'];

// `file_server` n'envoie pas de Cache-Control : un navigateur pourrait garder une page périmée.
// Les règles propres à un chemin, écrites après, remplacent cette valeur.
const DEFAULT_CACHE = 'header Cache-Control `no-cache`';

/** @param {Header} header */
function setHeader([name, value]) {
  if (UNSAFE_VALUE.test(value)) throw new Error(`${name} : valeur non représentable pour Caddy`);
  return `${name} \`${value}\``;
}

/**
 * @param {string} head
 * @param {string[]} lines
 * @returns {string[]}
 */
function block(head, lines) {
  return [head ? `${head} {` : '{', ...lines.map((line) => `${TAB}${line}`), '}'];
}

/** @param {HeaderRule} rule */
function headerLines({ path, headers }) {
  const matcher = path === ROOT_PATH ? '' : `${path} `;
  return headers.map((header) => `header ${matcher}${setHeader(header)}`);
}

/**
 * `route` garde l'ordre écrit (Caddy trie les directives sinon).
 * @param {HeaderRule[]} rules
 * @param {Redirect[]} redirects
 */
function siteRoute(rules, redirects) {
  return block('route', [
    DEFAULT_CACHE,
    ...rules.flatMap(headerLines),
    ...redirects.map(({ from, to, status }) => `redir ${from} ${to} ${status}`),
    ...block('file_server', ['hide _headers _redirects']),
  ]);
}

/**
 * Page 404 avec les en-têtes de `/*`, sans le cache long d'un actif absent.
 * @param {HeaderRule[]} rules
 */
function errorRoute(rules) {
  const shared = rules.filter((rule) => rule.path === ROOT_PATH);
  const route = block('route', [
    ...shared.flatMap(headerLines),
    'header -Cache-Control',
    'rewrite * /404.html',
    'file_server',
  ]);
  return block('handle_errors', route);
}

/**
 * Caddyfile complet (Caddy 2.11).
 * @param {HeaderRule[]} rules
 * @param {Redirect[]} redirects
 * @returns {string}
 */
export function render(rules, redirects) {
  const site = block('{$FALLBACK_SITE:design.paulperigault.dev}', [
    'root * "{$FALLBACK_ROOT:apps/docs/dist}"',
    ...block('tls', TLS),
    ...siteRoute(rules, redirects),
    ...errorRoute(rules),
  ]);
  return [...block('', GLOBAL_OPTIONS), '', ...site].join('\n').concat('\n');
}
