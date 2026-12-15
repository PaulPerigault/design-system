import { describe, expect, it } from 'vitest';
import { framingOf } from '../src/surface.ts';

// Issue #412 : le cadrage tient compte de la hauteur de la scène, pas de sa seule largeur.
describe('framingOf', () => {
  it.each([
    // Scènes mesurées sur la démo (largeur x hauteur CSS de la scène, après correctif).
    ['375 x 667, scène basse', 309, 267, { compact: true, short: true }],
    ['390 x 844, scène haute', 324, 349, { compact: true, short: false }],
    ['1440 x 900, bureau', 630, 662, { compact: false, short: false }],
    // Avant : large mais basse, la scène restait en cadrage groupé (badge à 0,32 de la hauteur).
    ['bureau bas', 900, 400, { compact: true, short: false }],
    ['bureau très bas', 900, 300, { compact: true, short: true }],
  ])('%s', (_name, width, height, expected) => {
    expect(framingOf(width, height)).toEqual(expected);
  });

  it('bornes : 480 px de large ou de haut et 320 px de haut sont hors du seuil', () => {
    expect(framingOf(480, 480)).toEqual({ compact: false, short: false });
    expect(framingOf(479, 480)).toEqual({ compact: true, short: false });
    expect(framingOf(480, 479)).toEqual({ compact: true, short: false });
    expect(framingOf(300, 320)).toEqual({ compact: true, short: false });
    expect(framingOf(300, 319)).toEqual({ compact: true, short: true });
  });

  it('le format bas dépend de la hauteur, jamais de la largeur seule', () => {
    expect(framingOf(1200, 300).short).toBe(true);
    expect(framingOf(1200, 800).short).toBe(false);
  });
});
