import { doorSwing, type Room, type WallId } from '../room';
import { type ItemTypeId, type Size, TV_FEET } from './catalog';

/** The compass direction an Item's front points. */
export type Facing = WallId;

/** An Item standing in the Room: centre of its box, its Catalog size and the way it faces, in feet. */
export interface Item {
  readonly id: string;
  readonly type: ItemTypeId;
  readonly position: readonly [number, number, number];
  readonly size: Size;
  readonly facing: Facing;
}

/** A box along the Room's axes: centre and extent west–east, up, north–south (feet). */
export interface ItemBox {
  readonly position: readonly [number, number, number];
  readonly size: Size;
}

/** The space an Item takes along the Room's axes: an Item facing east or west runs its width north–south. */
export function itemBox({ position, size, facing }: Item): ItemBox {
  const [width, height, depth] = size;
  const turned = facing === 'east' || facing === 'west';
  return { position, size: turned ? [depth, height, width] : size };
}

/** Overlaps smaller than this are rounding, not intersection (feet). */
const TOUCH_TOLERANCE = 1e-9;
const AXES = [0, 1, 2] as const;

/** A floor covering other Items stand on, so it never counts as intersecting them. */
const isFloorCovering = (item: Item) => item.type === 'rug';

/** True when `inner`'s footprint lies within `outer`'s (west–east and north–south). */
function footprintWithin(inner: ItemBox, outer: ItemBox): boolean {
  return ([0, 2] as const).every(
    (axis) =>
      Math.abs(inner.position[axis] - outer.position[axis]) <=
      (outer.size[axis] - inner.size[axis]) / 2 + TOUCH_TOLERANCE,
  );
}

/** The TV stand: its top steps down and it has an open shelf, so Items rest on or stand inside its box. */
const holdsItems = (holder: Item, other: Item) =>
  holder.type === 'tv-stand' && footprintWithin(itemBox(other), itemBox(holder));

/** Unit vector (west–east, north–south) of the way an Item's front points. */
const FRONT: Record<Facing, readonly [number, number]> = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
};

/** The way an Item's front points, as a unit vector (west�east, north�south). */
export function frontDirection(facing: Facing): readonly [number, number] {
  return FRONT[facing];
}

/**
 * The TV: its feet stand near its ends and reach past its screen, so an Item between them, wholly in front of
 * the screen, is clear of it.
 */
function standsBetweenFeet(tv: Item, other: Item): boolean {
  if (tv.type !== 'tv-55') return false;
  const [fx, fz] = FRONT[tv.facing];
  const box = itemBox(other);
  const dx = box.position[0] - tv.position[0];
  const dz = box.position[2] - tv.position[2];
  const across = Math.abs(dx * fz - dz * fx) + (fx === 0 ? box.size[0] : box.size[2]) / 2;
  const backEdge = dx * fx + dz * fz - (fx === 0 ? box.size[2] : box.size[0]) / 2;
  const screen = tv.size[2] / 2 - TV_FEET.reach;
  return across <= tv.size[0] / 2 - TV_FEET.inset + TOUCH_TOLERANCE && backEdge >= screen - TOUCH_TOLERANCE;
}

/**
 * True when two Items' boxes overlap; boxes that only touch (one resting on another) do not, a rug
 * (a floor covering) overlaps nothing, an Item within the TV stand's footprint rests on or in it, and an
 * Item between the TV's feet, in front of its screen, is clear of the TV.
 */
export function itemsIntersect(a: Item, b: Item): boolean {
  if (isFloorCovering(a) || isFloorCovering(b)) return false;
  if (holdsItems(a, b) || holdsItems(b, a)) return false;
  if (standsBetweenFeet(a, b) || standsBetweenFeet(b, a)) return false;
  const boxA = itemBox(a);
  const boxB = itemBox(b);
  return AXES.every((axis) => {
    const gap = Math.abs(boxA.position[axis] - boxB.position[axis]);
    return gap < (boxA.size[axis] + boxB.size[axis]) / 2 - TOUCH_TOLERANCE;
  });
}

/**
 * True when an Item's footprint stays out of every Door swing. Conservative: it checks the whole
 * circle the Door leaf's end could reach, not only the quarter it sweeps.
 */
export function clearOfDoorSwing(room: Room, item: Item): boolean {
  const { position, size } = itemBox(item);
  const [x, , z] = position;
  const [width, , depth] = size;
  return room.doors.every((door) => {
    const { hinge, radius } = doorSwing(room, door);
    const nearestX = Math.min(Math.max(hinge[0], x - width / 2), x + width / 2);
    const nearestZ = Math.min(Math.max(hinge[1], z - depth / 2), z + depth / 2);
    return Math.hypot(nearestX - hinge[0], nearestZ - hinge[1]) >= radius;
  });
}
