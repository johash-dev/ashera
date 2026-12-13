import { type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { cushionGeometry } from './cushion';

const points = (geometry: BufferGeometry) => {
  const position = geometry.getAttribute('position');
  return Array.from({ length: position.count }, (_, i) => [
    position.getX(i),
    position.getY(i),
    position.getZ(i),
  ]);
};

const bounds = (geometry: BufferGeometry) => {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) throw new Error('expected bounds');
  return {
    min: box.min.toArray().map((c) => Number(c.toFixed(3))),
    max: box.max.toArray().map((c) => Number(c.toFixed(3))),
  };
};

/** How far the front face (+z) stands out at the given height, in its middle across the width. */
const frontAt = (geometry: BufferGeometry, y: number) =>
  Math.max(
    ...points(geometry)
      .filter(([px, py]) => Math.abs((px ?? 0) - 0) < 0.1 && Math.abs((py ?? 0) - y) < 0.1)
      .map(([, , pz]) => pz ?? -Infinity),
  );

describe('cushionGeometry', () => {
  it('fills its box, bulge and all, to within a hundredth of a foot', () => {
    const { min, max } = bounds(cushionGeometry([2, 1.5, 2.5], { radius: 0.4, bulge: 0.1, dip: 0.05 }));
    [-1, -0.75, -1.25].forEach((c, i) => expect(min[i]).toBeCloseTo(c, 2));
    [1, 0.75, 1.25].forEach((c, i) => expect(max[i]).toBeCloseTo(c, 2));
  });

  it('bulges each side out towards its middle, so its edges look pulled in like seams', () => {
    const geometry = cushionGeometry([2, 2, 2], { radius: 0.2, bulge: 0.15, dip: 0 });
    expect(frontAt(geometry, 0)).toBeCloseTo(1, 2);
    expect(frontAt(geometry, 0.7)).toBeLessThan(1 - 0.05);
  });

  it('dips the top in its middle, as if sat on, while its edges keep their height', () => {
    const geometry = cushionGeometry([2, 2, 2], { radius: 0.2, bulge: 0, dip: 0.1 });
    const topMiddle = Math.max(
      ...points(geometry)
        .filter(([px, , pz]) => Math.abs(px ?? 1) < 0.05 && Math.abs(pz ?? 1) < 0.05)
        .map(([, py]) => py ?? -Infinity),
    );
    expect(topMiddle).toBeCloseTo(0.9, 2);
    expect(bounds(geometry).max[1]).toBeCloseTo(1);
  });

  it('rounds up to half the thinnest side, so a slim roll gets a fully round top', () => {
    const geometry = cushionGeometry([2, 3, 1], { radius: 5, bulge: 0, dip: 0 });
    const topZs = points(geometry)
      .filter(([, py]) => (py ?? 0) > 1.499)
      .map(([, , pz]) => Math.abs(pz ?? 1));
    expect(Math.max(...topZs)).toBeLessThan(0.01);
  });

  it('is one smooth skin: shared corners, normals and fabric coordinates on every point', () => {
    const geometry = cushionGeometry([2, 1.5, 2.5], { radius: 0.4, bulge: 0.1, dip: 0.05 });
    expect(geometry.index).not.toBeNull();
    expect(geometry.getAttribute('normal').count).toBe(geometry.getAttribute('position').count);
    expect(geometry.getAttribute('uv').count).toBe(geometry.getAttribute('position').count);
  });
});
