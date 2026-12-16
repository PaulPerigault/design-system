// `npm run launch` : échoue si une règle d'`openingHours` de src/site.ts n'est pas lisible par la page
// contact (elle resterait dans les données structurées sans s'afficher). Format lu : `Mo-Fr 09:00-18:00`.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const RULE = /^(Mo|Tu|We|Th|Fr|Sa|Su)(?:-(Mo|Tu|We|Th|Fr|Sa|Su))?\s+\d{2}:\d{2}-\d{2}:\d{2}$/;
const LINE = /^\s*openingHours:\s*\[([^\]]*)\]/m;

/** Règles d'`openingHours` du texte de site.ts que la page ne sait pas afficher. */
export function unreadableRules(siteTs) {
  const list = LINE.exec(siteTs)?.[1] ?? '';
  return [...list.matchAll(/'([^']*)'|"([^"]*)"/g)]
    .map((match) => match[1] ?? match[2])
    .filter((rule) => !RULE.test(rule.trim()));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const bad = unreadableRules(readFileSync('src/site.ts', 'utf8'));
  if (bad.length > 0) {
    console.error(`${bad.length} horaire(s) non affichable(s) sur la page contact :`);
    for (const rule of bad) console.error(`  ${rule} (format attendu : Mo-Fr 09:00-18:00)`);
    process.exit(1);
  }
  console.log('horaires lisibles');
}
