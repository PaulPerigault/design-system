// Contenu fictif du site de démonstration : Atelier Roche, reliure à Angers. Aucune donnée réelle.
const page = (title, description, body) =>
  `---\ntitle: '${title}'\ndescription: '${description}'\n---\n\n${body}\n`;

export const PAGES = {
  'accueil.md': page(
    'Atelier Roche',
    'Reliure et restauration de livres à Angers, pour particuliers et bibliothèques.',
    `# Des livres reliés et réparés à la main, à Angers

L'atelier relie, restaure et protège vos livres depuis 2014. Un livre abîmé reçoit un devis
écrit sous deux jours ; la plupart des restaurations sont rendues en quatre semaines.

## Ce que vous pouvez nous confier

- Reliure d'un mémoire, d'un album ou d'un carnet, à partir de 45 euros.
- Restauration d'un livre ancien : dos, coiffes, mors, feuillets déchirés.
- Boîte de conservation sur mesure, en carton sans acide.

[Voir les services](/services/) ou [nous écrire](/contact/).`,
  ),
  'services.md': page(
    'Services',
    'Reliure, restauration et conservation : ce qui est fait, pour qui, en combien de temps.',
    `# Services

## Reliure

Mémoires, thèses, albums et carnets. Reliure cousue, couverture toilée ou en cuir au choix.
Délai : deux semaines.

## Restauration

Livres anciens et livres de famille. L'état est décrit par écrit, avec photos, avant toute
intervention. Délai : quatre semaines en moyenne.

## Conservation

Boîtes sur mesure pour fonds de bibliothèque ou d'association. Devis dès dix pièces.

## Tarifs

Voir la page [tarifs](/tarifs/).`,
  ),
  'a-propos.md': page(
    'À propos',
    'Marie Roche, relieuse, et le fonctionnement de l’atelier.',
    `# À propos

Marie Roche est relieuse depuis 2014. Elle a appris le métier à l'école Estienne.

## Comment nous travaillons

1. Vous envoyez des photos ou vous déposez le livre à l'atelier.
2. Un devis écrit arrive sous deux jours ouvrés, avec le délai.
3. Après votre accord, le travail commence ; vous recevez des photos à mi-parcours.
4. Le livre est rendu en main propre ou par envoi assuré.`,
  ),
  'tarifs.md': page(
    'Tarifs',
    'Les prix de la reliure, de la restauration et des boîtes de conservation.',
    `# Tarifs

Les prix sont hors taxes et indicatifs : le devis écrit fixe le prix final avant tout travail.
Un acompte de 30 % est demandé à l'accord du devis ; le solde est dû à la remise du livre.`,
  ),
};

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
