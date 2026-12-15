// `npm run launch` : échoue tant qu'un champ « À COMPLÉTER » reste dans le site.
// À lancer avant la mise en ligne ; `verify` ne l'appelle pas (le gabarit en contient par nature).
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOTS = ['src', 'infra', 'worker'];
const SKIPPED = new Set(['target', 'node_modules', '.terraform', 'build']);
const MARKERS = /À COMPLÉTER|A_COMPLETER/;

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIPPED.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

const found = [];
for (const root of ROOTS) {
  for (const file of walk(root)) {
    readFileSync(file, 'utf8')
      .split('\n')
      .forEach((line, index) => {
        if (MARKERS.test(line)) found.push(`${file}:${index + 1}`);
      });
  }
}

if (found.length > 0) {
  console.error(`${found.length} champ(s) à compléter avant la mise en ligne :`);
  for (const place of found) console.error(`  ${place}`);
  process.exit(1);
}
console.log('aucun champ à compléter');
