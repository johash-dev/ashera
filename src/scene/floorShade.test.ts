import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM } from '../room';
import { FLOOR_SHADE_DEPTH, FLOOR_SHADE_RANGE } from './look';
import { floorShade, shadedFloorGeometry } from './floorShade';

describe('floorShade', () => {
  it('is darkest against a Wall, by the full shade depth', () => {
    expect(floorShade(ASHERS_ROOM, 0, -4.5)).toBeCloseTo(1 - FLOOR_SHADE_DEPTH);
    expect(floorShade(ASHERS_ROOM, -5, 0)).toBeCloseTo(1 - FLOOR_SHADE_DEPTH);
  });

  it('is unchanged from the shade range outwards, including the centre', () => {
    expect(floorShade(ASHERS_ROOM, 0, 0)).toBe(1);
    expect(floorShade(ASHERS_ROOM, -5 + FLOOR_SHADE_RANGE, 0)).toBe(1);
  });

  it('darkens a corner more than a Wall, and fades evenly between', () => {
    expect(floorShade(ASHERS_ROOM, -5, 4.5)).toBeCloseTo((1 - FLOOR_SHADE_DEPTH) ** 2);
    const halfway = floorShade(ASHERS_ROOM, -5 + FLOOR_SHADE_RANGE / 2, 0);
    expect(halfway).toBeGreaterThan(1 - FLOOR_SHADE_DEPTH);
    expect(halfway).toBeLessThan(1);
  });
});

describe('shadedFloorGeometry', () => {
  it('covers the whole floor and gives every vertex a shade colour', () => {
    const geometry = shadedFloorGeometry(ASHERS_ROOM);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.x).toBeCloseTo(-5);
    expect(geometry.boundingBox?.max.y).toBeCloseTo(4.5);
    expect(geometry.getAttribute('color').count).toBe(geometry.getAttribute('position').count);
    geometry.dispose();
  });
});
