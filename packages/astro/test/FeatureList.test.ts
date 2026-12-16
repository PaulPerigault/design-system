import { describe, expect, it } from 'vitest';
import FeatureList from '../src/content/FeatureList.astro';
import { renderDom } from './render';

const items = [
  { title: 'Reliure', text: 'Cousue à la main.', href: '/services/#reliure' },
  { title: 'Restauration', text: 'Dos, coiffes, mors.' },
];
const render = (props: Record<string, unknown> = {}) =>
  renderDom(FeatureList, { props: { items, ...props } });

describe('FeatureList (rendu)', () => {
  it('rend une liste à role=list avec un titre h3 et un texte par élément', async () => {
    const document = await render();
    expect(document.querySelector('ul')?.getAttribute('role')).toBe('list');
    expect(document.querySelectorAll('li')).toHaveLength(2);
    expect(document.querySelectorAll('h3')).toHaveLength(2);
  });

  it('lie le titre seulement quand href est donné', async () => {
    const document = await render();
    expect(document.querySelectorAll('h3 a')).toHaveLength(1);
    expect(document.querySelector('h3 a')?.getAttribute('href')).toBe('/services/#reliure');
  });

  it('passe en h2 sur demande et refuse un autre niveau', async () => {
    expect((await render({ headingLevel: 'h2' })).querySelectorAll('h2')).toHaveLength(2);
    await expect(render({ headingLevel: 'h4' })).rejects.toThrow('headingLevel');
  });

  it.each([
    { title: ' ', text: 'x' },
    { title: 'x', text: ' ' },
    { title: 'x', text: 'y', href: 'javascript:alert(1)' },
    { title: 'x', text: 'y', href: '//autre.example' },
  ])('refuse un élément invalide %j', async (item) => {
    await expect(render({ items: [item] })).rejects.toThrow('FeatureList');
  });

  it('refuse une liste vide', async () => {
    await expect(render({ items: [] })).rejects.toThrow('FeatureList');
  });
});
