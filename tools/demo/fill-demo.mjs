// Remplit un site client généré avec une entreprise fictive (Atelier Roche, reliure, Angers).
// usage : node tools/demo/fill-demo.mjs <site>. Toute valeur est inventée : aucune donnée réelle.
import { isMain } from './is-main.mjs';
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { PAGES } from './content.mjs';
import { FAQ, POST, PRICING, TESTIMONIALS } from './content-data.mjs';
import { LEGAL, MAIL } from './legal.mjs';

const ORIGIN = 'https://atelier-roche.example';

export const edit = (root, rel, pairs) => {
  const path = join(root, rel);
  let text = readFileSync(path, 'utf8');
  for (const [from, to] of pairs) {
    if (!text.includes(from)) throw new Error(`${rel} : motif absent : ${from.slice(0, 40)}`);
    text = text.replaceAll(from, to);
  }
  writeFileSync(path, text);
};

/** Remplit le site généré dans `root`. */
export function fill(root) {
  edit(root, 'src/site.ts', [
    ['À COMPLÉTER : nom du site', 'Atelier Roche'],
    [
      'À COMPLÉTER : une phrase qui dit ce que fait l’entreprise, pour qui.',
      'Reliure et restauration de livres, à Angers.',
    ],
    ['À COMPLÉTER : adresse de contact', MAIL],
    ['À COMPLÉTER : invitation à écrire', 'Un devis sous deux jours'],
    [
      'À COMPLÉTER : ce que le visiteur obtient en écrivant, et sous quel délai.',
      'Décrivez votre livre, je réponds avec un prix fixe.',
    ],
    ["  // telephone: '+33 1 23 45 67 89',", "  telephone: '+33 2 00 00 00 00',"],
    ["  // openingHours: ['Mo-Fr 09:00-18:00'],", "  openingHours: ['Tu-Fr 09:00-18:00'],"],
    ["    // { label: 'Blog', href: '/blog/' },", "    { label: 'Blog', href: '/blog/' },"],
    ["    // { label: 'FAQ', href: '/faq/' },", "    { label: 'FAQ', href: '/faq/' },"],
  ]);
  for (const [name, text] of Object.entries(PAGES))
    writeFileSync(join(root, 'src/content/pages', name), text);
  for (const [name, pairs] of Object.entries(LEGAL)) edit(root, `src/content/pages/${name}`, pairs);
  writeFileSync(join(root, 'src/faq.ts'), FAQ);
  writeFileSync(join(root, 'src/pricing.ts'), PRICING);
  writeFileSync(join(root, 'src/testimonials.ts'), TESTIMONIALS);
  rmSync(join(root, 'src/content/blog/premier-article.md'));
  writeFileSync(join(root, 'src/content/blog/entretenir-un-livre-ancien.md'), POST);
  edit(root, 'worker/wrangler.toml', [
    ['ALLOWED_ORIGIN = "A_COMPLETER"', `ALLOWED_ORIGIN = "${ORIGIN}"`],
    ['SITE_URL = "A_COMPLETER"', `SITE_URL = "${ORIGIN}"`],
    ['MAIL_TO = "A_COMPLETER"', `MAIL_TO = "${MAIL}"`],
    ['MAIL_FROM = "A_COMPLETER"', 'MAIL_FROM = "site@atelier-roche.example"'],
  ]);
}

if (isMain(import.meta.url)) {
  const [root] = process.argv.slice(2);
  if (!root) throw new Error('usage : node tools/demo/fill-demo.mjs <site>');
  fill(root);
  console.log('site de démonstration rempli');
}
