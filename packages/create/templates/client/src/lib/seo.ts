// Logique pure du SEO : adresses canoniques et données structurées. Aucune dépendance à Astro.
export interface Identity {
  name: string;
  lang: string;
  email: string;
}

/** Adresse absolue d'un chemin du site (`/a-propos/`) à partir de l'adresse publique. */
export function canonical(siteUrl: string | URL | undefined, pathname: string): string {
  return new URL(pathname, siteUrl ?? 'https://exemple.invalid').href;
}

/** Données structurées schema.org de l'organisation, en texte JSON sûr pour une balise script. */
export function organizationJsonLd(identity: Identity, url: string): string {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: identity.name,
    url,
    email: identity.email,
  };
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}
