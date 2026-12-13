import { BoxGeometry, type BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { type Box } from './roomBoxes';

/** How a cushion is stuffed, in feet. */
export interface CushionStuffing {
  /** Edge round; at most half the thinnest side, so a slim roll can get a fully round top. */
  readonly radius: number;
  /** How far each side face swells out at its middle; its edges stay put, so they read as seams. */
  readonly bulge: number;
  /** How far the top sinks at its middle, as if sat on. */
  readonly dip: number;
}

/** Grid steps along each side of the cushion: enough for large rounds and a smooth bulge. */
const STEPS = 16;

/** (1 − u²)(1 − v²): 1 in the middle of a face, 0 along its edges. */
const swell = (u: number, v: number) => Math.max(0, 1 - u * u) * Math.max(0, 1 - v * v);

/** The two axes across a face that looks along `axis` (0 = x, 1 = y, 2 = z). */
const across = (axis: number): readonly [number, number] =>
  axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];

/** The axis a unit-box face normal points along. */
const mainAxis = (v: Vector3): number => {
  const [x, y, z] = [Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)];
  return x >= y && x >= z ? 0 : y >= z ? 1 : 2;
};

/**
 * A stuffed cushion filling a box of `size` centred on the origin (docs/specs/boucle-sofa.md): a rounded
 * box whose four sides swell out towards their middles and whose top dips in its middle. The bottom stays
 * flat. One smooth skin (shared corners), with fabric coordinates in feet projected along each point's
 * main facing, so a tiling fabric texture keeps the same scale everywhere.
 */
export function cushionGeometry(size: Box['size'], { radius, bulge, dip }: CushionStuffing): BufferGeometry {
  const half = new Vector3(size[0] / 2 - bulge, size[1] / 2, size[2] / 2 - bulge);
  const round = Math.min(radius, half.x, half.y, half.z);
  const flat = half.clone().subScalar(round);

  const skin = new BoxGeometry(1, 1, 1, STEPS, STEPS, STEPS);
  const grid = skin.getAttribute('position');
  const faces = skin.getAttribute('normal');
  const unit = new Vector3();
  const face = new Vector3();
  const point = new Vector3();
  const centre = new Vector3();
  const out = new Vector3();
  const positions: number[] = [];
  for (let i = 0; i < grid.count; i++) {
    unit.fromBufferAttribute(grid, i);
    face.fromBufferAttribute(faces, i);
    point.copy(unit).multiply(half).multiplyScalar(2);
    centre.copy(point).clamp(flat.clone().negate(), flat);
    out.subVectors(point, centre);
    if (out.lengthSq() < 1e-12) out.copy(face);
    out.normalize();
    const facing = mainAxis(face);
    const [a, b] = across(facing);
    const sideSwell = facing === 1 ? 0 : swell(2 * unit.getComponent(a), 2 * unit.getComponent(b));
    const vertex = centre.addScaledVector(out, round + bulge * sideSwell);
    if (facing === 1 && face.y > 0) {
      // Measured over the flat top only, so the dip fades out before the round and the top's edge keeps its height.
      const share = (k: number) =>
        flat.getComponent(k) > 0 ? point.getComponent(k) / flat.getComponent(k) : 1;
      vertex.y -= dip * swell(share(a), share(b));
    }
    positions.push(vertex.x, vertex.y, vertex.z);
  }

  skin.setAttribute('position', new Float32BufferAttribute(positions, 3));
  skin.deleteAttribute('normal');
  skin.deleteAttribute('uv');
  const geometry = mergeVertices(skin, 1e-4);
  skin.dispose();
  geometry.computeVertexNormals();
  geometry.setAttribute('uv', fabricCoordinates(geometry));
  return geometry;
}

/** Each point's fabric coordinates: its position in feet across the axis it mostly faces. */
function fabricCoordinates(geometry: BufferGeometry): Float32BufferAttribute {
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const p = new Vector3();
  const n = new Vector3();
  const uv: number[] = [];
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i);
    n.fromBufferAttribute(normal, i);
    const [a, b] = across(mainAxis(n));
    uv.push(p.getComponent(a), p.getComponent(b));
  }
  return new Float32BufferAttribute(uv, 2);
}
