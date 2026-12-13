import {
  type Door,
  type Opening,
  type Room,
  skirtingRuns,
  type WallId,
  wallLength,
  type WallFrame,
  wallFrame,
  wallPieces,
} from '../room';

type Vec3 = readonly [number, number, number];

/** An axis-aligned box in scene coordinates (feet): centre and full size. */
export interface Box {
  readonly position: Vec3;
  readonly size: Vec3;
}

/** Box centred `u` along the wall and `w` outward from its interior face, sized `length` × `height` × `depth`. */
function boxOnWall(
  frame: WallFrame,
  u: number,
  w: number,
  y: number,
  length: number,
  height: number,
  depth: number,
): Box {
  const [sx, sz] = frame.start;
  const [ax, az] = frame.along;
  const [ox, oz] = frame.outward;
  const runsAlongX = ax !== 0;
  return {
    position: [sx + ax * u + ox * w, y, sz + az * u + oz * w],
    size: runsAlongX ? [length, height, depth] : [depth, height, length],
  };
}

/**
 * World boxes for a Wall's pieces. Walls grow outward by their thickness; pieces that touch a
 * corner extend by the thickness so the outside corner is closed even when a neighbour is hidden.
 */
export function wallBoxes(room: Room, wall: WallId): Box[] {
  const frame = wallFrame(room, wall);
  const length = wallLength(room, wall);
  const t = room.walls.thickness;
  return wallPieces(room, wall).map(({ u0, u1, v0, v1 }) => {
    const start = u0 === 0 ? -t : u0;
    const end = u1 === length ? length + t : u1;
    return boxOnWall(frame, (start + end) / 2, t / 2, (v0 + v1) / 2, end - start, v1 - v0, t);
  });
}

/** World box for the Beam along the top of a Wall, projecting into the Room. */
export function beamBox(room: Room, wall: WallId): Box {
  const { drop, depth } = room.beams;
  const length = wallLength(room, wall);
  return boxOnWall(
    wallFrame(room, wall),
    length / 2,
    -depth / 2,
    room.ceilingHeight - drop / 2,
    length,
    drop,
    depth,
  );
}

/** World boxes for a Wall's Skirting, standing against its interior face and broken at doorways. */
export function skirtingBoxes(room: Room, wall: WallId): Box[] {
  const frame = wallFrame(room, wall);
  const { height, depth } = room.skirting;
  return skirtingRuns(room, wall).map(({ u0, u1 }) =>
    boxOnWall(frame, (u0 + u1) / 2, -depth / 2, height / 2, u1 - u0, height, depth),
  );
}

/** World boxes for the cap strip on top of each run of a Wall's Skirting, standing a little proud of it. */
export function skirtingCapBoxes(room: Room, wall: WallId): Box[] {
  const frame = wallFrame(room, wall);
  const { height, depth, cap } = room.skirting;
  const capDepth = depth + cap.projection;
  return skirtingRuns(room, wall).map(({ u0, u1 }) =>
    boxOnWall(frame, (u0 + u1) / 2, -capDepth / 2, height + cap.height / 2, u1 - u0, cap.height, capDepth),
  );
}

/**
 * World boxes for the trim round a doorway on its Wall's Room side: a board up each side and one
 * across the head. A board that would lie beyond the Wall's end (a doorway in the corner) is left out.
 */
export function doorFrameBoxes(room: Room, opening: Opening): Box[] {
  const frame = wallFrame(room, opening.wall);
  const length = wallLength(room, opening.wall);
  const { width, projection } = room.doorFrame;
  const left = opening.offset;
  const right = opening.offset + opening.width;
  const top = opening.sill + opening.height;
  const board = (u0: number, u1: number, y0: number, y1: number): Box[] => {
    const start = Math.max(u0, 0);
    const end = Math.min(u1, length);
    return end > start
      ? [
          boxOnWall(
            frame,
            (start + end) / 2,
            -projection / 2,
            (y0 + y1) / 2,
            end - start,
            y1 - y0,
            projection,
          ),
        ]
      : [];
  };
  return [
    ...board(left - width, left, opening.sill, top),
    ...board(right, right + width, opening.sill, top),
    ...board(left - width, right + width, top, top + width),
  ];
}

/** World box for the handle bar on the visible face of a Door leaf, near its free end. */
export function doorHandleBox(room: Room, door: Door): Box {
  const opening = room.openings.find((o) => o.id === door.openingId);
  if (!opening) throw new Error(`Door "${door.id}" refers to missing opening "${door.openingId}".`);
  const { height, length, thickness, projection, inset } = door.handle;
  const hingeU = door.hinge === 'start' ? opening.offset : opening.offset + opening.width;
  const towardFreeEnd = door.hinge === 'start' ? 1 : -1;
  return boxOnWall(
    wallFrame(room, opening.wall),
    hingeU + towardFreeEnd * (door.thickness + projection / 2),
    -(opening.width - inset - length / 2),
    height,
    projection,
    thickness,
    length,
  );
}

/**
 * World box for a Door leaf fixed open 90°: it stands out from the hinge into the Room, flat
 * against the neighbouring Wall, with its thickness running back across the doorway.
 */
export function doorLeafBox(room: Room, door: Door): Box {
  const opening = room.openings.find((o) => o.id === door.openingId);
  if (!opening) throw new Error(`Door "${door.id}" refers to missing opening "${door.openingId}".`);
  const hingeU = door.hinge === 'start' ? opening.offset : opening.offset + opening.width;
  const towardFreeEnd = door.hinge === 'start' ? 1 : -1;
  return boxOnWall(
    wallFrame(room, opening.wall),
    hingeU + (towardFreeEnd * door.thickness) / 2,
    -opening.width / 2,
    opening.height / 2,
    door.thickness,
    opening.height,
    opening.width,
  );
}

/** Thickness of the window pane. */
const GLASS_THICKNESS = 0.02;

/** A window's four frame bars and its single pane, centred in the Wall thickness. */
export function windowBoxes(
  room: Room,
  opening: Opening,
): { frame: Box[]; mullions: Box[]; sill: Box; glass: Box } {
  const frame = wallFrame(room, opening.wall);
  const { width: bar, depth } = room.windowFrame;
  const w = room.walls.thickness / 2;
  const left = opening.offset;
  const right = opening.offset + opening.width;
  const bottom = opening.sill;
  const top = opening.sill + opening.height;
  const midU = (left + right) / 2;
  const midY = (bottom + top) / 2;
  const sideHeight = opening.height - 2 * bar;
  const { sill, mullions } = room.windowFrame;
  const frameFace = (room.walls.thickness - depth) / 2; // where the frame starts, from the interior face
  const innerLeft = left + bar;
  const gap = (opening.width - 2 * bar) / (mullions + 1);
  return {
    frame: [
      boxOnWall(frame, midU, w, bottom + bar / 2, opening.width, bar, depth),
      boxOnWall(frame, midU, w, top - bar / 2, opening.width, bar, depth),
      boxOnWall(frame, left + bar / 2, w, midY, bar, sideHeight, depth),
      boxOnWall(frame, right - bar / 2, w, midY, bar, sideHeight, depth),
    ],
    mullions: Array.from({ length: mullions }, (_, i) =>
      boxOnWall(frame, innerLeft + gap * (i + 1), w, midY, bar, sideHeight, depth),
    ),
    // From the Room side up to the frame, along the whole opening and a little beyond it.
    sill: boxOnWall(
      frame,
      midU,
      (frameFace - sill.projection) / 2,
      bottom + sill.thickness / 2,
      opening.width + 2 * sill.projection,
      sill.thickness,
      frameFace + sill.projection,
    ),
    glass: boxOnWall(frame, midU, w, midY, opening.width, opening.height, GLASS_THICKNESS),
  };
}

// The placeholder air conditioner's shape: look choices, not measurements (feet).
/** Depth of its front layer, shared by the panel, the outlet and the status light. */
const AC_FRONT = 0.04;
/** Gap round the front panel and the outlet, where the body shows as a seam. */
const AC_SEAM = 0.04;
/** Share of the unit's height the air outlet takes along the bottom. */
const AC_OUTLET_SHARE = 0.22;
/** Status light: its width, and its centre's distance from the unit's far end. */
const AC_LIGHT = 0.06;
const AC_LIGHT_INSET = 0.2;

/**
 * The air conditioner's parts: a body backed on its Wall, a front panel on the body's front, the air outlet along
 * the bottom of the front set back behind the panel's face, and a small status light on the panel near its far end
 * (the window end in this Room). Every part stays inside the unit's box.
 */
export function airConditionerBoxes(room: Room): { body: Box; panel: Box; outlet: Box; light: Box } {
  const { wall, offset, bottom, size } = room.airConditioner;
  const [width, height, depth] = size;
  const frame = wallFrame(room, wall);
  const midU = offset + width / 2;
  const bodyDepth = depth - AC_FRONT;
  const innerWidth = width - 2 * AC_SEAM;
  const outletHeight = height * AC_OUTLET_SHARE;
  const outletBottom = bottom + AC_SEAM;
  const panelBottom = outletBottom + outletHeight + AC_SEAM;
  const panelTop = bottom + height - AC_SEAM;
  const panelDepth = AC_FRONT / 2;
  const outletDepth = AC_FRONT / 4;
  return {
    body: boxOnWall(frame, midU, -bodyDepth / 2, bottom + height / 2, width, height, bodyDepth),
    panel: boxOnWall(
      frame,
      midU,
      -(bodyDepth + panelDepth / 2),
      (panelBottom + panelTop) / 2,
      innerWidth,
      panelTop - panelBottom,
      panelDepth,
    ),
    outlet: boxOnWall(
      frame,
      midU,
      -(bodyDepth + outletDepth / 2),
      outletBottom + outletHeight / 2,
      innerWidth,
      outletHeight,
      outletDepth,
    ),
    light: boxOnWall(
      frame,
      offset + width - AC_LIGHT_INSET,
      -(bodyDepth + panelDepth + (AC_FRONT - panelDepth) / 2),
      panelBottom + AC_LIGHT,
      AC_LIGHT,
      AC_LIGHT / 2,
      AC_FRONT - panelDepth,
    ),
  };
}

/** Which LOOK colour a Wall's surface gets: the east (PC) Wall is grey, the others white. The ceiling and Beams are always white. */
export function wallColour(wall: WallId): 'wall' | 'wallGrey' {
  return wall === 'east' ? 'wallGrey' : 'wall';
}
