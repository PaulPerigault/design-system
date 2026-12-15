# Worker de contact

Reçoit le formulaire de `/contact/` (POST `application/x-www-form-urlencoded`), le valide, puis
l'envoie par courriel avec Resend. Il répond par une redirection 303 vers `/contact/merci/` ou
`/contact/erreur/` : le site reste sans JavaScript.

- Tests : `cargo test` (modules purs, sans réseau).
- Variables à compléter dans `wrangler.toml` : `ALLOWED_ORIGIN`, `SITE_URL`, `MAIL_TO`, `MAIL_FROM`.
- Secret : `wrangler secret put RESEND_API_KEY` (jamais dans un fichier).
- Déploiement : `wrangler deploy`, après avoir relu `infra/README.md`.
- Un champ `website` caché sert de piège : s'il est rempli, rien n'est envoyé.
