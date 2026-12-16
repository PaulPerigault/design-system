import { describe, expect, it } from 'vitest';
import NewsletterForm from '../src/forms/NewsletterForm.astro';
import { renderDom } from './render';

const base = {
  action: '/api/newsletter',
  label: 'Votre courriel',
  submitLabel: 'S’inscrire',
  requiredLabel: 'obligatoire',
  trapLabel: 'Ne pas remplir',
};
const render = (props: Record<string, unknown> = {}) =>
  renderDom(NewsletterForm, { props: { ...base, ...props } });

describe('NewsletterForm (rendu)', () => {
  it('rend un formulaire POST vers action, sans JavaScript', async () => {
    const form = (await render()).querySelector('form');
    expect(form?.getAttribute('method')).toBe('post');
    expect(form?.getAttribute('action')).toBe('/api/newsletter');
    expect((await render()).querySelectorAll('script')).toHaveLength(0);
  });

  it('rend un champ courriel obligatoire, nommé et auto-complété', async () => {
    const document = await render();
    const input = document.querySelector('input[name="email"]');
    expect(input?.getAttribute('type')).toBe('email');
    expect(input?.hasAttribute('required')).toBe(true);
    expect(input?.getAttribute('autocomplete')).toBe('email');
    const label = document.querySelector(`label[for="${input?.id}"]`);
    expect(label?.textContent).toContain('Votre courriel');
    expect(label?.textContent).toContain('obligatoire');
  });

  it('relie l’indication au champ', async () => {
    const document = await render({ hint: 'Un message par mois.' });
    const input = document.querySelector('input[name="email"]');
    expect(document.getElementById(`${input?.id}-hint`)?.textContent).toContain(
      'Un message par mois.',
    );
    expect(input?.getAttribute('aria-describedby')).toContain(`${input?.id}-hint`);
  });

  it('cache le piège aux technologies d’assistance et hors de la tabulation', async () => {
    const trap = (await render()).querySelector('.pp-newsletter__trap');
    expect(trap?.getAttribute('aria-hidden')).toBe('true');
    expect(trap?.querySelector('input[name="website"]')?.getAttribute('tabindex')).toBe('-1');
  });

  it('rend le bouton d’envoi et accepte un identifiant propre', async () => {
    const document = await render({ id: 'pied' });
    expect(document.querySelector('button[type="submit"]')?.textContent?.trim()).toBe('S’inscrire');
    expect(document.querySelector('input#pied')).not.toBeNull();
  });

  it.each([
    'http://a.fr/x',
    'javascript:alert(1)',
    'newsletter',
    '//collecte.example/x',
    '/\t/collecte.example',
    '/\\collecte.example',
  ])('refuse l’action %s', async (action) => {
    await expect(render({ action })).rejects.toThrow('NewsletterForm');
  });
});
