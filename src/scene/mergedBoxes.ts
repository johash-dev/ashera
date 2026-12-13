import {
  BoxGeometry,
  type BufferGeometry,
  CylinderGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Box } from './roomBoxes';

/**
 * A box, optionally turned about the vertical axis (a positive angle turns its x axis towards -z), with its
 * edges rounded by `radius` feet (0 = sharp). Without a radius the edges get the default soft round.
 */
export type DrawnBox = Box & { readonly yawRad?: number; readonly radius?: number };

/** The default edge round, about half an inch: enough to catch a highlight without changing a silhouette. */
const EDGE_RADIUS = 0.04;
/** A round never takes more than this share of a box's thinnest side, so slim boxes (Walls, slats) stay flat. */
const MAX_ROUND_SHARE = 0.25;
/** Curve segments per rounded corner: two is smooth enough at this scale and keeps the triangle count low. */
const ROUND_SEGMENTS = 2;

function boxGeometry([width, height, depth]: Box['size'], radius: number): BufferGeometry {
  const round = Math.min(radius, Math.min(width, height, depth) * MAX_ROUND_SHARE);
  return round > 0
    ? new RoundedBoxGeometry(width, height, depth, ROUND_SEGMENTS, round)
    : new BoxGeometry(width, height, depth);
}

/** A round post: `height` along `axis`, `radius` across, centred on `position`. */
export interface DrawnCylinder {
  readonly kind: 'cylinder';
  readonly position: Box['position'];
  readonly radius: number;
  readonly height: number;
  readonly axis: 'x' | 'y' | 'z';
}

/** An egg-like blob that just fits the box of this size centred on `position`. */
export interface DrawnEllipsoid {
  readonly kind: 'ellipsoid';
  readonly position: Box['position'];
  readonly size: Box['size'];
}

/**
 * A half ring bent over the top of the box of this size centred on `position`: its two ends rest on the
 * box's bottom, its crown touches the box's top. The ring runs along the box's width (x), turned by
 * `yawRad` like a box.
 */
export interface DrawnArch {
  readonly kind: 'arch';
  readonly position: Box['position'];
  readonly size: Box['size'];
  readonly yawRad?: number;
}

/**
 * A plump rounded box, like a cushion: its edges rounded by `radius` feet, up to half its thinnest side
 * (a box's round stops at a quarter), so a slim roll can get a fully round top.
 */
export interface DrawnPillow {
  readonly kind: 'pillow';
  readonly position: Box['position'];
  readonly size: Box['size'];
  readonly radius: number;
}

/** Anything the merger can draw: a rounded box or one of the round shapes. */
export type DrawnShape = DrawnBox | DrawnCylinder | DrawnEllipsoid | DrawnArch | DrawnPillow;

/**
 * A cylinder filling the box: its height along `axis` (by default the box's thinnest side, so a flat
 * box makes a cup or a disc) and as wide as the box is narrow across it.
 */
export function cylinderIn(
  { position, size }: Box,
  axis: DrawnCylinder['axis'] = thinnestAxis(size),
): DrawnCylinder {
  const index = AXES.indexOf(axis);
  const across = size.filter((_, i) => i !== index);
  return { kind: 'cylinder', position, radius: Math.min(...across) / 2, height: size[index] ?? 0, axis };
}

/** An egg filling the box. */
export function ellipsoidIn({ position, size }: Box): DrawnEllipsoid {
  return { kind: 'ellipsoid', position, size };
}

/** A pillow filling the box, its edges rounded by `radius` (at most half the box's thinnest side). */
export function pillowIn({ position, size }: Box, radius: number): DrawnPillow {
  return { kind: 'pillow', position, size, radius: Math.min(radius, Math.min(...size) / 2) };
}

/** An arch filling the box, running along its longer horizontal side. */
export function archIn({ position, size: [width, height, depth] }: Box): DrawnArch {
  return depth > width
    ? { kind: 'arch', position, size: [depth, height, width], yawRad: Math.PI / 2 }
    : { kind: 'arch', position, size: [width, height, depth] };
}

const AXES = ['x', 'y', 'z'] as const;

function thinnestAxis(size: Box['size']): DrawnCylinder['axis'] {
  const thinnest = Math.min(...size);
  return AXES[size.indexOf(thinnest)] ?? 'y';
}

/** Curve segments per pillow corner: its rounds are large, so they need more than a box's two to look round. */
const PILLOW_SEGMENTS = 6;

/** Segments round a cylinder, an ellipsoid and an arch's ring: enough to read as round at this scale. */
const ROUND_SIDES = 16;
const ARCH_STEPS = 16;

const UP = new Vector3(0, 1, 0);
const UNIT = new Vector3(1, 1, 1);

/** A geometry for the shape, centred on the origin, before it is moved to its place. */
function shapeGeometry(shape: DrawnShape): BufferGeometry {
  if (!('kind' in shape)) return boxGeometry(shape.size, shape.radius ?? EDGE_RADIUS);
  switch (shape.kind) {
    case 'cylinder': {
      const geometry = new CylinderGeometry(shape.radius, shape.radius, shape.height, ROUND_SIDES);
      if (shape.axis === 'x') geometry.rotateZ(Math.PI / 2);
      if (shape.axis === 'z') geometry.rotateX(Math.PI / 2);
      return geometry;
    }
    case 'pillow':
      return new RoundedBoxGeometry(...shape.size, PILLOW_SEGMENTS, shape.radius);
    case 'ellipsoid': {
      const geometry = new SphereGeometry(0.5, ROUND_SIDES, ROUND_SIDES / 2);
      geometry.scale(...shape.size);
      return geometry;
    }
    case 'arch': {
      const [width, height, depth] = shape.size;
      // A unit ring of tube share `share`, stretched to the box: its outer edge reaches the box's sides
      // and top, and its ends (a tube across) rest on the box's bottom. The tube is as thick as the box is deep.
      const tube = Math.min(depth, height) / 2;
      const share = (2 * tube) / (width / 2 + height);
      const ring = new TorusGeometry(1, share, 6, ARCH_STEPS, Math.PI);
      const sideReach = width / 2 / (1 + share);
      const topReach = height / (1 + 2 * share);
      ring.scale(sideReach, topReach, tube / share);
      ring.translate(0, -height / 2 + share * topReach, 0);
      return ring;
    }
  }
}

/**
 * One geometry drawn as a single mesh for all the shapes: parts of an Item that share a material cost one
 * draw call however many there are. Shapes are in scene coordinates, so the mesh sits at the origin.
 */
export function mergeBoxes(shapes: readonly DrawnShape[]): BufferGeometry {
  const pieces = shapes.map((shape) => {
    const geometry = shapeGeometry(shape);
    const yawRad = 'yawRad' in shape ? (shape.yawRad ?? 0) : 0;
    geometry.applyMatrix4(
      new Matrix4().compose(
        new Vector3(...shape.position),
        new Quaternion().setFromAxisAngle(UP, yawRad),
        UNIT,
      ),
    );
    return geometry;
  });
  // Rounded boxes have no index and the other shapes do; geometries only merge when all alike.
  const mixed = pieces.some((piece) => piece.index) && pieces.some((piece) => !piece.index);
  const merged = mergeGeometries(
    mixed ? pieces.map((piece) => (piece.index ? piece.toNonIndexed() : piece)) : pieces,
  );
  pieces.forEach((piece) => piece.dispose());
  if (!merged) throw new Error('mergeBoxes: needs at least one box');
  return merged;
}
