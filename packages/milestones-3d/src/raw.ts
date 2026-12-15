import type { ListenTarget } from './bag.ts';

/** Ce que la scène attend d'un canvas : un `HTMLCanvasElement` convient, un faux aussi en test. */
export interface CanvasLike extends ListenTarget {
  /** Style CSSOM de l'élément (jamais l'attribut `style`) ; absent d'un faux canvas de test. */
  readonly style?: {
    setProperty(name: string, value: string): void;
    removeProperty(name: string): string;
  };
  readonly clientWidth: number;
  readonly clientHeight: number;
  /** Un élément du document (`Element` dans le navigateur) : la racine où lire les jetons. */
  readonly parentElement: object | null;
  readonly ownerDocument: { readonly documentElement: object };
  getBoundingClientRect(): {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
}

/**
 * Surface d'une scène du `.wasm`, telle qu'exposée par wasm-bindgen (crates/pp-milestones-wasm).
 * Aucune méthode ne reçoit d'horloge sauf `frame` : la scène agit à la prochaine image.
 */
export interface RawScene {
  /**
   * Une étape de l'initialisation du GPU (`pp-milestones-wasm/src/stages.rs`) : 0 terminé, 1 d'autres
   * étapes suivent, 2 le GPU compile encore. Aucune image n'est dessinée avant la fin.
   */
  gpuStep(): number;
  /** Trace une image d'essai (canvas caché) et pose une clôture ; `warmed()` dit si le GPU a fini. */
  /**
   * Vrai quand le GPU a rattrapé tout ce qui lui a été envoyé ; ne bloque jamais (clôture
   * interrogée, créée au premier appel). Un appel synchrone attend sinon cette file.
   */
  idle(): boolean;
  warmFrame(now: number): void;
  warmed(): boolean;
  frame(now: number): boolean;
  resize(width: number, height: number): void;
  /** Format en pixels CSS (`framingOf`) : active seule en grand ; sans place d'étiquette. */
  setFraming(compact: boolean, short: boolean): void;
  setTheme(theme: Float32Array): void;
  setProgress(progress: number): void;
  progressOf(id: string): number;
  setActive(id: string): boolean;
  setHover(id: string): void;
  pointerMove(x: number, y: number): void;
  pointerLeave(): void;
  setGyro(x: number, y: number): void;
  /** Coordonnées normalisées de -1 à 1, y vers le haut ; chaîne vide si rien. */
  pick(x: number, y: number): string;
  /** Quatre nombres par étape : x, y, rayon rapporté à la hauteur, visibilité (1 ou 0). */
  project(): Float32Array;
  contextLost(): void;
  contextRestored(): void;
  destroy(): void;
  free(): void;
}

export interface SceneInput {
  readonly ids: string[];
  readonly statuses: string[];
  /** 1 quand un badge est attendu pour le jalon, 0 sinon. */
  readonly badges: Uint8Array;
  readonly goal: boolean;
  readonly theme: Float32Array;
  readonly active: string;
}

/** Crée une scène sur un canvas ; lève un code littéral du `.wasm` en cas de refus. */
export interface SceneFactory {
  /** Crée d'avance le contexte WebGL2 (étape à part, pour ne pas former une tâche longue). */
  prepare?(canvas: CanvasLike): void;
  create(canvas: CanvasLike, input: SceneInput): RawScene;
}
