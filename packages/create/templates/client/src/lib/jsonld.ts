// Données structurées schema.org (JSON-LD), logique pure. Un champ absent ou vide n'est jamais
// écrit : `compact` retire `undefined`, les chaînes vides et les listes vides.
const CONTEXT = 'https://schema.org';

type Json = Record<string, unknown>;

export interface PostalAddress {
  streetAddress?: string;
  postalCode?: string;
  addressLocality?: string;
  addressCountry?: string;
}

export interface BusinessIdentity {
  name: string;
  description?: string;
  email?: string;
  telephone?: string;
  address?: PostalAddress;
  /** Horaires au format schema.org, par exemple `Mo-Fr 09:00-18:00`. */
  openingHours?: readonly string[];
  /** Profils publics (réseaux, annuaires) : adresses absolues. */
  sameAs?: readonly string[];
}

export interface Crumb {
  name: string;
  url: string;
}

export interface FaqEntry {
  question: string;
  answer: string;
}

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null || value === '') return true;
  return Array.isArray(value) && value.length === 0;
}

function compact(data: Json): Json {
  return Object.fromEntries(Object.entries(data).filter(([, value]) => !isEmpty(value)));
}

function postalAddress(address: PostalAddress | undefined): Json | undefined {
  if (address === undefined) return undefined;
  const fields = compact({ ...address });
  return Object.keys(fields).length === 0 ? undefined : { '@type': 'PostalAddress', ...fields };
}

/** Entreprise locale (`LocalBusiness`) décrite par l'identité du site. */
export function localBusinessJsonLd(site: BusinessIdentity, url?: string): Json {
  return compact({
    '@context': CONTEXT,
    '@type': 'LocalBusiness',
    name: site.name,
    description: site.description,
    url,
    email: site.email,
    telephone: site.telephone,
    address: postalAddress(site.address),
    openingHours: site.openingHours,
    sameAs: site.sameAs,
  });
}

/** Fil d'Ariane (`BreadcrumbList`), positions dans l'ordre reçu ; `null` si la liste est vide. */
export function breadcrumbJsonLd(items: readonly Crumb[]): Json | null {
  if (items.length === 0) return null;
  const itemListElement = items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    item: item.url,
  }));
  return { '@context': CONTEXT, '@type': 'BreadcrumbList', itemListElement };
}

/** Foire aux questions (`FAQPage`) ; `null` sans question, schema.org en exige au moins une. */
export function faqJsonLd(entries: readonly FaqEntry[]): Json | null {
  if (entries.length === 0) return null;
  const mainEntity = entries.map((entry) => ({
    '@type': 'Question',
    name: entry.question,
    acceptedAnswer: { '@type': 'Answer', text: entry.answer },
  }));
  return { '@context': CONTEXT, '@type': 'FAQPage', mainEntity };
}
