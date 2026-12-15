# Infrastructure (OpenTofu)

Ressources Cloudflare : projet Pages, domaine personnalisé, enregistrement DNS, route du Worker.
Rien n'est appliqué par ce dépôt ni par `npm run verify`.

```sh
export CLOUDFLARE_API_TOKEN=...   # jeton à droits minimaux : Pages, DNS, Workers de la zone
tofu init
tofu validate
tofu plan -var account_id=... -var zone_id=... -var domain=exemple.fr
```

Relire le plan, puis `tofu apply` à la main : c'est une décision humaine. Ordre de mise en ligne :

1. `wrangler deploy` dans `worker/` (le script doit exister avant la route) ;
2. `tofu apply` ;
3. `npm run build`, puis `wrangler pages deploy dist --project-name <projet>`.

Le formulaire envoie vers `/api/contact` du même domaine (route du Worker). En local, `npm run dev`
ne sert pas cette route. Reporter `https://<domaine>` dans `ALLOWED_ORIGIN` et `SITE_URL` de `worker/wrangler.toml`.
L'état est local et ignoré par git ; pour le partager, déclarer un backend `s3` sur un bucket R2.
