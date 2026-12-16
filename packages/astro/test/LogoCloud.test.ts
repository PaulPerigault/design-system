import { describe, expect, it } from 'vitest';
import LogoCloud from '../src/media/LogoCloud.astro';
import { renderDom } from './render';

const logos = [
  {
    src: '/a.svg',
    alt: 'Médiathèque d’Angers',
    width: 120,
    height: 40,
    href: 'https://exemple.fr',
  },
  { src: '/b.svg', alt: 'Atelier B', width: 100, height: 40 },
];
const render = (props: Record<string, unknown> = {}) =>
  renderDom(LogoCloud, { props: { label: 'Ils nous font confiance', logos, ...props } });

describe('LogoCloud (rendu)', () => {
  it('rend une liste nommée de logos avec alt, taille et chargement différé', async () => {
    const document = await render();
    const list = document.querySelector('ul');
    expect(list?.getAttribute('aria-label')).toBe('Ils nous font confiance');
    expect(list?.getAttribute('role')).toBe('list');
    const image = document.querySelector('img');
    expect(image?.getAttribute('alt')).toBe('Médiathèque d’Angers');
    expect(image?.getAttribute('width')).toBe('120');
    expect(image?.getAttribute('loading')).toBe('lazy');
  });

  it('entoure d’un lien seulement quand href est donné', async () => {
    expect((await render()).querySelectorAll('li a')).toHaveLength(1);
  });

  it('refuse des dimensions nulles ou un href dangereux', async () => {
    await expect(render({ logos: [{ ...logos[1], width: 0 }] })).rejects.toThrow('dimensions');
    await expect(render({ logos: [{ ...logos[1], href: 'javascript:alert(1)' }] })).rejects.toThrow(
      'href',
    );
  });

  it('refuse un alt vide, une liste vide et un nom de liste vide', async () => {
    await expect(render({ logos: [{ ...logos[1], alt: ' ' }] })).rejects.toThrow('alt');
    await expect(render({ logos: [] })).rejects.toThrow('LogoCloud');
    await expect(render({ label: ' ' })).rejects.toThrow('LogoCloud');
  });
});
