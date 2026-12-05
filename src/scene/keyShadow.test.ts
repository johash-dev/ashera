import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM } from '../room';
import { keyShadow } from './keyShadow';

describe('keyShadow', () => {
  const { position, extent, far } = keyShadow(ASHERS_ROOM);
  const corners: (readonly [number, number])[] = [
    [-ASHERS_ROOM.width / 2, -ASHERS_ROOM.depth / 2],
    [ASHERS_ROOM.width / 2, -ASHERS_ROOM.depth / 2],
    [-ASHERS_ROOM.width / 2, ASHERS_ROOM.depth / 2],
    [ASHERS_ROOM.width / 2, ASHERS_ROOM.depth / 2],
  ];

  it('puts the light above the ceiling line, on the south side, looking at the floor centre', () => {
    expect(position[1]).toBeGreaterThan(ASHERS_ROOM.ceilingHeight);
    expect(position[2]).toBeGreaterThan(0);
  });

  it('covers the whole floor from the light, with the far plane reaching past it', () => {
    for (const [x, z] of corners) {
      const distance = Math.hypot(x - position[0], 0 - position[1], z - position[2]);
      expect(distance).toBeLessThan(far);
      expect(Math.abs(x)).toBeLessThanOrEqual(extent);
      expect(Math.abs(z)).toBeLessThanOrEqual(extent);
    }
  });
});
