// Logique pure du SEO : adresses canoniques et sérialisation des données structurées.
// Aucune dépendance à Astro.

/** Adresse absolue d'un chemin du site (`/a-propos/`) à partir de l'adresse publique. */
export function canonical(siteUrl: string | URL | undefined, pathname: string): string {
  return new URL(pathname, siteUrl ?? 'https://exemple.invalid').href;
}

/**
 * Texte JSON sûr pour une balise `<script type="application/ld+json">` : chaque `<` devient
 * `\u003c`, si bien qu'aucune valeur ne peut fermer la balise (`</script>`).
 */
export function toScriptJson(data: object): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}
