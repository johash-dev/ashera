import { type Item } from '../editor';
import { type Room } from '../room';
import record from './bakeRecord.json';
import { dimLevel, type LightRig } from './lightRig';

/**
 * Baked light (ADR 0007): each light's light, rendered once in Blender into the light-map atlas
 * (`lightmapAtlas.ts`) and stored brightness-only in one colour channel of a light-map image.
 * `npm run bake-light` writes the images and `bakeRecord.json`.
 */

/** One baked light: where its light map is and how to read it back. */
export interface BakedLightMap {
  readonly id: string;
  /** Index into `BakeRecord.images`. */
  readonly image: number;
  /** 0, 1 or 2: red, green or blue. */
  readonly channel: number;
  /** The stored value v (0 to 1) means light of v² × `scale`. */
  readonly scale: number;
}

/** The light-map atlas a bake was made for (`lightmapAtlas`). */
export interface BakeAtlas {
  readonly size: number;
  readonly padding: number;
  readonly chartCount: number;
  readonly texelFeet: number;
  readonly fingerprint: string;
}

/** What a bake was made from and what it wrote. */
export interface BakeRecord {
  /** The Room, Items and baked lights' places at bake time (`bakeInputs`). */
  readonly inputs: unknown;
  /** The atlas the light was baked into; the app's own layout must match it. */
  readonly atlas: BakeAtlas;
  /** Light-map image files, under `public/light/`. */
  readonly images: readonly string[];
  readonly lights: readonly BakedLightMap[];
}

export const BAKE_RECORD: BakeRecord = record;

/** The lights baked into light maps; the others are still painted (docs/specs/natural-light.md). */
export const BAKED_LIGHT_IDS: readonly string[] = ['ceiling-light'];

/** What can be changed on a light live, without baking again (on/off, brightness, colour, name). */
const LIVE_FIELDS = new Set(['on', 'intensity', 'maxIntensity', 'colour', 'label']);

/**
 * Everything a bake depends on, as plain data: the Room, the Items and the places of the lights it bakes. Two bakes
 * from equal inputs are the same light.
 */
export function bakeInputs(
  room: Room,
  items: readonly Item[],
  rig: LightRig,
  bakedIds: readonly string[],
): unknown {
  const lights = rig.filter((light) => bakedIds.includes(light.id));
  return JSON.parse(
    JSON.stringify({ room, items, lights }, (key, value: unknown) =>
      LIVE_FIELDS.has(key) ? undefined : value,
    ),
  );
}

/** How strongly to add each baked light's map (in record order): its dimmer level while on, otherwise nothing. */
export function bakedLightWeights(bake: BakeRecord, rig: LightRig): number[] {
  return bake.lights.map(({ id }) => {
    const light = rig.find((candidate) => candidate.id === id);
    return light?.on ? dimLevel(light) : 0;
  });
}
