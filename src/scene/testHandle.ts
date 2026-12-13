import { type Item, type SofaChoice, type TvSize } from '../editor';
import { type WallId } from '../room';
import { type HiddenSurfaces } from './cutaway';
import type { Light, LightChange } from './lightRig';
import type { ViewId } from './views';

/**
 * Dev-only window handle that lets Playwright assert scene state without reading pixels.
 * Never relied on by app code. Absent from production builds.
 */
export interface SceneTestState {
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
  /**
   * The air conditioner's box along the Room's axes (centre and size, feet), and whether every drawn Item
   * stays clear of it (null until the Items are first reported).
   */
  airConditioner: {
    position: readonly [number, number, number];
    size: readonly [number, number, number];
    itemsClear: boolean | null;
  };
  /** Items drawn in the scene: type, Catalog size, centre (feet) and facing. */
  items: readonly Pick<Item, 'type' | 'size' | 'position' | 'facing'>[];
  /** TV size shown, in inches; null until the Items are first reported. */
  tvSize: TvSize | null;
  /** Sofa shown; null until the Items are first reported. */
  sofa: SofaChoice | null;
  /** Number of Fitting plates mounted in the scene; 0 until the first frame is drawn. */
  fittings: number;
  /** WebGL draw calls in the latest frame; 0 until the first frame is drawn. */
  drawCalls: number;
  /** Current Cutaway; updated whenever the camera moves, null before the first frame. */
  hidden: HiddenSurfaces | null;
  /** The light rig as drawn: every light's colour, brightness and on/off. */
  lights: readonly Light[];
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

export function reportItems(
  items: readonly Item[],
  tvSize: TvSize,
  sofa: SofaChoice,
  clearOfAirConditioner: boolean,
): void {
  if (import.meta.env.DEV && window.__ASHERA__) {
    window.__ASHERA__.airConditioner.itemsClear = clearOfAirConditioner;
    window.__ASHERA__.items = items.map(({ type, size, position, facing }) => ({
      type,
      size,
      position,
      facing,
    }));
    window.__ASHERA__.tvSize = tvSize;
    window.__ASHERA__.sofa = sofa;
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
