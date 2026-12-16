// Données TypeScript et article de blog du site de démonstration (fictifs).
export const FAQ = `export const faq = [
  {
    id: 'delai',
    question: 'Quel est le délai habituel ?',
    answer: 'Deux semaines pour une reliure, quatre semaines en moyenne pour une restauration.',
  },
  {
    id: 'devis',
    question: 'Comment obtenir un devis ?',
    answer: 'Envoyez trois photos du livre par le formulaire. Le devis arrive sous deux jours ouvrés.',
  },
] as const;
`;

export const POST = `---
title: 'Entretenir un livre ancien chez soi'
description: 'Quatre gestes simples pour éviter que la moisissure et la poussière abîment un livre.'
date: 2026-03-12
---

Un livre ancien craint surtout l'humidité. Au-dessus de 65 % d'humidité relative, la moisissure
s'installe en quelques semaines. Rangez-le loin d'un mur extérieur et d'une salle d'eau.
`;

export const PRICING = `export const pricing = {
  caption: 'Offres',
  plans: [
    {
      name: 'Reliure simple',
      price: 'à partir de 45 €',
      period: 'HT',
      features: ['Couture et couverture toilée', 'Deux semaines'],
      cta: { label: 'Demander un devis', href: '/contact/' },
    },
    {
      name: 'Restauration',
      price: 'sur devis',
      features: ['Constat photo avant travaux', 'Quatre semaines en moyenne'],
      cta: { label: 'Demander un devis', href: '/contact/' },
      highlighted: true,
    },
  ],
};
`;

export const TESTIMONIALS = `export const testimonials = [
  {
    quote: 'Mon album de famille est revenu comme neuf, en avance sur le délai annoncé.',
    author: 'Claire M.',
    role: 'Particulière, Angers',
  },
  {
    quote: 'Un devis clair et des photos à chaque étape.',
    author: 'Bibliothèque municipale de Saint-Exemple',
  },
];
`;
