// Fil d'Ariane d'une page : de l'accueil à la page courante. Logique pure.
export interface Step {
  label: string;
  href?: string;
}

const HOME = 'Accueil';
/** Segments d'adresse qui sont une rubrique à part entière (liens intermédiaires). */
const SECTIONS: Readonly<Record<string, string>> = { blog: 'Blog' };

/**
 * `pathname` (`/blog/mon-article/`) et titre de la page → étapes. Vide pour l'accueil ; les
 * segments qui ne sont pas des rubriques (`page`, numéros, articles) n'ont pas d'étape propre.
 */
export function crumbsOf(pathname: string, title: string): Step[] {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length === 0) return [];
  const sections = segments.slice(0, -1).flatMap((segment, index) => {
    const label = SECTIONS[segment];
    return label === undefined
      ? []
      : [{ label, href: `/${segments.slice(0, index + 1).join('/')}/` }];
  });
  return [{ label: HOME, href: '/' }, ...sections, { label: title }];
}
