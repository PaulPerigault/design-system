# Revue de l'API publique en vue de la 1.0

État au 2026-12-16, mesuré dans les `package.json` : ce que chaque paquet expose par `exports`.
Les colonnes « stable » et « à changer » sont des **propositions** (convention de revue), à
valider avant la 1.0 (jalon « M5 1.0 »). Une API stable change seulement par une version majeure.

## Ce qui compte comme API

- Pour `@paulperigault/astro` : le chemin d'import (`@paulperigault/astro/Card.astro`), les noms
  et types de props, les noms de slots, les valeurs de `data-*` qui pilotent les variantes.
- Pour `@paulperigault/tokens` et `css` : les noms de variables `--pp-*` et les sous-chemins.
- Pour `create` : les commandes, options et codes de sortie.
- Pas l'API : les noms de classes `.pp-*`, le HTML interne, les fichiers CSS importés par un
  composant, le texte des messages d'erreur.

## Par paquet

| Paquet    | Version | Exports | Proposition                                                                                                                                            |
| --------- | ------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `tokens`  | 0.2.1   | 8       | Stable : `tokens.css`, `tokens.json`, `types`. À examiner : `color`, `contrast`, `customize`, `palette` (surface large, peu d'usages externes connus). |
| `css`     | 0.5.0   | 7       | Stable : `.`, `base.css`, `theme.css`, `print.css`, `fonts.css`. À changer : `milestones-3d.css` suit `milestones-3d`, pas la 1.0 du reste.            |
| `dataviz` | 0.1.2   | 2       | Stable : le contrat `Dataset` et ses codes d'erreur. À examiner : les fonctions d'échelle et de palette exposées par `.`.                              |
| `astro`   | 0.6.0   | 70      | Voir ci-dessous.                                                                                                                                       |
| `guards`  | 0.2.0   | 3       | Stable : `./design` et `./eslint` ; la config `pp-guards.config.json` est un contrat à documenter.                                                     |
| `create`  | 0.2.0   | 1       | Stable : `create`, `add`, `eject`, `diff`, `doctor` et leurs codes (0, 1, 2). `--client` est jeune : à garder expérimental.                            |
| `mcp`     | 0.6.0   | 0       | Stable : les sept outils en lecture seule. Les données embarquées changent à chaque version.                                                           |

## `@paulperigault/astro`

- Stable : composants de mise en page (Stack, Cluster, Grid, Container, Sidebar, Switcher,
  Center), formulaires (Button, Field, Input, Textarea, Select, Choice, Switch), Alert,
  Progress, Dialog, Status, Separator, Accordion, Table, Breadcrumb, Prose, Card, Tabs.
- Récents, à garder « provisoires » jusqu'à usage réel : Hero, Testimonial, PricingTable,
  SkipLink (ajoutés le 2026-12-15), Milestones3D et ses sous-chemins, Diagram, Combobox,
  Gallery, Scrim.
- Données : LineChart, BarChart, AreaChart, GaugeChart, Sparkline, KpiCard, DataTable, Legend
  suivent `dataviz` ; les passer en stable avec lui.
- Sous-chemins qui ne sont pas des composants : `field-ids`, `variants`, `scrim`,
  `media-types`, `registry.json`. À décider : les garder publics (et les documenter) ou les
  retirer des `exports`.

## Dépréciations et changements à prévoir

1. Choisir si `@paulperigault/astro` garde un seul numéro de version pour 70 composants (simple)
   ou s'il se scinde (données, 3D). Proposition : un seul paquet jusqu'à un besoin mesuré.
2. Documenter dans chaque page de composant la mention « stable » ou « provisoire » (champ à
   ajouter au registre, `registry.json`).
3. Geler les noms `--pp-*` : tout renommage passe par un alias et une version mineure d'avance.
4. Écrire une page « versions et compatibilité » : Node >= 24, Astro 7, ce que veut dire une
   version majeure pour ce paquet.

## Ce qui reste à décider (propriétaire)

Les points 1 et 2 ci-dessus et la liste des sous-chemins à retirer : ce sont des choix de
périmètre, pas de technique. Valeur prudente en attendant : tout laisser public, tout nouveau
composant en « provisoire », aucun retrait avant la 1.0.
