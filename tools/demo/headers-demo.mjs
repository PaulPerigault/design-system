// En-têtes du fichier `_headers` (Cloudflare Pages) du site compilé, rejoués par le serveur de test.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

/** En-têtes du bloc `/*` d'un fichier `_headers` : une ligne `Nom: valeur` indentée par en-tête. */
export function headersOf(text) {
  const block = text.split(/\n(?=\S)/).find((part) => /^\/\*\s*(\n|$)/.test(part)) ?? '';
  return Object.fromEntries(
    block
      .split('\n')
      .slice(1)
      .filter((line) => /^\s+[A-Za-z-]+:/.test(line))
      .map((line) => {
        const at = line.indexOf(':');
        return [line.slice(0, at).trim(), line.slice(at + 1).trim()];
      }),
  );
}

export function siteHeaders(dist) {
  const file = join(dist, '_headers');
  return existsSync(file) ? headersOf(readFileSync(file, 'utf8')) : {};
}

/** Script d'initialisation : collecte les violations de CSP dans `window.__csp`. */
export const CSP_COLLECTOR = `window.__csp = [];
document.addEventListener('securitypolicyviolation', (e) =>
  window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));`;
