import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping } from 'three';

/** Side of the bouclé bump pattern in texels: small, power-of-two (docs/r3f.md). */
export const BOUCLE_SIZE = 128;
/** Bobbles scattered over the pattern, and their radius range in texels. */
const BOBBLES = 1400;
const BOBBLE_MIN = 2;
const BOBBLE_MAX = 3.5;

/** A small seeded random source, so the pattern is the same on every load. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The bouclé fabric's bump heights (0–255), row by row: many small round bobbles packed tight, each a
 * dome, the highest one winning where they overlap (docs/specs/boucle-sofa.md). Distances wrap round the
 * edges, so the pattern tiles without a seam.
 */
export function boucleBumps(): Uint8Array {
  const heights = new Float32Array(BOUCLE_SIZE * BOUCLE_SIZE);
  const random = seeded(7);
  for (let n = 0; n < BOBBLES; n++) {
    const cx = random() * BOUCLE_SIZE;
    const cy = random() * BOUCLE_SIZE;
    const radius = BOBBLE_MIN + random() * (BOBBLE_MAX - BOBBLE_MIN);
    const peak = 0.6 + 0.4 * random();
    const reach = Math.ceil(radius);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const x = Math.floor(cx) + dx;
        const y = Math.floor(cy) + dy;
        const distance = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) / radius;
        if (distance >= 1) continue;
        const index = ((y + BOUCLE_SIZE) % BOUCLE_SIZE) * BOUCLE_SIZE + ((x + BOUCLE_SIZE) % BOUCLE_SIZE);
        heights[index] = Math.max(heights[index] ?? 0, peak * Math.sqrt(1 - distance * distance));
      }
    }
  }
  return Uint8Array.from(heights, (h) => Math.round(h * 255));
}

/** Feet of fabric one copy of the pattern covers; bobbles come out a little larger than real ones so they show at room scale. */
export const BOUCLE_TILE = 0.75;

/**
 * The bouclé pattern as a tiling bump texture, for fabric coordinates in feet (`cushionGeometry`). The
 * caller owns it and disposes it.
 */
export function boucleTexture(): DataTexture {
  const texture = new DataTexture(boucleBumps(), BOUCLE_SIZE, BOUCLE_SIZE, RedFormat);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / BOUCLE_TILE, 1 / BOUCLE_TILE);
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}
