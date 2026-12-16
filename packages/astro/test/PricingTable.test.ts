import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import PricingTable from '../src/content/PricingTable.astro';
import { renderDom } from './render';

const plans = [
  { name: 'Essentiel', price: '490 €', features: ['Une page', 'Formulaire'] },
  {
    name: 'Complet',
    price: '990 €',
    period: 'par site',
    features: ['Cinq pages', 'Blog'],
    cta: { label: 'Demander un devis', href: '/contact' },
    highlighted: true,
  },
];

const render = (props: Record<string, unknown> = {}): Promise<Document> =>
  renderDom(PricingTable, { props: { caption: 'Offres', plans, ...props } });

describe('PricingTable (rendu)', () => {
  it('rend une liste nommée avec un titre par offre', async () => {
    const document = await render();
    const section = document.querySelector('section.pp-pricing');
    expect(section?.getAttribute('aria-label')).toBe('Offres');
    expect(document.querySelectorAll('li.pp-pricing__plan')).toHaveLength(2);
    expect(document.querySelectorAll('h3').length).toBe(2);
    expect(document.querySelector('ul')?.getAttribute('role')).toBe('list');
  });

  it('passe les titres en h2 sur demande', async () => {
    const document = await render({ headingLevel: 'h2' });
    expect(document.querySelectorAll('h2')).toHaveLength(2);
    expect(document.querySelectorAll('h3')).toHaveLength(0);
  });

  it('refuse un niveau de titre hors h2 et h3', async () => {
    await expect(render({ headingLevel: 'h4' })).rejects.toThrow('headingLevel');
  });

  it('signale l’offre recommandée par le texte et par data-highlighted', async () => {
    const document = await render();
    const marked = document.querySelectorAll('[data-highlighted="true"]');
    expect(marked).toHaveLength(1);
    expect(marked[0]?.textContent).toContain('Recommandé');
    expect(document.body.textContent?.match(/Recommandé/g)).toHaveLength(1);
  });

  it('accepte un libellé de recommandation traduit', async () => {
    const document = await render({ highlightLabel: 'Recommended' });
    expect(document.body.textContent).toContain('Recommended');
  });

  it('rend le lien d’action seulement quand il est donné', async () => {
    const document = await render();
    const links = document.querySelectorAll('a.pp-pricing__cta');
    expect(links).toHaveLength(1);
    expect(links[0]?.getAttribute('href')).toBe('/contact');
  });

  it('n’écrit aucun attribut style', async () => {
    const document = await render();
    expect(document.querySelectorAll('[style]')).toHaveLength(0);
  });

  it.each([{ plans: [] }, { caption: ' ' }])('refuse une entrée invalide %j', async (bad) => {
    await expect(render(bad)).rejects.toThrow('PricingTable');
  });
});

describe('pricing-table.css', () => {
  const css = readFileSync(new URL('../src/content/pricing-table.css', import.meta.url), 'utf8');
  it('ne contient aucune couleur ni taille brute', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|\d(?:px|rem|em)\b|rgb\(|hsl\(/i);
  });
});
