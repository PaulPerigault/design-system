import { describe, expect, it } from 'vitest';
import Steps from '../src/content/Steps.astro';
import { renderDom } from './render';

const items = [
  { title: 'Premier contact', text: 'Vous décrivez votre projet.' },
  { title: 'Devis', text: 'Un devis écrit sous deux jours.' },
];
const render = (props: Record<string, unknown> = {}) =>
  renderDom(Steps, { props: { items, ...props } });

describe('Steps (rendu)', () => {
  it('rend une liste ordonnée avec un titre et un texte par étape', async () => {
    const document = await render();
    expect(document.querySelectorAll('ol.pp-steps > li')).toHaveLength(2);
    expect(document.querySelector('li h3')?.textContent).toBe('Premier contact');
    expect(document.querySelector('li p')?.textContent).toBe('Vous décrivez votre projet.');
  });

  it('n’ajoute aucun numéro en texte : le compteur est en CSS', async () => {
    const text = (await render()).querySelector('ol')?.textContent ?? '';
    expect(text).not.toMatch(/(^|\s)[12]\s/);
  });

  it('garde role=list malgré list-style: none (VoiceOver)', async () => {
    expect((await render()).querySelector('ol')?.getAttribute('role')).toBe('list');
  });

  it('passe en h4 sur demande', async () => {
    expect((await render({ headingLevel: 'h4' })).querySelectorAll('h4')).toHaveLength(2);
  });

  it('refuse une liste vide', async () => {
    await expect(render({ items: [] })).rejects.toThrow('Steps');
  });
});
