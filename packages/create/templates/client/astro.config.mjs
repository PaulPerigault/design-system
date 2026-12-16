import { defineConfig } from 'astro/config';

// Site statique : aucune page rendue à la demande, un seul petit script (bascule de thème),
// aucun autre JS par défaut.
// `SITE_URL` donne l'adresse publique (canonique, plan du site) ; la valeur par défaut est fictive.
export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL ?? 'https://exemple.invalid',
  // Ni CSS ni script en ligne : une CSP stricte (`script-src` et `style-src` sans `unsafe-inline`)
  // ne bloque rien. `tools/demo` du dépôt du design system vérifie l'absence de script en ligne.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
