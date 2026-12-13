import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM as room, floorBounds, WALLS, clearHeightAtWall } from '../room';
import { CATALOG } from './catalog';
import { clearOfDoorSwing, itemBox, itemsIntersect } from './items';
import { lampItems } from './lamp';
import { sofaItems } from './sofa';

describe('lampItems', () => {
  const [lamp, ...rest] = lampItems(room);
  if (!lamp || rest.length > 0) throw new Error('expected exactly one lamp');
  const [sofa] = sofaItems(room);
  if (!sofa) throw new Error('no sofa');

  it('is a floor lamp of its Catalog size, standing on the floor', () => {
    expect(lamp.type).toBe('floor-lamp');
    expect(lamp.size).toEqual(CATALOG['floor-lamp'].size);
    expect(CATALOG['floor-lamp'].placeholder).toBe(true);
    expect(lamp.position[1] - lamp.size[1] / 2).toBeCloseTo(0);
  });

  it('stands in the window corner: against the window wall, clear of it, north of the sofa end', () => {
    const { position, size } = itemBox(lamp);
    const { minX } = floorBounds(room);
    expect(position[0] - size[0] / 2).toBeGreaterThan(minX);
    expect(position[0] - size[0] / 2).toBeLessThan(minX + 0.5);
    expect(position[2] + size[2] / 2).toBeLessThan(sofa.position[2] - sofa.size[2] / 2);
  });

  it('is inside the Room, below the Beams, off the sofa and out of the Door swing', () => {
    const { maxX, minZ, maxZ } = floorBounds(room);
    const { position, size } = itemBox(lamp);
    expect(position[0] + size[0] / 2).toBeLessThanOrEqual(maxX);
    expect(position[2] - size[2] / 2).toBeGreaterThanOrEqual(minZ);
    expect(position[2] + size[2] / 2).toBeLessThanOrEqual(maxZ);
    expect(position[1] + size[1] / 2).toBeLessThanOrEqual(
      Math.min(...WALLS.map((w) => clearHeightAtWall(room, w))),
    );
    expect(itemsIntersect(lamp, sofa)).toBe(false);
    expect(clearOfDoorSwing(room, lamp)).toBe(true);
  });
});
