# Site de démonstration du gabarit client

Génère, remplit et contrôle un site `create --client` à partir des paquets du dépôt. Lancé par le
job `demo` de la CI et à la main.

```sh
node tools/demo/build-demo.mjs /tmp/demo     # génère, remplit, installe, compile, contrôle
node tools/demo/axe-demo.mjs /tmp/demo       # audit navigateur (Chromium via Playwright)
```

| Fichier                                                    | Rôle                                                                                                                                                                                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `build-demo.mjs`                                           | `npm pack` des paquets du dépôt, génération, épinglage sur les tarballs, `npm install --ignore-scripts`, `astro build` avec `SITE_URL`, gardes, `launch`, `doctor --strict`, CSP, poids                                                          |
| `fill-demo.mjs`, `content*.mjs`, `legal.mjs`               | contenu fictif (Atelier Roche) ; échoue si un motif du gabarit a disparu                                                                                                                                                                         |
| `smoke-demo.mjs`                                           | un h1, `lang`, titre et description bornés, canonique, JSON-LD, liens internes, plan du site, flux RSS                                                                                                                                           |
| `csp-demo.mjs`                                             | aucun script, balise `style` ni attribut `style` en ligne                                                                                                                                                                                        |
| `weight-demo.mjs`                                          | poids gzip par page (affiché, jamais bloquant, D-106)                                                                                                                                                                                            |
| `axe-demo.mjs`, `page-checks-demo.mjs`, `headers-demo.mjs` | serveur local rejouant `_headers`, puis par page et par thème : axe (WCAG 2.2 AA et bonnes pratiques), violations de CSP, 320 px sans défilement horizontal, premier arrêt de Tab, impression, contour de focus, espacement du texte 1.4.12, CLS |

Tout contrôle a été éprouvé sur un cas qui doit échouer avant d'être admis. Les entreprises,
adresses et SIREN du contenu sont inventés (`.example`, SIREN `000 000 000`).
