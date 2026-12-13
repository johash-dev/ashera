import { describe, expect, it } from 'vitest';
import { airConditionerBox } from './airConditioner';
import { ASHERS_ROOM } from './room.config';
import type { Room } from './types';

describe('airConditionerBox', () => {
  it('hangs the unit in the window corner of the Door wall, 6 in from the window wall, 7½–8½ ft up', () => {
    const { position, size } = airConditionerBox(ASHERS_ROOM);
    const [x, y, z] = position;
    const [width, height, depth] = size;
    expect(x - width / 2).toBeCloseTo(-5 + 0.5); // west end, 6 in from the west wall (x = -5)
    expect(width).toBeCloseTo(3);
    expect(y - height / 2).toBeCloseTo(7.5);
    expect(y + height / 2).toBeCloseTo(8.5); // 6 in below the Beam underside (9 ft)
    expect(z + depth / 2).toBeCloseTo(4.5); // back on the south wall
    expect(depth).toBeCloseTo(8 / 12);
  });

  it('runs its width along a Wall that runs north–south', () => {
    const room: Room = { ...ASHERS_ROOM, airConditioner: { ...ASHERS_ROOM.airConditioner, wall: 'east' } };
    const { position, size } = airConditionerBox(room);
    expect(size).toEqual([8 / 12, 1, 3]);
    expect(position[0] + size[0] / 2).toBeCloseTo(5); // back on the east wall
  });
});
