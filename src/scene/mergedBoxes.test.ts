import { describe, expect, it } from 'vitest';
import { archIn, cylinderIn, type DrawnShape, ellipsoidIn, mergeBoxes, pillowIn } from './mergedBoxes';

describe('mergeBoxes', () => {
  it('joins sharp boxes into one geometry, 24 vertices each', () => {
    const geometry = mergeBoxes([
      { position: [0, 0, 0], size: [1, 1, 1], radius: 0 },
      { position: [5, 0, 0], size: [1, 1, 1], radius: 0 },
      { position: [0, 3, 0], size: [2, 1, 1], radius: 0 },
    ]);
    expect(geometry.getAttribute('position').count).toBe(72);
  });

  it('rounds the edges by default: more vertices than a sharp box, but no vertex at a corner', () => {
    const geometry = mergeBoxes([{ position: [0, 0, 0], size: [2, 2, 2] }]);
    const position = geometry.getAttribute('position');
    expect(position.count).toBeGreaterThan(24);
    for (let i = 0; i < position.count; i++) {
      const atCorner = [position.getX(i), position.getY(i), position.getZ(i)].every(
        (c) => Math.abs(c) > 0.999,
      );
      expect(atCorner).toBe(false);
    }
  });

  it('rounds without changing the size: the bounds are the box itself', () => {
    const geometry = mergeBoxes([{ position: [3, 1, -2], size: [4, 2, 0.5] }]);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.toArray().map((c) => Number(c.toFixed(4)))).toEqual([1, 0, -2.25]);
    expect(geometry.boundingBox?.max.toArray().map((c) => Number(c.toFixed(4)))).toEqual([5, 2, -1.75]);
  });

  it('never rounds a thin box more than a quarter of its thinnest side, so a wall stays a wall', () => {
    const geometry = mergeBoxes([{ position: [0, 0, 0], size: [10, 10, 0.1], radius: 5 }]);
    const position = geometry.getAttribute('position');
    const frontFaceXs = Array.from({ length: position.count }, (_, i) => i)
      .filter((i) => position.getZ(i) > 0.049)
      .map((i) => Math.abs(position.getX(i)));
    expect(Math.max(...frontFaceXs)).toBeGreaterThan(4.9);
  });

  it('rounds a pillow by up to half its thinnest side, so a slim roll gets a fully round top', () => {
    const geometry = mergeBoxes([pillowIn({ position: [0, 0, 0], size: [2, 3, 1] }, 5)]);
    const position = geometry.getAttribute('position');
    // At the very top (y = 1.5) a half-round over the 1 ft depth leaves no flat run front to back.
    const topZs = Array.from({ length: position.count }, (_, i) => i)
      .filter((i) => position.getY(i) > 1.499)
      .map((i) => Math.abs(position.getZ(i)));
    expect(Math.max(...topZs)).toBeLessThan(0.01);
  });

  it('keeps a pillow to its box: the bounds are the box itself', () => {
    const geometry = mergeBoxes([pillowIn({ position: [3, 1, -2], size: [1.9, 2, 0.8] }, 0.3)]);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.toArray().map((c) => Number(c.toFixed(4)))).toEqual([2.05, 0, -2.4]);
    expect(geometry.boundingBox?.max.toArray().map((c) => Number(c.toFixed(4)))).toEqual([3.95, 2, -1.6]);
  });

  it('keeps each box where it is, so the merged bounds enclose them all', () => {
    const geometry = mergeBoxes([
      { position: [0, 0, 0], size: [2, 2, 2] },
      { position: [10, 4, -6], size: [2, 2, 2] },
    ]);
    geometry.computeBoundingBox();
    expect(geometry.boundingBox?.min.toArray()).toEqual([-1, -1, -7]);
    expect(geometry.boundingBox?.max.toArray()).toEqual([11, 5, 1]);
  });

  it('turns a yawed box about its centre: a positive angle points its x axis towards -z', () => {
    const geometry = mergeBoxes([{ position: [0, 0, 0], size: [4, 1, 1], yawRad: Math.PI / 2 }]);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) throw new Error('expected bounds');
    expect(box.max.x - box.min.x).toBeCloseTo(1);
    expect(box.max.z - box.min.z).toBeCloseTo(4);
  });

  it('refuses an empty list rather than drawing nothing silently', () => {
    expect(() => mergeBoxes([])).toThrow();
  });
});

describe('mergeBoxes with round shapes', () => {
  function boundsOf(shape: DrawnShape) {
    const geometry = mergeBoxes([shape]);
    geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    if (!box) throw new Error('expected bounds');
    return { min: box.min.toArray(), max: box.max.toArray() };
  }

  /** Round shapes are polygons, so their extreme points stop a hair short of the exact bounds. */
  function expectBounds(actual: { min: number[]; max: number[] }, min: number[], max: number[]) {
    min.forEach((c, i) => expect(actual.min[i]).toBeCloseTo(c, 1));
    max.forEach((c, i) => expect(actual.max[i]).toBeCloseTo(c, 1));
  }

  it('draws a cylinder standing on its axis: the radius across, the height up', () => {
    expectBounds(
      boundsOf({ kind: 'cylinder', position: [1, 2, 3], radius: 0.5, height: 4, axis: 'y' }),
      [0.5, 0, 2.5],
      [1.5, 4, 3.5],
    );
  });

  it('lays a cylinder along the x axis when asked', () => {
    expectBounds(
      boundsOf({ kind: 'cylinder', position: [0, 0, 0], radius: 1, height: 4, axis: 'x' }),
      [-2, -1, -1],
      [2, 1, 1],
    );
  });

  it('fits an ellipsoid inside its box', () => {
    expectBounds(
      boundsOf({ kind: 'ellipsoid', position: [0, 1, 0], size: [2, 1, 4] }),
      [-1, 0.5, -2],
      [1, 1.5, 2],
    );
  });

  it('bends an arch over its box: ends on the bottom, the top at the box top, within the width', () => {
    const { min, max } = boundsOf({ kind: 'arch', position: [0, 1, 0], size: [4, 2, 0.2] });
    expect(min[0]).toBeGreaterThanOrEqual(-2.001);
    expect(max[0]).toBeLessThanOrEqual(2.001);
    expect(min[1]).toBeGreaterThanOrEqual(-0.001);
    expect(max[1]).toBeLessThanOrEqual(2.001);
    expect(max[1]).toBeGreaterThan(1.9);
  });

  it('merges round shapes with boxes into one geometry', () => {
    const geometry = mergeBoxes([
      { position: [0, 0, 0], size: [1, 1, 1] },
      { kind: 'cylinder', position: [5, 0, 0], radius: 0.5, height: 1, axis: 'y' },
      { kind: 'ellipsoid', position: [0, 5, 0], size: [1, 1, 1] },
      { kind: 'arch', position: [0, 0, 5], size: [2, 1, 0.2] },
    ]);
    expect(geometry.getAttribute('position').count).toBeGreaterThan(100);
  });
});

describe('round shapes that fit a box', () => {
  const BOX = { position: [1, 2, 3], size: [2, 6, 4] } as const;

  it('stands a cylinder in the box on the axis asked for, as wide as the box is narrow across it', () => {
    expect(cylinderIn(BOX, 'y')).toEqual({
      kind: 'cylinder',
      position: [1, 2, 3],
      radius: 1,
      height: 6,
      axis: 'y',
    });
  });

  it('lays the cylinder along the box’s thinnest side when no axis is given: a cup, not a post', () => {
    const cup = cylinderIn({ position: [0, 0, 0], size: [3, 2, 0.5] });
    expect(cup).toMatchObject({ axis: 'z', radius: 1, height: 0.5 });
  });

  it('fits an ellipsoid to the box and an arch to the box', () => {
    expect(ellipsoidIn(BOX)).toEqual({ kind: 'ellipsoid', position: [1, 2, 3], size: [2, 6, 4] });
    expect(archIn({ position: [1, 2, 3], size: [4, 6, 2] })).toEqual({
      kind: 'arch',
      position: [1, 2, 3],
      size: [4, 6, 2],
    });
  });

  it('turns the arch to run along the longer horizontal side, so it spans a box that faces east or west', () => {
    expect(archIn({ position: [0, 0, 0], size: [1, 2, 6] })).toEqual({
      kind: 'arch',
      position: [0, 0, 0],
      size: [6, 2, 1],
      yawRad: Math.PI / 2,
    });
  });
});
