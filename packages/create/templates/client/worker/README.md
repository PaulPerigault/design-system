# Worker de contact

Reçoit le formulaire de `/contact/` (POST `application/x-www-form-urlencoded`), le valide, puis
l'envoie par courriel avec Resend. Il répond par une redirection 303 vers `/contact/merci/` ou
`/contact/erreur/` : le site reste sans JavaScript.

- Tests : `cargo test` (modules purs, sans réseau).
- Variables à compléter dans `wrangler.toml` : `ALLOWED_ORIGIN`, `SITE_URL`, `MAIL_TO`, `MAIL_FROM`.
- Secret : `wrangler secret put RESEND_API_KEY` (jamais dans un fichier).
- Déploiement : `wrangler deploy`, après avoir relu `infra/README.md`.
- Origine : `Origin` égal à `ALLOWED_ORIGIN`, ou `Sec-Fetch-Site: same-origin` si `Origin` manque ou vaut `null`.
- Tout refus redirige vers `/contact/erreur/` (le site reste sans JavaScript).
- Débit : règle WAF dans `infra/main.tf` (3 envois par 10 s et par IP).
- Un champ `website` caché sert de piège : s'il est rempli, rien n'est envoyé.
