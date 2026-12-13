import { describe, expect, it } from 'vitest';
import { BOUCLE_SIZE, boucleBumps } from './boucle';

const at = (bumps: Uint8Array, x: number, y: number) =>
  bumps[((y + BOUCLE_SIZE) % BOUCLE_SIZE) * BOUCLE_SIZE + ((x + BOUCLE_SIZE) % BOUCLE_SIZE)] ?? 0;

/** Mean height step between column `x` and the next one, wrapping. */
const stepAfter = (bumps: Uint8Array, x: number) => {
  let sum = 0;
  for (let y = 0; y < BOUCLE_SIZE; y++) sum += Math.abs(at(bumps, x + 1, y) - at(bumps, x, y));
  return sum / BOUCLE_SIZE;
};

describe('boucleBumps', () => {
  it('is a power-of-two square of heights', () => {
    expect(Math.log2(BOUCLE_SIZE) % 1).toBe(0);
    expect(boucleBumps()).toHaveLength(BOUCLE_SIZE * BOUCLE_SIZE);
  });

  it('is the same every time it is made', () => {
    expect(boucleBumps()).toEqual(boucleBumps());
  });

  it('is bumpy: low hollows and high bobbles', () => {
    const bumps = Array.from(boucleBumps());
    expect(Math.min(...bumps)).toBeLessThan(64);
    expect(Math.max(...bumps)).toBeGreaterThan(192);
  });

  it('wraps without a seam: the step across the edge is like any other step', () => {
    const bumps = boucleBumps();
    const inner = Array.from({ length: BOUCLE_SIZE - 1 }, (_, x) => stepAfter(bumps, x));
    const typical = inner.reduce((a, b) => a + b, 0) / inner.length;
    expect(stepAfter(bumps, BOUCLE_SIZE - 1)).toBeLessThan(typical * 1.5);
  });
});
