import { describe, expect, it } from 'vitest';
import Hero from '../src/content/Hero.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  renderDom(Hero, { props: { title: 'Un site clair', ...props }, slot: '<p>Texte</p>', slots });

describe('Hero (rendu)', () => {
  it('rend un h1 par défaut et un h2 sur demande', async () => {
    expect((await render()).querySelectorAll('h1')).toHaveLength(1);
    const second = await render({ headingLevel: 2 });
    expect(second.querySelectorAll('h1')).toHaveLength(0);
    expect(second.querySelectorAll('h2')).toHaveLength(1);
  });

  it('pose la variante par data-variant et retombe sur simple', async () => {
    expect((await render({ variant: 'split' })).querySelector('section')?.dataset.variant).toBe(
      'split',
    );
    expect((await render({ variant: 'inconnue' })).querySelector('section')?.dataset.variant).toBe(
      'simple',
    );
  });

  it('n’écrit ni actions ni média vides', async () => {
    const document = await render();
    expect(document.querySelector('.pp-hero__actions')).toBeNull();
    expect(document.querySelector('.pp-hero__media')).toBeNull();
  });

  it('rend les slots actions et media', async () => {
    const document = await render(
      {},
      { actions: '<a href="/x">Écrire</a>', media: '<img alt="">' },
    );
    expect(document.querySelector('.pp-hero__actions a')?.textContent).toBe('Écrire');
    expect(document.querySelector('.pp-hero__media img')).not.toBeNull();
  });

  it('refuse un niveau de titre hors 1 et 2', async () => {
    await expect(render({ headingLevel: 3 })).rejects.toThrow('headingLevel');
  });

  it('refuse un titre vide et n’écrit aucun style en ligne', async () => {
    await expect(render({ title: ' ' })).rejects.toThrow('Hero');
    expect((await render()).querySelectorAll('[style]')).toHaveLength(0);
  });
});
