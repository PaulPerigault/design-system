import { describe, expect, it } from 'vitest';
import CallToAction from '../src/content/CallToAction.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}, slots: Record<string, string> = {}) =>
  renderDom(CallToAction, {
    props: { title: 'Un devis sous deux jours', ...props },
    slot: '<p>Décrivez votre projet.</p>',
    slots,
  });

describe('CallToAction (rendu)', () => {
  it('rend une section nommée par son titre h2', async () => {
    const document = await render();
    const section = document.querySelector('section');
    const heading = document.querySelector('h2');
    expect(heading?.textContent).toBe('Un devis sous deux jours');
    expect(section?.getAttribute('aria-labelledby')).toBe(heading?.getAttribute('id'));
    expect(heading?.id).toBe('pp-cta-un-devis-sous-deux-jours');
  });

  it('rend l’action seulement quand elle est fournie', async () => {
    expect((await render()).querySelector('.pp-cta__action')).toBeNull();
    const document = await render({}, { action: '<a href="/contact/">Écrire</a>' });
    expect(document.querySelector('.pp-cta__action a')?.textContent).toBe('Écrire');
  });

  it('passe en h3 et refuse un titre vide', async () => {
    expect((await render({ headingLevel: 'h3' })).querySelector('h3')).not.toBeNull();
    await expect(render({ title: ' ' })).rejects.toThrow('CallToAction');
  });
});
