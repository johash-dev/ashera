import { type Room } from '../room';

type Vec3 = readonly [number, number, number];

/** How far above the ceiling the key light sits, as a share of the Room's longest side. */
const KEY_RISE = 0.6;
/** How far towards the south it sits, as a share of the Room's longest side. */
const KEY_SOUTH = 0.5;

/** Where the key light stands and how big its shadow map must be (feet), derived from the Room. */
export interface KeyShadow {
  readonly position: Vec3;
  /** Half-width of the square the shadow camera sees. */
  readonly extent: number;
  /** Distance from the light at which the shadow camera stops seeing. */
  readonly far: number;
}

export function keyShadow(room: Room): KeyShadow {
  const longest = Math.max(room.width, room.depth);
  const position: Vec3 = [0, room.ceilingHeight + KEY_RISE * longest, KEY_SOUTH * longest];
  // Everything in the Room lies within a sphere round the floor centre, so a square that wide always covers it.
  const reach = Math.hypot(room.width, room.depth, room.ceilingHeight) / 2;
  return { position, extent: reach, far: Math.hypot(...position) + reach };
}
