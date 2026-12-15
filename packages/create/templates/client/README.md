# Site client

Site statique Astro généré par `pp-create create <dossier> --client`, consommateur du design
system @paulperigault.

## Où modifier quoi

- Textes : `src/content/pages/*.md`. Un fichier = une page (`services.md` donne `/services/`) ;
  `accueil.md` est la page d'accueil. Chaque page porte un `title` (70 signes au plus) et une
  `description` (160 au plus), repris par le SEO.
- Nom, courriel, navigation : `src/site.ts`.
- Formulaire : `src/pages/contact/`, reçu par le Worker Rust de `worker/` (README du dossier).
- Pages légales : `mentions-legales.md` et `confidentialite.md` : modèles à compléter, à faire relire.
- Infrastructure Cloudflare : `infra/` (OpenTofu, README du dossier).

## Commandes

```sh
git init && npm install
npm run dev       # développement
npm run verify    # garde-fous, puis construction
npm run launch    # échoue tant qu'un champ « À COMPLÉTER » reste
cargo test --manifest-path worker/Cargo.toml
```

## SEO

Chaque page a un titre, une description, une adresse canonique, des balises Open Graph et des
données structurées. `/sitemap.xml` et `/robots.txt` sont générés. Définir `SITE_URL` (adresse
publique) à la construction : `SITE_URL=https://exemple.fr npm run build`.

## Mise en ligne

Rien n'est déployé par ce dépôt. Suivre `infra/README.md`, après `npm run launch`.
