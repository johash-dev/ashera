import type { Opening, Room, WallId } from './types';

/** Every Wall, in compass order. */
export const WALLS: readonly WallId[] = ['north', 'east', 'south', 'west'];

/** Interior length of a wall. */
export function wallLength(room: Room, wall: WallId): number {
  return wall === 'north' || wall === 'south' ? room.width : room.depth;
}

/** Height of the underside of the beam on a wall, or the ceiling height if it has none. */
export function clearHeightAtWall(room: Room, wall: WallId): number {
  return room.beams.walls.includes(wall) ? room.ceilingHeight - room.beams.drop : room.ceilingHeight;
}

/** Floor footprint centred on the origin: x runs west→east, z runs north(−)→south(+). */
export function floorBounds(room: Room): {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
} {
  return {
    minX: -room.width / 2,
    maxX: room.width / 2,
    minZ: -room.depth / 2,
    maxZ: room.depth / 2,
  };
}

function overlaps(a: Opening, b: Opening): boolean {
  return a.offset < b.offset + b.width && b.offset < a.offset + a.width;
}

/**
 * Checks the room's physical invariants. Returns a list of human-readable problems;
 * an empty list means the room is consistent. Run on every measurement change.
 */
export function validateRoom(room: Room): string[] {
  const problems: string[] = [];

  if (room.width <= 0 || room.depth <= 0 || room.ceilingHeight <= 0) {
    problems.push('Room dimensions must be positive.');
  }
  if (room.beams.drop >= room.ceilingHeight) {
    problems.push('Beam drop must be less than the ceiling height.');
  }
  if (room.walls.thickness <= 0) {
    problems.push('Wall thickness must be positive.');
  }
  if (room.skirting.height <= 0 || room.skirting.depth <= 0) {
    problems.push('Skirting depth and height must be positive.');
  }
  if (room.skirting.cap.height <= 0 || room.skirting.cap.projection <= 0) {
    problems.push('Skirting cap height and projection must be positive.');
  }
  if (room.floorTile.length <= 0 || room.floorTile.width <= 0) {
    problems.push('Floor tile length and width must be positive.');
  }
  if (room.windowFrame.width <= 0 || room.windowFrame.depth <= 0) {
    problems.push('Window frame width and depth must be positive.');
  }
  if (room.windowFrame.sill.projection <= 0 || room.windowFrame.sill.thickness <= 0) {
    problems.push('Window sill projection and thickness must be positive.');
  }
  if (!Number.isInteger(room.windowFrame.mullions) || room.windowFrame.mullions < 0) {
    problems.push('Window mullions must be a whole number, zero or more.');
  }
  if (room.doorFrame.width <= 0 || room.doorFrame.projection <= 0) {
    problems.push('Door frame width and projection must be positive.');
  }

  const ids = new Set<string>();
  for (const opening of room.openings) {
    if (ids.has(opening.id)) problems.push(`Duplicate opening id "${opening.id}".`);
    ids.add(opening.id);

    const length = wallLength(room, opening.wall);
    if (opening.offset < 0 || opening.offset + opening.width > length) {
      problems.push(`Opening "${opening.id}" does not fit on the ${opening.wall} wall (${length} ft).`);
    }
    const top = opening.sill + opening.height;
    const clear = clearHeightAtWall(room, opening.wall);
    if (top > clear) {
      problems.push(`Opening "${opening.id}" top (${top} ft) is above the clear height (${clear} ft).`);
    }
    if (opening.kind === 'doorway' && opening.sill !== 0) {
      problems.push(`Doorway "${opening.id}" must start at floor level.`);
    }
  }

  for (let i = 0; i < room.openings.length; i++) {
    for (let j = i + 1; j < room.openings.length; j++) {
      const a = room.openings[i];
      const b = room.openings[j];
      if (a && b && a.wall === b.wall && overlaps(a, b)) {
        problems.push(`Openings "${a.id}" and "${b.id}" overlap on the ${a.wall} wall.`);
      }
    }
  }

  for (const door of room.doors) {
    if (door.thickness <= 0) problems.push(`Door "${door.id}" thickness must be positive.`);
    const { height, length, thickness, projection, inset } = door.handle;
    if (height <= 0 || length <= 0 || thickness <= 0 || projection <= 0 || inset < 0) {
      problems.push(`Door "${door.id}" handle sizes must be positive.`);
    }
    const opening = room.openings.find((o) => o.id === door.openingId);
    if (!opening) problems.push(`Door "${door.id}" refers to missing opening "${door.openingId}".`);
    else if (opening.kind !== 'doorway') {
      problems.push(`Door "${door.id}" must fill a doorway, not a ${opening.kind}.`);
    }
  }

  const fittingIds = new Set<string>();
  for (const fitting of room.fittings) {
    if (fittingIds.has(fitting.id)) problems.push(`Duplicate fitting id "${fitting.id}".`);
    fittingIds.add(fitting.id);

    const { surface } = fitting;
    const [spanU, spanV] =
      surface === 'ceiling'
        ? [room.width, room.depth]
        : [wallLength(room, surface), clearHeightAtWall(room, surface)];
    const [u, v] = fitting.centre;
    const [w, h] = fitting.size;
    const [left, right, bottom, top] = [u - w / 2, u + w / 2, v - h / 2, v + h / 2];
    const inOpening = room.openings.some(
      (o) =>
        o.wall === surface &&
        left < o.offset + o.width &&
        o.offset < right &&
        bottom < o.sill + o.height &&
        o.sill < top,
    );
    if (w <= 0 || h <= 0 || left < 0 || right > spanU || bottom < 0 || top > spanV || inOpening) {
      problems.push(`Fitting "${fitting.id}" does not fit on the ${surface}.`);
    }
  }

  const unit = room.airConditioner;
  const [unitWidth, unitHeight, unitDepth] = unit.size;
  const unitEnd = unit.offset + unitWidth;
  const unitTop = unit.bottom + unitHeight;
  const unitInOpening = room.openings.some(
    (o) =>
      o.wall === unit.wall &&
      unit.offset < o.offset + o.width &&
      o.offset < unitEnd &&
      unit.bottom < o.sill + o.height &&
      o.sill < unitTop,
  );
  if (
    unitWidth <= 0 ||
    unitHeight <= 0 ||
    unitDepth <= 0 ||
    unit.offset < 0 ||
    unitEnd > wallLength(room, unit.wall) ||
    unit.bottom < 0 ||
    unitTop > clearHeightAtWall(room, unit.wall) ||
    unitInOpening
  ) {
    problems.push(`Air conditioner does not fit on the ${unit.wall} wall.`);
  }

  return problems;
}
