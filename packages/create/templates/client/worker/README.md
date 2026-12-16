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
- Débit : binding `CONTACT_LIMITER` de `wrangler.toml` (5 envois par minute et par IP, wrangler 4.36 ou plus), en plus de la règle WAF de `infra/main.tf` (3 envois par 10 s et par IP). Sans le binding, repli sur un compteur par instance.
- Turnstile : facultatif, activé par le secret `TURNSTILE_SECRET` (voir `wrangler.toml`).
- Lettre d'information : `/api/newsletter` réutilise la même chaîne (débit, piège, jeton, courriel au propriétaire) ; la liste d'envoi reste à tenir par l'éditeur.
- Courriel : l'interface `Mailer` (`src/pipeline.rs`) sépare le fournisseur du reste ; `ResendMailer` (`src/runtime.rs`) est le seul code propre à Resend.
- Tests : `cargo test` ; compilation du runtime : `cargo check --target wasm32-unknown-unknown`.
- Un champ `website` caché sert de piège : s'il est rempli, rien n'est envoyé.
