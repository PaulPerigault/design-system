import { describe, expect, it } from 'vitest';
import Testimonial from '../src/content/Testimonial.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}) =>
  renderDom(Testimonial, { props: { quote: 'Livré en avance.', author: 'Claire M.', ...props } });

describe('Testimonial (rendu)', () => {
  it('rend figure, blockquote et figcaption', async () => {
    const document = await render({ role: 'Gérante' });
    expect(document.querySelector('figure > blockquote > p')?.textContent).toBe('Livré en avance.');
    const caption = document.querySelector('figcaption');
    expect(caption?.textContent).toContain('Claire M.');
    expect(caption?.textContent).toContain('Gérante');
  });

  it('n’ajoute aucun guillemet', async () => {
    const text = (await render()).querySelector('blockquote')?.textContent ?? '';
    expect(text.trim()).toBe('Livré en avance.');
  });

  it('rend la source avec cite et un lien nommé', async () => {
    const source = { label: 'Avis publié', href: 'https://exemple.fr/avis/1' };
    const document = await render({ source });
    expect(document.querySelector('blockquote')?.getAttribute('cite')).toBe(source.href);
    expect(document.querySelector('figcaption a')?.textContent).toBe('Avis publié');
  });

  it('refuse une citation ou un auteur vide', async () => {
    await expect(render({ quote: '' })).rejects.toThrow('Testimonial');
    await expect(render({ author: ' ' })).rejects.toThrow('Testimonial');
  });
});
