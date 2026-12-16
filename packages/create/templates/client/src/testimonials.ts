// Témoignages de la page d'accueil. Liste vide : aucune section. N'ajouter que des avis réels,
// avec l'accord de leur auteur ; `source` renvoie vers l'endroit où l'avis est publié.
export interface Opinion {
  quote: string;
  author: string;
  role?: string;
  source?: { label: string; href: string };
}

export const testimonials: readonly Opinion[] = [
  // {
  //   quote: 'Le site était en ligne en trois jours.',
  //   author: 'Claire M.',
  //   role: 'Gérante, atelier de reliure',
  //   source: { label: 'Avis publié', href: 'https://exemple.org/avis/1' },
  // },
];
