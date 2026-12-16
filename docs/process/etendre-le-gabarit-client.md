# Étendre le gabarit client

Pour qui modifie `packages/create/templates/client` : ajouter une page, un composant ou un
réglage sans casser les sites générés. Tout ce qui suit est vérifié par le job `demo` de la CI.

## Règles du gabarit

- Le gabarit n'emploie que des composants de `@paulperigault/astro` : un composant du dépôt peut
  y servir dès qu'il est dans `packages/astro` (le job `demo` compile avec les paquets du dépôt) ;
  `create` et `astro` sortent ensemble à la release.
- Aucun style, script ou attribut `style` en ligne : la CSP livrée (`public/_headers`) les bloque.
  Un script de composant devient un fichier externe (`assetsInlineLimit: 0` dans `astro.config.mjs`).
- Tout texte à remplir par le prestataire porte « À COMPLÉTER » ; `npm run launch` échoue tant
  qu'il en reste. Un contenu facultatif (témoignages, blog) est une liste vide, pas un marqueur.
- Fichier de moins de 120 lignes, aucun nombre magique, ESLint du dépôt (le gabarit est lu par
  les mêmes règles). Un fichier caché s'écrit avec `_` (`_gitignore`), deux `_` pour un `_`
  littéral (`__headers`).

## Ajouter une page

1. Page Markdown : `src/content/pages/<nom>.md` (titre de 70 signes, description de 160). L'adresse
   est `/<nom>/`. Elle entre au plan du site seule.
2. Page `.astro` : `src/pages/<nom>.astro` avec `Base`. Une page à ne pas indexer passe
   `noindex`. Une page `.astro` facultative s'ajoute à `ROUTES` de `src/pages/sitemap.xml.ts`
   (`import.meta.glob`), pour ne pas figurer au plan si le prestataire la supprime.
3. Lien de navigation : `nav` de `src/site.ts` (décommenté par le prestataire si optionnel).
4. Fil d'Ariane : automatique ; une rubrique intermédiaire s'ajoute à `SECTIONS` de
   `src/lib/crumbs.ts`.

## Ajouter un composant au gabarit

1. Le composant existe dans `packages/astro` (page de documentation, registre, tests).
2. L'employer dans une page ou `Base.astro`. Si ses données viennent d'un fichier propre
   (`src/pricing.ts`, `src/testimonials.ts`), l'écrire en TypeScript typé, avec des marqueurs
   « À COMPLÉTER » ou une liste vide.
3. Donner un contenu fictif dans `tools/demo/content*.mjs` et `tools/demo/fill-demo.mjs` : le
   remplissage échoue si un motif du gabarit a disparu, ce qui signale un oubli.

## Vérifier

```sh
node tools/demo/build-demo.mjs /tmp/demo        # génère, remplit, compile, gardes, launch, doctor
node tools/demo/axe-demo.mjs /tmp/demo          # axe, 320 px, clair et sombre, CSP rejouée
node tools/demo/smoke-demo.mjs /tmp/demo        # titres, canoniques, liens, plan du site, flux
npm run check:size && npx vitest run --project @paulperigault/create
```

Les mêmes commandes tournent en CI (job `demo`). Un défaut trouvé là se corrige dans le gabarit,
pas dans le contrôle.

## Worker

`packages/create/templates/client/worker` est hors de l'espace de travail Cargo et a son propre
`Cargo.lock`. Avec la chaîne de `rust-toolchain.toml` : `cargo fmt --check`, `cargo clippy
--all-targets --locked -- -D warnings`, `cargo clippy --target wasm32-unknown-unknown --locked --
-D warnings`, `cargo test --locked`. Toute logique va dans un module pur (`cors.rs`, `pipeline.rs`,
`newsletter.rs`) testable sur l'hôte ; `runtime.rs` reste une colle mince.
