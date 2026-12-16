# @paulperigault/create

CLI pour créer un site Astro qui consomme le design system, ajouter des composants
`@paulperigault/astro`, les éjecter dans le projet ou les comparer au paquet.

Publié sur npmjs. Série `0.x` : l'API peut changer d'une version à l'autre, lire le
[CHANGELOG](https://github.com/PaulPerigault/design-system/blob/main/packages/create/CHANGELOG.md)
avant une mise à jour.

Node 24 ou plus récent. Aucune installation préalable : `npm create` et `npx` téléchargent le
paquet.

## Utilisation

```bash
npm create @paulperigault <dossier>
npx @paulperigault/create create <dossier>
npx @paulperigault/create add <élément>
npx @paulperigault/create eject <élément>
npx @paulperigault/create diff <élément>
npx @paulperigault/create doctor <dossier>
```

`<dossier>` seul est un raccourci de `create <dossier>`. Le nom d'un élément est celui du registre
de `@paulperigault/astro` ou son titre, sans tenir compte de la casse.

## Options

- `--dry-run` : liste les écritures sans rien écrire (`create`, `add`, `eject`)
- `--from <dossier>` : racine d'un paquet `@paulperigault/astro` hors de `node_modules`
  (`add`, `eject`, `diff`)
- `--out <dossier>` : dossier cible des copies (`eject`, défaut : `src/components/pp`)
- `--force` : écrase les copies existantes et l'entrée du verrou (`eject`)
- `--accent-hue <degrés>` : teinte d'accent du site, en degrés OKLCH de 0 à 360 (`create`)
- `--font-stack <pile>` : pile de familles de la police de texte du site (`create`)
- `--strict` : un avertissement vaut aussi un échec (`doctor`)
- `--client` : site de livraison pour un client (voir ci-dessous) (`create`)
- `-h`, `--help` : affiche l'aide
- `-v`, `--version` : affiche la version

Une option appliquée à une commande qui ne la prend pas est refusée (code `2`).

## Commandes

### `create <dossier>`

Génère un site Astro à partir du gabarit `templates/site/`. Refuse un dossier qui existe et n'est
pas vide, même avec `--force` (code `1`).

Le site généré contient :

- `package.json` avec `@paulperigault/css`, `@paulperigault/tokens` et `astro` en dépendances,
  `@paulperigault/guards`, `husky`, `@commitlint/cli` et `@commitlint/config-conventional` en
  `devDependencies`, toutes en versions exactes (`templates/versions.json`)
- les scripts `dev`, `build`, `preview`, `guard` (`pp-guards all`), `verify`
  (`npm run guard && astro build`) et `prepare` (`husky`)
- `pp-guards.config.json`, une mise en page `src/layouts/Base.astro` qui importe
  `@paulperigault/css`, et une page d'accueil
- un hook Husky `commit-msg`, la configuration commitlint, un workflow GitHub Actions
  (`npm ci --ignore-scripts` puis `npm run verify`), `.gitignore` et `.npmrc`

Les fichiers du gabarit préfixés par `_` perdent ce préfixe à l'écriture (`_gitignore` devient
`.gitignore`). Le nom du paquet npm est dérivé du nom du dossier.

Après l'écriture, la commande affiche les étapes suivantes : `cd`, `git init`, `npm install`,
`npm run dev`, `npm run verify`. Il faut commiter `package-lock.json` avant la première CI.

#### Teinte d'accent et pile de police

`--accent-hue <degrés>` et `--font-stack <pile>` personnalisent le site. Sans option, le site
généré est identique octet pour octet à celui du gabarit. Avec l'une des deux, la commande écrit
`src/styles/pp-theme.css` et ajoute son import à `src/layouts/Base.astro`, après celui de
`@paulperigault/css`. La feuille surcharge les variables du thème, sans dépendance ajoutée :

- teinte : `--pp-color-accent`, `--pp-color-accent-text`, `--pp-color-on-accent`, `--pp-color-focus`, `--pp-color-status-running`, `--pp-color-status-info` et `--pp-chart-1` à `--pp-chart-6`, en `light-dark(clair, sombre)`,
  dérivés par le code de `@paulperigault/tokens` (embarqué, compilé, dans `dist/vendor/tokens/`) ;
  les contrastes sont contrôlés à la dérivation ;
- pile : `--pp-font-family-sans`. La police est servie par le projet, hors du paquet.

Les valeurs sont validées par les règles du build de `tokens` : une teinte hors de 0 à 360 ou non
numérique, une pile vide, trop longue ou qui contient `;`, des accolades, `url(`, `@import` ou un
retour à la ligne est refusée avec un message, et la commande n'écrit rien (code `2`). Ces options
ne s'appliquent qu'à `create`.

Codes : `0` écrit (ou plan affiché avec `--dry-run`), `1` dossier non vide ou conflit, `2` usage.

#### `create <dossier> --client`

Ajoute au site de base un site de livraison complet, sans déploiement :

- pages en Markdown (`src/content/pages/*.md`, collection Astro validée) : accueil, services,
  tarifs (offres dans `src/pricing.ts`), à propos, mentions légales, confidentialité ; FAQ
  (`src/faq.ts`) ; témoignages (`src/testimonials.ts`) ; page 404 ;
- blog en Markdown (`src/content/blog`, liste paginée, flux `/rss.xml`) et inscription à la
  lettre d'information ;
- formulaire de contact natif (sans JavaScript), reçu par un Worker Cloudflare en Rust (`worker/` :
  validation, piège, limitation de débit, Turnstile facultatif, interface `Mailer`, tests
  `cargo test`, secret hors du dépôt) ;
- pages légales en modèles à compléter ;
- SEO : titre, description, adresse canonique, Open Graph, données structurées (LocalBusiness,
  fil d'Ariane, FAQ), `sitemap.xml`, `robots.txt` ;
- `public/_headers` : CSP stricte, `nosniff`, `Referrer-Policy`, `Permissions-Policy` ;
- infrastructure OpenTofu pour Cloudflare (`infra/` : Pages, domaine, DNS, route du Worker) ;
- `npm run launch` échoue tant qu'un champ « À COMPLÉTER » reste dans le site ; `LIVRAISON.md`
  donne la liste de contrôle ; `create doctor` vérifie le résultat.

Rien n'est appliqué ni déployé : `tofu apply` et `wrangler deploy` restent des gestes humains.

### `add <élément>`

Ajoute `@paulperigault/astro` aux `dependencies` du `package.json` du dossier courant, à la
version installée, sauf s'il figure déjà dans `dependencies` ou `devDependencies`. Affiche ensuite
un extrait d'import par fichier `.astro` de l'élément, et les éléments requis du registre :

```text
import Stack from '@paulperigault/astro/Stack.astro';
```

Un avertissement signale un import que le champ `exports` du paquet ne couvre pas.

Codes : `0` succès, `1` `package.json` absent ou inutilisable, `2` usage ou élément introuvable
dans le paquet installé.

### `eject <élément>`

Copie les sources de l'élément dans le projet : `src/layout/Stack.astro` du paquet devient
`<out>/layout/Stack.astro`. Les copies sont inscrites dans `pp-ds.lock.json` avec leur empreinte.
La commande affiche l'import de la copie, relatif à `src/`.

Sans `--force`, elle refuse un élément déjà présent dans le verrou ou un fichier cible existant.

Codes : `0` succès, `1` conflit ou verrou illisible, `2` usage, élément introuvable ou paquet
absent.

### `diff <élément>`

Compare, en lecture seule, la copie éjectée au paquet installé. L'élément doit figurer dans
`pp-ds.lock.json`. La commande affiche les versions de la copie et du paquet, puis une ligne
`<statut> <fichier>` par différence. Statuts : `ajouté`, `supprimé`, `modifié`, avec l'origine
`(local)`, `(paquet)` ou `(local, paquet)` quand l'empreinte du verrou permet de la déterminer.

Codes : `0` identique, `1` différences, `2` usage ou élément non éjecté.

### `doctor <dossier>`

Vérifie, en lecture seule, un site généré : fichiers obligatoires (`astro.config.mjs`,
`src/site.ts`, `src/layouts/Base.astro`, `pp-guards.config.json`), `package.json` lisible,
attribut `style` en ligne dans les `.astro` (la CSP stricte l'ignore), puis, en avertissements,
`package-lock.json`, page 404, pages `robots.txt` et `sitemap.xml`, paquets `@paulperigault/*`
restés à `0.0.0`, fichiers contenant un marqueur « À COMPLÉTER » et, si `dist/` existe,
`index.html`, `sitemap.xml` ou `rss.xml` qui portent l'adresse fictive `exemple.invalid` (site construit
sans `SITE_URL`). Le style en ligne est cherché dans les `.astro`, `.md` et `.mdx`.
Une ligne par constat : `ok`, `avert` ou `erreur`.

Codes : `0` aucune erreur, `1` erreur (ou avertissement avec `--strict`), `2` dossier introuvable.

## `pp-ds.lock.json`

Créé à la racine du projet par `eject`, trié par nom, indenté de 2 espaces. `items` est indexé par
le `name` de l'élément dans le registre, en minuscules. Chaque fichier garde son chemin source
dans le paquet, son chemin de copie et l'empreinte SHA-256 du contenu copié.

```json
{
  "lockfileVersion": 1,
  "items": {
    "stack": {
      "package": "@paulperigault/astro",
      "version": "1.2.3",
      "files": [
        {
          "source": "src/layout/Stack.astro",
          "path": "src/components/pp/layout/Stack.astro",
          "sha256": "…"
        }
      ]
    }
  }
}
```

Une `lockfileVersion` autre que `1` est refusée.

## Exemple

```bash
npm create @paulperigault mon-site
cd mon-site
git init
npm install
npm run dev
```

Éjecter puis comparer :

```bash
npx @paulperigault/create eject stack
npx @paulperigault/create diff stack
```

## Provenance

Chaque version est publiée par le workflow `release` du dépôt, avec une attestation de
provenance npm. Dans un projet qui installe ce paquet, `npm audit signatures` vérifie les
signatures du registre et les attestations. Détails :
[publication npm](https://github.com/PaulPerigault/design-system/blob/main/docs/process/publication.md).

## Licence et liens

- Licence MIT : [LICENSE](https://github.com/PaulPerigault/design-system/blob/main/packages/create/LICENSE)
- Documentation : <https://design.paulperigault.dev>
- Source : <https://github.com/PaulPerigault/design-system/tree/main/packages/create>
- Versions : [CHANGELOG.md](https://github.com/PaulPerigault/design-system/blob/main/packages/create/CHANGELOG.md)
