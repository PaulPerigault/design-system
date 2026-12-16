/**
 * Bascule de thème de ThemeToggle. Sans JavaScript, le thème suit `prefers-color-scheme` et le
 * bouton reste masqué (`hidden`). Avec, le choix est posé en `data-theme` sur la racine
 * (`light` ou `dark`, lu par `tokens.css`) et gardé dans le stockage local. Les accès au
 * stockage sont protégés : un stockage bloqué n'empêche pas la bascule de la session.
 */

export type Theme = 'light' | 'dark';

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export const STORAGE_KEY = 'pp-theme';

const isTheme = (value: unknown): value is Theme => value === 'light' || value === 'dark';

/** Choix gardé, ou `null` s'il manque, est invalide ou si le stockage est inaccessible. */
export function storedTheme(storage: StorageLike | null): Theme | null {
  try {
    const value = storage?.getItem(STORAGE_KEY) ?? null;
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

/** Thème en vigueur : `data-theme` de la racine, sinon la préférence du système. */
export function currentTheme(root: HTMLElement, prefersDark: boolean): Theme {
  const set = root.dataset['theme'];
  if (isTheme(set)) return set;
  return prefersDark ? 'dark' : 'light';
}

/** Met à jour l'état pressé de chaque bouton. */
function syncPressed(theme: Theme, scope: ParentNode): void {
  for (const button of scope.querySelectorAll<HTMLElement>('[data-theme-toggle]')) {
    button.setAttribute('aria-pressed', String(theme === 'dark'));
  }
}

/** Pose le thème sur la racine et met à jour l'état pressé de chaque bouton. */
export function apply(theme: Theme, scope: ParentNode, root: HTMLElement): void {
  root.dataset['theme'] = theme;
  syncPressed(theme, scope);
}

/** Bascule vers l'autre thème et le garde ; renvoie le nouveau thème. */
export function toggle(
  scope: ParentNode,
  root: HTMLElement,
  storage: StorageLike | null,
  prefersDark: boolean,
): Theme {
  const next: Theme = currentTheme(root, prefersDark) === 'dark' ? 'light' : 'dark';
  apply(next, scope, root);
  try {
    storage?.setItem(STORAGE_KEY, next);
  } catch {
    // Stockage refusé : le choix vaut pour cette page seulement.
  }
  return next;
}

/** Resynchronise `aria-pressed` quand le système change de thème et qu'aucun choix n'est posé. */
export function refresh(
  scope: ParentNode,
  root: HTMLElement,
  storage: StorageLike | null,
  prefersDark: boolean,
): void {
  if (storedTheme(storage) === null && root.dataset['theme'] === undefined) {
    syncPressed(currentTheme(root, prefersDark), scope);
  }
}

/** Révèle chaque `[data-theme-toggle]`, restaure le choix gardé et le relie ; renvoie leur nombre. */
export function install(
  scope: ParentNode,
  root: HTMLElement,
  storage: StorageLike | null,
  prefersDark: () => boolean,
): number {
  const buttons = Array.from(scope.querySelectorAll<HTMLElement>('[data-theme-toggle]'));
  if (buttons.length === 0) return 0;
  const stored = storedTheme(storage);
  // Sans choix gardé, `data-theme` reste absent : le thème suit le système, même s'il change.
  if (stored) apply(stored, scope, root);
  else syncPressed(currentTheme(root, prefersDark()), scope);
  for (const button of buttons) {
    button.hidden = false;
    button.addEventListener('click', () => toggle(scope, root, storage, prefersDark()));
  }
  return buttons.length;
}
