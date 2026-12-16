// Cherche, dans chaque page compilée, un script ou un style en ligne qu'une CSP stricte bloquerait.
// Les données structurées `application/ld+json` ne s'exécutent pas : elles sont admises.
// usage : node tools/demo/csp-demo.mjs <site>. Échoue (code 1) à la première trouvaille.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pagesOf } from './axe-demo.mjs';

const INLINE_SCRIPT = /<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>/g;
const INLINE_STYLE_TAG = /<style[\s>]/g;
const STYLE_ATTRIBUTE = /\sstyle="/g;

/** Constats d'une page HTML : un par motif trouvé. */
export function inlineFindings(html) {
  return [
    ...(html.match(INLINE_SCRIPT) ?? []).map((t) => `script en ligne : ${t}`),
    ...(html.match(INLINE_STYLE_TAG) ?? []).map(() => 'balise style en ligne'),
    ...(html.match(STYLE_ATTRIBUTE) ?? []).map(() => 'attribut style en ligne'),
  ];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [site] = process.argv.slice(2);
  if (!site) throw new Error('usage : node tools/demo/csp-demo.mjs <site>');
  const dist = resolve(site, 'dist');
  const problems = pagesOf(dist).flatMap((path) => {
    const file = path.endsWith('.html') ? path : `${path}index.html`;
    return inlineFindings(readFileSync(join(dist, file), 'utf8')).map((f) => `${path} : ${f}`);
  });
  console.log(`csp : ${pagesOf(dist).length} pages, ${problems.length} constat(s)`);
  for (const line of problems) console.error(line);
  if (problems.length > 0) process.exit(1);
}
