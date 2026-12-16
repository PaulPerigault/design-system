import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const css = (rel: string): string =>
  readFileSync(new URL(`../src/${rel}`, import.meta.url), 'utf8');

describe('règles CSS des composants de la nuit', () => {
  it('ThemeToggle masqué reste masqué malgré .pp-button (display: inline-flex)', () => {
    expect(css('navigation/theme-toggle.css')).toMatch(
      /\.pp-theme-toggle\[hidden\]\s*\{\s*display:\s*none/,
    );
  });

  it('SkipLink passe par un jeton de couche, pas par un nombre brut', () => {
    expect(css('navigation/skip-link.css')).toMatch(/z-index:\s*var\(--pp-z-overlay\)/);
  });

  it('SkipLink est replié hors écran sans focus et affiché au focus', () => {
    const text = css('navigation/skip-link.css');
    expect(text).toMatch(/translateY\(-200%\)/);
    expect(text).toMatch(/\.pp-skip-link:focus\s*\{\s*transform:\s*none/);
  });

  it('Steps : aucun rayon brut, numéro en compteur CSS', () => {
    const text = css('content/steps.css');
    expect(text).not.toMatch(/border-radius:\s*\d/);
    expect(text).toMatch(/content:\s*counter\(pp-step\);/);
  });

  it('FeatureList : le lien d’un titre a la cible minimale', () => {
    expect(css('content/feature-list.css')).toMatch(
      /__title a \{[^}]*min-block-size:\s*var\(--pp-size-target-min\)/,
    );
  });
});
