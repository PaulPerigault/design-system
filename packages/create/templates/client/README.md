# Site client

Site statique Astro généré par `pp-create create <dossier> --client`, consommateur du design
system @paulperigault.

## Où modifier quoi

- Textes : `src/content/pages/*.md`. Un fichier = une page (`services.md` donne `/services/`) ;
  `accueil.md` est la page d'accueil. Chaque page porte un `title` (70 signes au plus) et une
  `description` (160 au plus), repris par le SEO.
- Nom, courriel, navigation, invitation à écrire (`cta`) : `src/site.ts`.
- Témoignages de l'accueil : `src/testimonials.ts` (vide : aucune section) ;
- Offres de la page Tarifs : `src/pricing.ts` ; questions fréquentes : `src/faq.ts`.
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

La liste de contrôle est dans `LIVRAISON.md`.

Rien n'est déployé par ce dépôt. Suivre `infra/README.md`, après `npm run launch`.

## Blog et flux RSS

Un article est un fichier Markdown de `src/content/blog/` (titre, description, date, `draft`).
Un article en brouillon (`draft: true`) ou daté du futur n'est ni publié ni listé. La liste est
paginée par 6 (`/blog/`, `/blog/page/2/`), le flux est `/rss.xml` et le plan du site s'étend aux
articles. Décommenter l'entrée « Blog » de `nav` dans `src/site.ts` au premier article publié ;
sans article, `/blog/` reste hors des moteurs de recherche. Le fichier d'exemple contient des
marqueurs « À COMPLÉTER » : `npm run launch` échoue tant qu'il existe.
