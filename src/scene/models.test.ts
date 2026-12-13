import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CATALOG } from '../editor';
import { facingYaw, FEET_PER_METRE, parseModels } from './models';

const file = readFileSync('public/models/sofa.glb');
const buffer = file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength);

describe('the sofa model (public/models/sofa.glb, built by scripts/blender/sofa.py)', () => {
  it('is one mesh with fabric coordinates', async () => {
    const { sofa } = await parseModels(buffer);
    expect(sofa.getAttribute('position').count).toBeGreaterThan(100);
    expect(sofa.getAttribute('uv')).toBeDefined();
  });

  it('is the Catalog sofa size, to within an inch (a rounded edge is a hair inside its box)', async () => {
    const { sofa } = await parseModels(buffer);
    sofa.computeBoundingBox();
    const box = sofa.boundingBox;
    if (!box) throw new Error('expected bounds');
    const size = [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z].map(
      (m) => m * FEET_PER_METRE,
    );
    CATALOG.sofa.size.forEach((feet, i) => expect(size[i]).toBeCloseTo(feet, 1));
  });

  it('stands on the floor in the middle of its footprint, so the Item position places it', async () => {
    const { sofa } = await parseModels(buffer);
    sofa.computeBoundingBox();
    const box = sofa.boundingBox;
    if (!box) throw new Error('expected bounds');
    expect(box.min.y).toBeCloseTo(0, 2);
    expect((box.min.x + box.max.x) / 2).toBeCloseTo(0, 2);
    expect((box.min.z + box.max.z) / 2).toBeCloseTo(0, 2);
  });

  it('has its tall back at +z (south) and its seat at -z (north), so it faces north as modelled', async () => {
    const { sofa } = await parseModels(buffer);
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

describe('facingYaw', () => {
  it('turns a north-facing model to face each way: positive turns north towards west', () => {
    expect(facingYaw('north')).toBe(0);
    expect(facingYaw('west')).toBeCloseTo(Math.PI / 2);
    expect(facingYaw('east')).toBeCloseTo(-Math.PI / 2);
    expect(Math.abs(facingYaw('south'))).toBeCloseTo(Math.PI);
  });
});
