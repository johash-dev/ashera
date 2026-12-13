import { type Item } from '../editor';
import { type WallId } from '../room';
import { type HiddenSurfaces } from './cutaway';
import { type BakeAtlas } from './bakedLight';
import type { Light, LightChange } from './lightRig';
import type { ViewId } from './views';

/** What `npm run bake-light` takes from the app: the scene for Blender and what the bake is made from. */
export interface BakeExport {
  readonly glb: ArrayBuffer;
  readonly inputs: unknown;
  readonly atlas: BakeAtlas;
  readonly lights: readonly Light[];
}

/**
 * Dev-only window handle that lets Playwright assert scene state without reading pixels.
 * Never relied on by app code. Absent from production builds.
 */
export interface SceneTestState {
  /** True once the first frame with the baked light applied has been drawn: the picture is final. */
  ready: boolean;
  /** Selected View; null until the first View is reported. */
  view: ViewId | null;
  room: { width: number; depth: number; ceilingHeight: number };
  /** Number of solid pieces each Wall is built from (around its Openings). */
  pieces: Record<WallId, number>;
  /** Walls with a Beam. */
  beams: readonly WallId[];
  /** The Door is fixed open; angle in degrees from closed. */
  door: { openAngleDeg: number };
  /** Items drawn in the scene: type, Catalog size, centre (feet) and facing. */
  items: readonly Pick<Item, 'type' | 'size' | 'position' | 'facing'>[];
  /** Number of Fitting plates mounted in the scene; 0 until the first frame is drawn. */
  fittings: number;
  /** WebGL draw calls in the latest frame; 0 until the first frame is drawn. */
  drawCalls: number;
  /** Current Cutaway; updated whenever the camera moves, null before the first frame. */
  hidden: HiddenSurfaces | null;
  /** The light rig as drawn: every light's colour, brightness and on/off. */
  lights: readonly Light[];
  /** The baked light: whether it is out of date with the scene, and the atlas the scene laid out. Null until laid out. */
  bake: { stale: boolean; chartCount: number; fingerprint: string } | null;
  /** Dev only: the scene Blender bakes, as GLB bytes (`npm run bake-light`). */
  exportBake?: () => Promise<BakeExport>;
  /** Changes one light by id, as the future device link will. */
  setLight?: (id: string, change: LightChange) => void;
}

declare global {
  interface Window {
    __ASHERA__?: SceneTestState;
  }
}

export function publishSceneState(state: SceneTestState): void {
  if (import.meta.env.DEV) window.__ASHERA__ = state;
}

export function reportFittingsDrawn(count: number): void {
  if (import.meta.env.DEV && window.__ASHERA__) window.__ASHERA__.fittings = count;
}

export function reportHiddenSurfaces(hidden: HiddenSurfaces): void {
  if (import.meta.env.DEV && window.__ASHERA__) window.__ASHERA__.hidden = hidden;
}

export function reportDrawCalls(count: number): void {
  if (import.meta.env.DEV && window.__ASHERA__) window.__ASHERA__.drawCalls = count;
}

export function reportItems(items: readonly Item[]): void {
  if (import.meta.env.DEV && window.__ASHERA__) {
    window.__ASHERA__.items = items.map(({ type, size, position, facing }) => ({
      type,
      size,
      position,
      facing,
    }));
  }
}

export function reportView(view: ViewId): void {
  if (import.meta.env.DEV && window.__ASHERA__) window.__ASHERA__.view = view;
}

export function reportLights(
  lights: readonly Light[],
  setLight: (id: string, change: LightChange) => void,
): void {
  if (import.meta.env.DEV && window.__ASHERA__) {
    window.__ASHERA__.lights = lights;
    window.__ASHERA__.setLight = setLight;
  }
}

export function reportBake(
  bake: NonNullable<SceneTestState['bake']>,
  exportBake: () => Promise<BakeExport>,
): void {
  if (import.meta.env.DEV && window.__ASHERA__) {
    window.__ASHERA__.bake = bake;
    window.__ASHERA__.exportBake = exportBake;
  }
}

export function reportReady(): void {
  if (import.meta.env.DEV && window.__ASHERA__) window.__ASHERA__.ready = true;
}
