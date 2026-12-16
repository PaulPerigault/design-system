// Remplacements des pages légales du site de démonstration (valeurs fictives).
export const MAIL = 'contact@atelier-roche.example';

export const LEGAL = {
  'mentions-legales.md': [
    [
      'Nom ou raison sociale : À COMPLÉTER',
      'Nom ou raison sociale : Atelier Roche (entreprise fictive)',
    ],
    [
      'Forme juridique et capital (société) : À COMPLÉTER',
      'Forme juridique et capital (société) : entreprise individuelle',
    ],
    ['Adresse du siège : À COMPLÉTER', 'Adresse du siège : 12 rue des Tanneurs, 49100 Angers'],
    ['SIREN ou SIRET : À COMPLÉTER', 'SIREN ou SIRET : 000 000 000 (fictif)'],
    [
      'Numéro de TVA intracommunautaire (si assujetti) : À COMPLÉTER',
      'Numéro de TVA intracommunautaire (si assujetti) : non assujettie',
    ],
    ['Courriel : À COMPLÉTER', `Courriel : ${MAIL}`],
    ['Téléphone : À COMPLÉTER', 'Téléphone : +33 2 00 00 00 00'],
    ['À COMPLÉTER : nom et prénom de la personne responsable.', 'Marie Roche.'],
    ["À COMPLÉTER : vérifier l'adresse et la formule exactes sur le contrat.", ''],
    [
      "À COMPLÉTER : les textes et images appartiennent à l'éditeur, sauf mention contraire.",
      "Les textes et images appartiennent à l'éditeur, sauf mention contraire.",
    ],
  ],
  'confidentialite.md': [
    [
      "À COMPLÉTER : nom, adresse et courriel de l'éditeur (voir les mentions légales).",
      `Atelier Roche, 12 rue des Tanneurs, 49100 Angers, ${MAIL}.`,
    ],
    [' À COMPLÉTER : confirmer.', ''],
    [
      'À COMPLÉTER : durée choisie, par exemple trois ans après le dernier échange.',
      'Trois ans après le dernier échange.',
    ],
    [
      "À COMPLÉTER : service d'envoi du courriel (par exemple Resend, Inc.).",
      'Resend, Inc. : envoi du courriel du formulaire.',
    ],
    [
      'À COMPLÉTER : transferts hors Union européenne et garanties (clauses contractuelles types).',
      'Transferts vers les États-Unis encadrés par les clauses contractuelles types du prestataire.',
    ],
    ['Écrivez à À COMPLÉTER.', `Écrivez à ${MAIL}.`],
  ],
};
