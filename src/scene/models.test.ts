import { readFileSync } from 'node:fs';
import { type BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../editor';
import { facingYaw, FEET_PER_METRE, parseModels } from './models';

function bytes(path: string): ArrayBuffer {
  const file = readFileSync(path);
  return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);
}

const files = {
  sofa: bytes('public/models/sofa.glb'),
  tv: bytes('public/models/tv.glb'),
  ps5: bytes('public/models/ps5.glb'),
  gamingChair: bytes('public/models/gaming-chair.glb'),
};

function bounds(geometry: BufferGeometry) {
  geometry.computeBoundingBox();
  const box = geometry.boundingBox;
  if (!box) throw new Error('expected bounds');
  return box;
}

describe('the sofa model (public/models/sofa.glb, built by scripts/blender/sofa.py)', () => {
  it('is one mesh with fabric coordinates', async () => {
    const { sofa } = await parseModels(files);
    expect(sofa.getAttribute('position').count).toBeGreaterThan(100);
    expect(sofa.getAttribute('uv')).toBeDefined();
  });

  it('is the Catalog sofa size, to within an inch (a rounded edge is a hair inside its box)', async () => {
    const { sofa } = await parseModels(files);
    const box = bounds(sofa);
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(
      (m) => m * FEET_PER_METRE,
    );
    CATALOG.sofa.size.forEach((feet, i) => expect(size[i]).toBeCloseTo(feet, 1));
  });

  it('stands on the floor in the middle of its footprint, so the Item position places it', async () => {
    const { sofa } = await parseModels(files);
    const box = bounds(sofa);
    expect(box.min.y).toBeCloseTo(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 2);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 2);
  });

  it('has its tall back at +z (south) and its seat at -z (north), so it faces north as modelled', async () => {
    const { sofa } = await parseModels(files);
    const position = sofa.getAttribute('position');
    let backTop = -Infinity;
    let frontTop = -Infinity;
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) > 0.2) backTop = Math.max(backTop, position.getY(i));
      if (position.getZ(i) < -0.2) frontTop = Math.max(frontTop, position.getY(i));
    }
    expect(backTop).toBeGreaterThan(frontTop + 0.2);
  });
});

describe('the TV model (public/models/tv.glb, built by scripts/blender/tv.py)', () => {
  it('is one mesh', async () => {
    const { tv } = await parseModels(files);
    expect(tv.getAttribute('position').count).toBeGreaterThan(50);
  });

  it('is the Catalog TV size, to within an inch', async () => {
    const { tv } = await parseModels(files);
    const box = bounds(tv);
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(
      (m) => m * FEET_PER_METRE,
    );
    CATALOG['tv-55'].size.forEach((feet, i) => expect(size[i]).toBeCloseTo(feet, 1));
  });

  it('stands on the floor in the middle of its footprint, so the Item position places it', async () => {
    const { tv } = await parseModels(files);
    const box = bounds(tv);
    expect(box.min.y).toBeCloseTo(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 2);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 2);
  });

  it('has its screen at -z and the housing behind it, so it faces north as modelled', async () => {
    const { tv } = await parseModels(files);
    const position = tv.getAttribute('position');
    const feetTop = 2.7 * 0.0254; // the feet slot 0.1 in up into the panel
    let front = Infinity;
    let back = -Infinity;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < feetTop) continue; // the panel and housing, not the feet
      front = Math.min(front, position.getZ(i));
      back = Math.max(back, position.getZ(i));
    }
    // The thin panel is the front; the housing on its back is narrower, so the widest face is at the front.
    expect(front).toBeCloseTo(-0.225 * 0.0254, 3);
    expect(back).toBeCloseTo(2.625 * 0.0254, 3);
    let widthAtFront = 0;
    let widthAtBack = 0;
    for (let i = 0; i < position.count; i++) {
      if (position.getY(i) < feetTop) continue;
      if (Math.abs(position.getZ(i) - front) < 1e-4)
        widthAtFront = Math.max(widthAtFront, Math.abs(position.getX(i)));
      if (Math.abs(position.getZ(i) - back) < 1e-4)
        widthAtBack = Math.max(widthAtBack, Math.abs(position.getX(i)));
    }
    expect(widthAtFront).toBeGreaterThan(widthAtBack * 1.1);
  });
});

describe('the PS5 model (public/models/ps5.glb, built by scripts/blender/ps5.py)', () => {
  it('is one mesh with vertex colours, because its one material takes its colours from the model', async () => {
    const { ps5 } = await parseModels(files);
    expect(ps5.getAttribute('position').count).toBeGreaterThan(100);
    expect(ps5.getAttribute('color')).toBeDefined();
  });

  it('is the Catalog PS5 size, to within an inch', async () => {
    const { ps5 } = await parseModels(files);
    const box = bounds(ps5);
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(
      (m) => m * FEET_PER_METRE,
    );
    CATALOG.ps5.size.forEach((feet, i) => expect(size[i]).toBeCloseTo(feet, 1));
  });

  it('stands on the floor in the middle of its footprint, so the Item position places it', async () => {
    const { ps5 } = await parseModels(files);
    const box = bounds(ps5);
    expect(box.min.y).toBeCloseTo(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 2);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 2);
  });
});

describe('the gaming chair model (public/models/gaming-chair.glb, built by scripts/blender/gaming_chair.py)', () => {
  // Without them CI's software renderer (SwiftShader on Linux) stalls for seconds per frame on this mesh.
  it('has texture coordinates', async () => {
    const { gamingChair } = await parseModels(files);
    expect(gamingChair.getAttribute('uv')).toBeDefined();
  });

  it('is the Catalog gaming chair size, to within an inch', async () => {
    const { gamingChair } = await parseModels(files);
    const box = bounds(gamingChair);
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(
      (m) => m * FEET_PER_METRE,
    );
    CATALOG['gaming-chair'].size.forEach((feet, i) => expect(size[i]).toBeCloseTo(feet, 1));
  });

  it('stands on the floor in the middle of its footprint', async () => {
    const { gamingChair } = await parseModels(files);
    const box = bounds(gamingChair);
    expect(box.min.y).toBeCloseTo(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 2);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 2);
  });

  it('has its tall backrest at +z (south) and its seat at -z (north), so it faces north as modelled', async () => {
    const { gamingChair } = await parseModels(files);
    const position = gamingChair.getAttribute('position');
    let backTop = -Infinity;
    let frontTop = -Infinity;
    for (let i = 0; i < position.count; i++) {
      if (position.getZ(i) > 0.15) backTop = Math.max(backTop, position.getY(i));
      if (position.getZ(i) < -0.15) frontTop = Math.max(frontTop, position.getY(i));
    }
    expect(backTop).toBeGreaterThan(frontTop + 0.4);
  });
});

describe('facingYaw', () => {
  it('turns a north-facing model to face each way: positive turns north towards west', () => {
    expect(facingYaw('north')).toBe(0);
    expect(facingYaw('west')).toBeCloseTo(Math.PI / 2);
    expect(facingYaw('east')).toBeCloseTo(-Math.PI / 2);
    expect(Math.abs(facingYaw('south'))).toBeCloseTo(Math.PI);
  });
});
