import { describe, expect, it } from 'vitest';
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
} from '../templates/client/src/lib/jsonld.ts';
import { toScriptJson } from '../templates/client/src/lib/seo.ts';

const minimal = { name: 'Atelier Dupont' };

describe('gabarit client : données structurées JSON-LD', () => {
  it('LocalBusiness : un champ facultatif absent ou vide n’apparaît jamais', () => {
    const data = localBusinessJsonLd({ ...minimal, sameAs: [], address: {}, telephone: '' });
    expect(data).toEqual({
      '@context': 'https://schema.org',
      '@type': 'LocalBusiness',
      name: 'Atelier Dupont',
    });
    expect(toScriptJson(data)).not.toMatch(/telephone|address|sameAs|openingHours|url/);
  });

  it('LocalBusiness : téléphone, adresse, horaires et réseaux quand ils sont fournis', () => {
    const data = localBusinessJsonLd(
      {
        ...minimal,
        telephone: '+33 1 23 45 67 89',
        address: { postalCode: '75001', addressLocality: 'Paris' },
        openingHours: ['Mo-Fr 09:00-18:00'],
        sameAs: ['https://exemple.org/dupont'],
      },
      'https://dupont.example/',
    );
    expect(data.url).toBe('https://dupont.example/');
    expect(data.address).toEqual({
      '@type': 'PostalAddress',
      postalCode: '75001',
      addressLocality: 'Paris',
    });
    expect(data.openingHours).toEqual(['Mo-Fr 09:00-18:00']);
    expect(data.sameAs).toEqual(['https://exemple.org/dupont']);
  });

  it('échappe </script> dans un nom : la balise ne peut pas être fermée', () => {
    const text = toScriptJson(localBusinessJsonLd({ name: 'A</script><script>alert(1)' }));
    expect(text).not.toContain('<');
    expect(text).toContain('\\u003c/script>');
    expect(JSON.parse(text).name).toBe('A</script><script>alert(1)');
  });

  it('fil d’Ariane : positions 1..n dans l’ordre reçu', () => {
    const data = breadcrumbJsonLd([
      { name: 'Accueil', url: 'https://d.example/' },
      { name: 'Services', url: 'https://d.example/services/' },
      { name: 'Taille', url: 'https://d.example/services/taille/' },
    ]);
    expect(data['@type']).toBe('BreadcrumbList');
    expect(data.itemListElement.map((item) => [item.position, item.name])).toEqual([
      [1, 'Accueil'],
      [2, 'Services'],
      [3, 'Taille'],
    ]);
    expect(data.itemListElement[2].item).toBe('https://d.example/services/taille/');
  });

  it('FAQPage : une question par entrée, liste vide refusée (null)', () => {
    expect(faqJsonLd([])).toBeNull();
    expect(breadcrumbJsonLd([])).toBeNull();
    const data = faqJsonLd([{ question: 'Délai ?', answer: 'Deux semaines.' }]);
    expect(data.mainEntity).toEqual([
      {
        '@type': 'Question',
        name: 'Délai ?',
        acceptedAnswer: { '@type': 'Answer', text: 'Deux semaines.' },
      },
    ]);
  });
});
