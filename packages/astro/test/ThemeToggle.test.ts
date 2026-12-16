import { describe, expect, it } from 'vitest';
import ThemeToggle from '../src/navigation/ThemeToggle.astro';
import { renderDom } from './render';

const render = (props: Record<string, unknown> = {}) =>
  renderDom(ThemeToggle, { props: { label: 'Thème sombre', ...props } });

describe('ThemeToggle (rendu)', () => {
  it('rend un bouton masqué, non pressé, avec son libellé', async () => {
    const button = (await render()).querySelector('button[data-theme-toggle]');
    expect(button?.hasAttribute('hidden')).toBe(true);
    expect(button?.getAttribute('aria-pressed')).toBe('false');
    expect(button?.getAttribute('type')).toBe('button');
    expect(button?.textContent?.trim()).toBe('Thème sombre');
  });

  it('prend le ton discret par défaut et un ton demandé', async () => {
    expect((await render()).querySelector('button')?.className).toContain('pp-button--quiet');
    const html = await render({ tone: 'secondary' });
    expect(html.querySelector('button')?.className).toContain('pp-button--secondary');
  });

  it('refuse un libellé vide', async () => {
    await expect(render({ label: ' ' })).rejects.toThrow('ThemeToggle');
  });
});
