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

const MAX_TABS = 60;
const MIN_OUTLINE = 2;

/** Chaque arrêt de Tab porte un contour visible d'au moins 2 px (WCAG 2.4.7 et 2.4.13). */
export async function focusProblems(page, label) {
  await page.evaluate(() => document.activeElement?.blur());
  const lost = [];
  for (let i = 0; i < MAX_TABS; i += 1) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const css = getComputedStyle(el);
      return {
        name: `${el.tagName.toLowerCase()}${el.className ? `.${String(el.className).split(' ')[0]}` : ''}`,
        style: css.outlineStyle,
        width: Number.parseFloat(css.outlineWidth),
      };
    });
    if (info === null) break;
    if (info.style === 'none' || info.width < MIN_OUTLINE) lost.push(info.name);
  }
  return [...new Set(lost)].map((name) => `${label} : ${name} sans contour de focus visible`);
}

// Valeurs imposées par WCAG 2.2, critère 1.4.12 (espacement du texte).
const SPACING_CSS = `
  * { line-height: 1.5 !important; letter-spacing: 0.12em !important; word-spacing: 0.16em !important; }
  p { margin-block-end: 2em !important; }
`;

/** Exécuté dans la page : éléments de texte qui débordent ou dont le texte est masqué. */
function clippedText() {
  const hasText = (el) =>
    [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent?.trim());
  const isBox = (el) =>
    !(el instanceof SVGElement) &&
    !['inline', 'none'].includes(getComputedStyle(el).display) &&
    getComputedStyle(el).clipPath === 'none';
  const clipping = (el) => {
    const { overflowX, overflowY } = getComputedStyle(el);
    return ['hidden', 'clip'].some((v) => v === overflowX || v === overflowY);
  };
  return [...document.body.querySelectorAll('*')]
    .filter((el) => hasText(el) && isBox(el))
    .filter(
      (el) =>
        el.scrollWidth > el.clientWidth + 1 ||
        (clipping(el) && el.scrollHeight > el.clientHeight + 1),
    )
    .map((el) => `${el.tagName.toLowerCase()} « ${(el.textContent ?? '').trim().slice(0, 40)} »`);
}

/** Texte non masqué ni débordant avec l'espacement de WCAG 1.4.12. À lancer en dernier. */
export async function spacingProblems(page, label) {
  // `addStyleTag` serait bloqué par la CSP de la page ; une feuille construite ne l'est pas.
  await page.evaluate((css) => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, SPACING_CSS);
  const found = await page.evaluate(clippedText);
  return found.map(
    (item) => `${label} : texte coupé ou débordant avec l'espacement 1.4.12 : ${item}`,
  );
}

/** Seuil « bon » du Cumulative Layout Shift (web.dev/articles/cls, Google, 2020 et suivants). */
const CLS_GOOD = 0.1;

/** CLS de la page chargée (entrées `layout-shift` sans interaction récente), sous 0,1. */
export async function shiftProblems(page, label) {
  const cls = await page.evaluate(
    () =>
      new Promise((resolve) => {
        let total = 0;
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) if (!entry.hadRecentInput) total += entry.value;
        }).observe({ type: 'layout-shift', buffered: true });
        setTimeout(() => resolve(total), 500);
      }),
  );
  return cls > CLS_GOOD ? [`${label} : CLS ${cls.toFixed(3)} au-dessus de ${CLS_GOOD}`] : [];
}
