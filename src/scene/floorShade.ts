import { BufferAttribute, PlaneGeometry } from 'three';
import { type Room } from '../room';
import { FLOOR_SHADE_DEPTH, FLOOR_SHADE_RANGE } from './look';

/** Floor vertices per foot: enough to draw the fade smoothly. */
const VERTICES_PER_FOOT = 4;

/** How much of the floor's colour shows at `distance` feet from a Wall: full from the range outwards, dimmest at the Wall. */
function shadeFromWall(distance: number): number {
  const t = Math.min(Math.max(distance / FLOOR_SHADE_RANGE, 0), 1);
  return 1 - FLOOR_SHADE_DEPTH * (1 - t * t * (3 - 2 * t));
}

/**
 * How much of the floor's colour shows at a spot (x, z in feet from the floor centre): full in the open,
 * dimming smoothly towards the Walls and twice over in a corner. It depends only on the Room, never on a light,
 * so it is not baked light.
 */
export function floorShade(room: Room, x: number, z: number): number {
  return shadeFromWall(room.width / 2 - Math.abs(x)) * shadeFromWall(room.depth / 2 - Math.abs(z));
}

/** The floor plane with a grey colour per vertex from `floorShade`, for a material with vertex colours. */
export function shadedFloorGeometry(room: Room): PlaneGeometry {
  const geometry = new PlaneGeometry(
    room.width,
    room.depth,
    Math.round(room.width * VERTICES_PER_FOOT),
    Math.round(room.depth * VERTICES_PER_FOOT),
  );
  const positions = geometry.getAttribute('position');
  const colors = new Float32Array(positions.count * 3);
  for (let i = 0; i < positions.count; i++) {
    const shade = floorShade(room, positions.getX(i), positions.getY(i));
    colors.set([shade, shade, shade], i * 3);
  }
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}
