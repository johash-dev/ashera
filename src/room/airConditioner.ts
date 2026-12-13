import type { Room } from './types';
import { wallFrame } from './wallFrame';

/** The space the air conditioner takes, along the Room's axes: centre and extent west–east, up, north–south (feet). */
export function airConditionerBox(room: Room): {
  position: readonly [number, number, number];
  size: readonly [number, number, number];
} {
  const { wall, offset, bottom, size } = room.airConditioner;
  const [width, height, depth] = size;
  const { start, along, outward } = wallFrame(room, wall);
  const u = offset + width / 2;
  const w = -depth / 2; // into the Room from the Wall face
  const runsAlongX = along[0] !== 0;
  return {
    position: [
      start[0] + along[0] * u + outward[0] * w,
      bottom + height / 2,
      start[1] + along[1] * u + outward[1] * w,
    ],
    size: runsAlongX ? [width, height, depth] : [depth, height, width],
  };
}
