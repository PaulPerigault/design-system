// Contrôles par page rejoués dans un navigateur : reflow, ordre de tabulation, impression.

/** Défilement horizontal à 320 px (WCAG 1.4.10) et premier arrêt de Tab (WCAG 2.4.1). */
export async function layoutProblems(page, label) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  await page.keyboard.press('Tab');
  const first = await page.evaluate(() => document.activeElement?.className ?? '');
  return [
    ...(overflow ? [`${label} : défilement horizontal à 320 px`] : []),
    ...(String(first).includes('pp-skip-link')
      ? []
      : [`${label} : le premier arrêt de Tab n'est pas le lien d'évitement`]),
  ];
}

const PRINT_HIDDEN = ['.pp-skip-link', '.pp-theme-toggle', '.pp-newsletter', '.pp-cta__action'];

/** À l'impression, lien d'évitement, bascule de thème et formulaires ne s'impriment pas. */
export async function printProblems(page, label) {
  await page.emulateMedia({ media: 'print' });
  const shown = await page.evaluate(
    (selectors) =>
      selectors.filter((s) => {
        const el = document.querySelector(s);
        return el && getComputedStyle(el).display !== 'none';
      }),
    PRINT_HIDDEN,
  );
  await page.emulateMedia({ media: 'screen' });
  return shown.map((s) => `${label} : ${s} visible à l'impression`);
}
