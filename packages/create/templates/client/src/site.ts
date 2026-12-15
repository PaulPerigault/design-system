// Identité du site : une seule source pour l'en-tête, le pied, le SEO et la page contact.
// Remplacer chaque valeur marquée à compléter avant la mise en ligne (`npm run launch` le vérifie).
export const site = {
  name: 'À COMPLÉTER : nom du site',
  locale: 'fr_FR',
  lang: 'fr',
  description: 'À COMPLÉTER : une phrase qui dit ce que fait l’entreprise, pour qui.',
  email: 'À COMPLÉTER : adresse de contact',
  // Champs facultatifs des données structurées (LocalBusiness) : un champ absent n'est pas
  // publié. Décommenter ceux qui s'appliquent.
  // telephone: '+33 1 23 45 67 89',
  // address: {
  //   streetAddress: '1 rue de l’Exemple',
  //   postalCode: '75001',
  //   addressLocality: 'Paris',
  //   addressCountry: 'FR',
  // },
  // openingHours: ['Mo-Fr 09:00-18:00'],
  // sameAs: ['https://www.linkedin.com/company/exemple'],
  // Chemin du Worker de contact (`worker/`), servi par la route du domaine (infra/main.tf).
  contactEndpoint: '/api/contact',
  nav: [
    { label: 'Accueil', href: '/' },
    { label: 'Services', href: '/services/' },
    { label: 'Tarifs', href: '/tarifs/' },
    { label: 'À propos', href: '/a-propos/' },
    // FAQ : décommenter après avoir complété src/faq.ts.
    // { label: 'FAQ', href: '/faq/' },
    // Blog : décommenter quand le premier article est publié (src/content/blog/).
    // { label: 'Blog', href: '/blog/' },
    { label: 'Contact', href: '/contact/' },
  ],
  legal: [
    { label: 'Mentions légales', href: '/mentions-legales/' },
    { label: 'Confidentialité', href: '/confidentialite/' },
  ],
} as const;
