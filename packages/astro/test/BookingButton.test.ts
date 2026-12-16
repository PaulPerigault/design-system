import { describe, expect, it } from 'vitest';
import BookingButton from '../src/navigation/BookingButton.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}) =>
  renderDom(BookingButton, {
    props: { href: 'https://agenda.exemple.fr/atelier', note: 'agenda externe', ...props },
    slot: 'Prendre rendez-vous',
  });

describe('BookingButton (rendu)', () => {
  it('rend un lien stylé en bouton, sans target, avec rel sûr', async () => {
    const link = (await render()).querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://agenda.exemple.fr/atelier');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(link?.hasAttribute('target')).toBe(false);
    expect(link?.className).toContain('pp-button--primary');
  });

  it('écrit le libellé et la mention visible dans le nom accessible', async () => {
    const text = (await render()).querySelector('a')?.textContent ?? '';
    expect(text).toContain('Prendre rendez-vous');
    expect(text).toContain('agenda externe');
  });

  it('applique ton et taille', async () => {
    const link = (await render({ tone: 'secondary', size: 'l' })).querySelector('a');
    expect(link?.className).toContain('pp-button--secondary');
    expect(link?.className).toContain('pp-button--l');
  });

  it.each(['http://a.fr', 'javascript:alert(1)', '/agenda', 'https://'])(
    'refuse l’adresse %s',
    async (href) => {
      await expect(render({ href })).rejects.toThrow('BookingButton');
    },
  );

  it('exige la mention de sortie', async () => {
    await expect(render({ note: ' ' })).rejects.toThrow('BookingButton');
  });
});
