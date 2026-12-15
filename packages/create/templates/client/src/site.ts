// Identité du site : une seule source pour l'en-tête, le pied, le SEO et la page contact.
// Remplacer chaque valeur marquée à compléter avant la mise en ligne (`npm run launch` le vérifie).
export const site = {
  name: 'À COMPLÉTER : nom du site',
  locale: 'fr_FR',
  lang: 'fr',
  description: 'À COMPLÉTER : une phrase qui dit ce que fait l’entreprise, pour qui.',
  email: 'À COMPLÉTER : adresse de contact',
  // Adresse du Worker de contact (`worker/`), sans barre finale.
  contactEndpoint: 'https://À COMPLÉTER.workers.dev/api/contact',
  nav: [
    { label: 'Accueil', href: '/' },
    { label: 'Services', href: '/services/' },
    { label: 'À propos', href: '/a-propos/' },
    { label: 'Contact', href: '/contact/' },
  ],
  legal: [
    { label: 'Mentions légales', href: '/mentions-legales/' },
    { label: 'Confidentialité', href: '/confidentialite/' },
  ],
} as const;
