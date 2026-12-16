# Livrer un site client en un jour

Guide pour un prestataire qui livre un site vitrine à un client avec `@paulperigault/create`.
Chaque étape a une durée indicative (convention de ce guide, pas une mesure) et une preuve à
garder. Rien ici ne déploie : `tofu apply` et `wrangler deploy` restent une décision humaine.

## Avant de commencer (15 min)

Réunir : nom de l'entreprise, courriel de contact, adresse, SIREN, hébergeur choisi (Cloudflare),
nom de domaine, trois à cinq services avec prix, trois questions fréquentes. Sans ces faits, ne
pas démarrer : le site ne doit contenir aucune formule générique.

## Heure 1 : générer et lire (30 min)

```sh
npx @paulperigault/create mon-client --client --accent-hue 250
cd mon-client && git init && npm install
npm run dev
```

`--accent-hue` (0 à 360, OKLCH) règle la couleur d'accent ; `--font-stack` règle la police.
Preuve : `npm run verify` vert (garde-fous puis construction).

## Heures 2 à 4 : écrire le contenu (3 h)

1. `src/site.ts` : nom, description, courriel, téléphone, adresse, horaires (facultatifs, jamais
   publiés s'ils sont absents), navigation.
2. `src/content/pages/` : accueil, services, tarifs, à propos. Un fait par phrase (prix, délai,
   lieu). Voir la voix dans `.claude/skills/encre-voix/SKILL.md` du dépôt du design system.
3. `src/faq.ts` : les questions fréquentes ; la même source alimente les données structurées.
4. Blog : facultatif. Un article publié, puis décommenter « Blog » dans `nav`.
5. Pages légales : compléter `mentions-legales.md` et `confidentialite.md`, puis les faire relire
   par le client ou un juriste. Les modèles sont un point de départ, pas un avis juridique.

## Heure 5 : contrôles (1 h)

```sh
npm run launch                       # échoue tant qu'un « À COMPLÉTER » reste
npx @paulperigault/create doctor . --strict
npm run verify
cargo test --manifest-path worker/Cargo.toml --locked
```

`doctor` signale : fichiers obligatoires, attribut `style` en ligne (`.astro`, `.md`, `.mdx`), page
404, `robots.txt`, `sitemap.xml`, paquets restés à `0.0.0`, adresse publique écrite en dur dans
la configuration. Si `dist/` existe, il avertit quand `index.html`, `sitemap.xml` ou `rss.xml`
portent `exemple.invalid` : construire alors avec `SITE_URL=https://<domaine> npm run build`
avant de lancer `doctor --strict`. Preuve : trois commandes vertes.

## Heure 6 : formulaire et infrastructure (1 h 30)

1. Compléter `worker/wrangler.toml` (origine, adresse du site, destinataire, expéditeur).
2. Vérifier `public/_headers` : la CSP livrée est stricte (scripts, styles et formulaires du même
   domaine seulement, aucun style en ligne). Un agenda en iframe, un widget Turnstile ou une
   police tierce demandent d'ajouter leur domaine à la directive concernée ; écrire la décision
   dans le dépôt du site.
3. Lettre d'information (page du blog) : `/api/newsletter` envoie chaque inscription par courriel
   au propriétaire ; la liste d'envoi et la désinscription restent à tenir à la main. Retirer le
   formulaire de `BlogPage.astro` si le site n'envoie pas de lettre.
4. `wrangler secret put RESEND_API_KEY` (jamais dans un fichier). Turnstile est facultatif :
   `TURNSTILE_SECRET` l'active pour le formulaire de contact seulement, avec son widget, qui demande du JavaScript et d'élargir la CSP.
5. Lire `infra/README.md`, puis `tofu plan` ; relire le plan avant tout `tofu apply`.
6. Ordre : `wrangler deploy` du Worker, `tofu apply`, `SITE_URL=https://<domaine> npm run build`,
   `wrangler pages deploy dist`.

## Heure 7 : recette (1 h)

- Envoyer un vrai message par le formulaire ; vérifier la réception et la page de remerciement.
- Parcourir le site au clavier seul (Tab, Entrée) et à 375 px de large.
- Ouvrir `/sitemap.xml`, `/robots.txt`, `/rss.xml` (si blog) et une page 404.
- Mesurer le poids des pages : aucune image sans `alt`, aucun script tiers ajouté.

## Liste de contrôle de livraison

- [ ] `npm run launch`, `doctor --strict` et `npm run verify` verts
- [ ] Mentions légales et confidentialité relues par une personne
- [ ] Formulaire testé en production, courriel reçu
- [ ] `SITE_URL` définie, canoniques et plan du site à la bonne adresse
- [ ] Page 404 vérifiée, aucun lien cassé
- [ ] Navigation au clavier et à 375 px vérifiée
- [ ] Sauvegarde du dépôt chez le client, accès transmis, `package-lock.json` commité
- [ ] Le client sait ajouter un article et modifier un texte (README du site)

## Ce que ce guide ne couvre pas

Le bandeau de consentement : le gabarit n'ajoute aucun traceur ni cookie, donc n'en a pas
besoin. Ajouter un outil de mesure ou une vidéo tierce change cette conclusion : revoir alors la
page de confidentialité et la CNIL avant la mise en ligne.
