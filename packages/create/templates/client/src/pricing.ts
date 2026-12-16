// Offres de la page /tarifs/ : une seule source. Prix écrits tels qu'ils s'affichent.
export const pricing = {
  caption: 'Offres',
  plans: [
    {
      name: 'À COMPLÉTER : première offre',
      price: 'À COMPLÉTER : prix',
      period: 'HT',
      features: ['À COMPLÉTER : ce qui est inclus', 'À COMPLÉTER : délai'],
      cta: { label: 'Demander un devis', href: '/contact/' },
    },
    {
      name: 'À COMPLÉTER : deuxième offre',
      price: 'À COMPLÉTER : prix',
      period: 'HT',
      features: ['À COMPLÉTER : ce qui est inclus', 'À COMPLÉTER : délai'],
      cta: { label: 'Demander un devis', href: '/contact/' },
      highlighted: true,
    },
  ],
};
