import { describe, expect, it } from 'vitest';
import { crumbsOf } from '../templates/client/src/lib/crumbs.ts';

describe('gabarit client : fil d’Ariane', () => {
  it('rien pour l’accueil', () => {
    expect(crumbsOf('/', 'Atelier')).toEqual([]);
  });

  it('accueil puis page courante pour une page de premier niveau', () => {
    expect(crumbsOf('/services/', 'Services')).toEqual([
      { label: 'Accueil', href: '/' },
      { label: 'Services' },
    ]);
  });

  it('passe par la rubrique Blog pour un article, sans étape pour « page » ni le numéro', () => {
    expect(crumbsOf('/blog/mon-article/', 'Mon article')).toEqual([
      { label: 'Accueil', href: '/' },
      { label: 'Blog', href: '/blog/' },
      { label: 'Mon article' },
    ]);
    expect(crumbsOf('/blog/page/2/', 'Blog, page 2').map((s) => s.label)).toEqual([
      'Accueil',
      'Blog',
      'Blog, page 2',
    ]);
  });
});
