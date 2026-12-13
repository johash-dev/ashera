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

const INCH = 0.0254; // metres

/** Every vertex as [x, y, z] in inches, plus its colour (0–1) when the model has vertex colours. */
function points(geometry: BufferGeometry): { x: number; y: number; z: number; rgb: number[] }[] {
  const position = geometry.getAttribute('position');
  const color = geometry.getAttribute('color');
  return Array.from({ length: position.count }, (_, i) => ({
    x: position.getX(i) / INCH,
    y: position.getY(i) / INCH,
    z: position.getZ(i) / INCH,
    rgb: color ? [color.getX(i), color.getY(i), color.getZ(i)] : [],
  }));
}

const min = (values: number[]) => Math.min(...values);
const max = (values: number[]) => Math.max(...values);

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

describe('the TV model: its signature traits (the Fuji 55″, docs/log.md)', () => {
  it('has a 48.4 in wide panel', async () => {
    const all = points((await parseModels(files)).tv).filter((p) => p.y > 3);
    expect(max(all.map((p) => Math.abs(p.x))) * 2).toBeCloseTo(48.4, 0);
  });

  it('stands on two feet near the ends of the screen, with nothing on the floor in between', async () => {
    const floor = points((await parseModels(files)).tv).filter((p) => p.y < 0.5);
    expect(floor.some((p) => p.x < 0)).toBe(true);
    expect(floor.some((p) => p.x > 0)).toBe(true);
    for (const p of floor) expect(Math.abs(p.x)).toBeGreaterThan(20);
    for (const p of floor) expect(Math.abs(p.x)).toBeLessThan(24.2);
  });

  it('has feet shaped as an upside-down V, reaching about 4.5 in in front of the screen and as far behind', async () => {
    const all = points((await parseModels(files)).tv);
    const screenFront = min(all.filter((p) => p.y > 3).map((p) => p.z));
    const floor = all.filter((p) => p.y < 0.5);
    expect(screenFront - min(floor.map((p) => p.z))).toBeCloseTo(4.5, 0);
    expect(max(floor.map((p) => p.z))).toBeCloseTo(-min(floor.map((p) => p.z)), 1);
  });

  it('holds the panel 2.5 in up on its feet; only the sensor bump hangs a little lower in the middle', async () => {
    const all = points((await parseModels(files)).tv);
    const middle = all.filter((p) => Math.abs(p.x) < 10);
    expect(min(middle.map((p) => p.y))).toBeGreaterThan(2);
  });
});

describe('the PS5 model: its signature traits (the original disc edition, docs/log.md)', () => {
  const light = (rgb: number[]) => rgb.every((c) => c > 0.5);
  const black = (rgb: number[]) => rgb.every((c) => c < 0.02);
  const glow = (rgb: number[]) => !light(rgb) && !black(rgb) && (rgb[2] ?? 0) > (rgb[0] ?? 0);

  it('has white covers on both sides, reaching its full width', async () => {
    const covers = points((await parseModels(files)).ps5).filter((p) => light(p.rgb));
    expect(min(covers.map((p) => p.x))).toBeCloseTo(-2.05, 1);
    expect(max(covers.map((p) => p.x))).toBeCloseTo(2.05, 1);
  });

  it('is pinched between the flared top and bottom: about 80 mm across just above the middle', async () => {
    const covers = points((await parseModels(files)).ps5).filter((p) => light(p.rgb));
    const widthAt = (y: number) =>
      2 * max(covers.filter((p) => Math.abs(p.y - y) < 0.3).map((p) => Math.abs(p.x)));
    expect(widthAt(8.9) * INCH).toBeCloseTo(0.081, 2); // 58 % of the covers' height up
    expect(widthAt(15.2)).toBeGreaterThan(widthAt(8.9) + 0.6); // the flared top
  });

  it('has a wide black body between the covers, its front showing between their white bands', async () => {
    const all = points((await parseModels(files)).ps5);
    const body = all.filter((p) => black(p.rgb) && p.y > 1);
    expect(body.length).toBeGreaterThan(200);
    expect(2 * max(body.map((p) => Math.abs(p.x))) * INCH).toBeCloseTo(0.068, 2);
    const frontBand = all.filter((p) => light(p.rgb) && p.z < -5 && Math.abs(p.y - 2) < 0.3);
    expect(min(frontBand.map((p) => Math.abs(p.x))) * INCH).toBeLessThan(0.034); // reaches across the body's edge low down
  });

  it('stands on a low black stand: only black touches the floor, the covers start on top of it', async () => {
    const all = points((await parseModels(files)).ps5);
    for (const p of all.filter((q) => q.y < 0.5)) expect(black(p.rgb)).toBe(true);
    expect(min(all.filter((p) => light(p.rgb)).map((p) => p.y))).toBeGreaterThan(0.6);
  });

  it('has its light lines and ports on its front (-z, north), so it faces north as modelled', async () => {
    const front = points((await parseModels(files)).ps5).filter(
      (p) => !light(p.rgb) && !black(p.rgb) && Math.abs(p.x) < 1.5,
    );
    expect(front.length).toBeGreaterThan(20);
    for (const p of front) expect(p.z).toBeLessThan(-4.8);
  });

  it('carries a PS mark near the top of one cover', async () => {
    const mark = points((await parseModels(files)).ps5).filter((p) => glow(p.rgb) && Math.abs(p.x) > 1.8);
    expect(mark.length).toBeGreaterThan(20);
    for (const p of mark) expect(p.y).toBeGreaterThan(11);
  });
});

describe('the gaming chair model: its signature traits (the Razer Iskur, docs/log.md)', () => {
  it('is one mesh', async () => {
    const { gamingChair } = await parseModels(files);
    expect(gamingChair.getAttribute('position').count).toBeGreaterThan(1000);
  });

  it('stands on a five-star base about 0.7 m across, casters included', async () => {
    const base = points((await parseModels(files)).gamingChair).filter((p) => p.y * INCH < 0.12);
    const across = max(base.map((p) => Math.hypot(p.x, p.z))) * 2 * INCH;
    expect(across).toBeGreaterThan(0.69);
    expect(across).toBeLessThan(0.85);
  });

  it('has armrests on both sides at about 0.7 m, wider than the column below the seat', async () => {
    const all = points((await parseModels(files)).gamingChair);
    const arms = all.filter((p) => Math.abs(p.y * INCH - 0.7) < 0.02);
    expect(min(arms.map((p) => p.x)) * INCH).toBeLessThan(-0.3);
    expect(max(arms.map((p) => p.x)) * INCH).toBeGreaterThan(0.3);
    const column = all.filter((p) => Math.abs(p.y * INCH - 0.3) < 0.02);
    expect(max(column.map((p) => Math.abs(p.x))) * INCH).toBeLessThan(0.1);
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
