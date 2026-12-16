import { describe, expect, it } from 'vitest';
import ContactCard from '../src/content/ContactCard.astro';
import { renderDom } from './render';

const labels = { phone: 'Téléphone', email: 'Courriel', hours: 'Horaires' };
const render = (props: Record<string, unknown> = {}) =>
  renderDom(ContactCard, { props: { name: 'Atelier Roche', labels, ...props } });

describe('ContactCard (rendu)', () => {
  it('rend le nom en h2 et une balise address', async () => {
    const document = await render({ address: ['12 rue des Tanneurs', '49100 Angers'] });
    expect(document.querySelector('h2')?.textContent).toBe('Atelier Roche');
    expect(document.querySelectorAll('address .pp-contact-card__lines span')).toHaveLength(2);
  });

  it('passe en h3 sur demande', async () => {
    expect((await render({ headingLevel: 'h3' })).querySelector('h3')).not.toBeNull();
  });

  it('rend le téléphone en lien tel: sans espaces ni ponctuation', async () => {
    const document = await render({ phone: '+33 2 00 00 00 00' });
    expect(document.querySelector('a[href^="tel:"]')?.getAttribute('href')).toBe(
      'tel:+33200000000',
    );
    expect(document.querySelector('dt')?.textContent).toBe('Téléphone');
  });

  it.each([
    ['+33 (0)2 41 00 00 00', 'tel:+33241000000'],
    ['02 41 00 00 00 poste 12', 'tel:0241000000'],
    ['02.41.00.00.00', 'tel:0241000000'],
    ['Tél. 02 41 00 00 00', 'tel:0241000000'],
    ['02 41 00 00 00 - 06 12 34 56 78', 'tel:0241000000'],
    ['02 41 00 00 00 – 06 12 34 56 78', 'tel:0241000000'],
    ['02 41 00 00 00 / 06 12 34 56 78', 'tel:0241000000'],
  ])('compose le numéro %s', async (phone, href) => {
    const link = (await render({ phone })).querySelector('a[href^="tel:"]');
    expect(link?.getAttribute('href')).toBe(href);
  });

  it('rend le courriel en lien mailto:', async () => {
    const document = await render({ email: 'contact@atelier.example' });
    expect(document.querySelector('a[href^="mailto:"]')?.textContent).toBe(
      'contact@atelier.example',
    );
  });

  it('rend les horaires nommés, et rien sans horaires', async () => {
    const hours = [{ days: 'Mardi au vendredi', time: '9 h à 18 h' }];
    const document = await render({ hours });
    expect(document.querySelector('dl.pp-contact-card__hours dd')?.textContent).toBe('9 h à 18 h');
    expect(document.querySelector('.pp-contact-card__hours-label')?.textContent).toBe('Horaires');
    expect((await render()).querySelector('.pp-contact-card__hours')).toBeNull();
  });

  it('refuse un nom vide ou un libellé manquant', async () => {
    await expect(render({ name: ' ' })).rejects.toThrow('ContactCard');
    await expect(render({ phone: '01', labels: {} })).rejects.toThrow('libellé manquant');
  });
});
