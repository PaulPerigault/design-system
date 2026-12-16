import { defineConfig } from 'astro/config';

// Site statique : aucune page rendue à la demande, un seul petit script (bascule de thème), aucun autre JS par défaut.
// `SITE_URL` donne l'adresse publique (canonique, plan du site) ; la valeur par défaut est fictive.
export default defineConfig({
  output: 'static',
  site: process.env.SITE_URL ?? 'https://exemple.invalid',
});
