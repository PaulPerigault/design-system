import { describe, expect, it } from 'vitest';
import SkipLink from '../src/navigation/SkipLink.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}, slot = 'Aller au contenu') =>
  renderDom(SkipLink, { props, slot });

describe('SkipLink (rendu)', () => {
  it('rend un lien vers #contenu avec le libellé du slot', async () => {
    const link = (await render()).querySelector('a.pp-skip-link');
    expect(link?.getAttribute('href')).toBe('#contenu');
    expect(link?.textContent).toBe('Aller au contenu');
  });

  it('accepte une autre ancre', async () => {
    expect((await render({ href: '#main' })).querySelector('a')?.getAttribute('href')).toBe(
      '#main',
    );
  });

  it('refuse une adresse qui n’est pas une ancre', async () => {
    await expect(render({ href: '/contenu' })).rejects.toThrow('SkipLink');
    await expect(render({ href: '#' })).rejects.toThrow('SkipLink');
  });
});
