import { describe, expect, it } from 'vitest';
import { CATALOG, starterArrangement } from '../editor';
import { ASHERS_ROOM as room, floorBounds } from '../room';
import { LOOK } from './look';
import {
  defaultLightRig,
  dimLevel,
  dimTo,
  lightIntensity,
  type StripLight,
  tvStandGlow,
  updateLight,
} from './lightRig';

const items = starterArrangement(room);
const stand = items.find((item) => item.type === 'tv-stand');
if (!stand) throw new Error('the starter arrangement has no TV stand');

describe('defaultLightRig', () => {
  const rig = defaultLightRig(room, items);

  it('has a panel under the ceiling at each ceiling light Fitting, and a rim light', () => {
    const fittings = room.fittings.filter((fitting) => fitting.kind === 'ceiling-light');
    const panels = rig.filter((light) => light.kind === 'panel');
    expect(panels.map((light) => light.id)).toEqual(fittings.map((fitting) => fitting.id));
    for (const panel of panels) {
      expect(panel.position[1]).toBeLessThan(room.ceilingHeight);
      expect(panel.position[1]).toBeGreaterThan(room.ceilingHeight - 0.5);
    }
    expect(rig.filter((light) => light.kind === 'rim')).toHaveLength(1);
  });

  it('has the amber TV stand glow, on', () => {
    const glow = rig.find((light) => light.id === 'tv-stand-glow');
    expect(glow).toMatchObject({ kind: 'strip', colour: LOOK.accentAmber, on: true });
    expect(LOOK.accentAmber).toBe('#ffa040');
  });

  it('starts with every light on and visible', () => {
    for (const light of rig) {
      expect(light.on).toBe(true);
      expect(lightIntensity(light)).toBeGreaterThan(0);
    }
  });
});

describe('updateLight', () => {
  const rig = defaultLightRig(room, items);
  const id = 'ceiling-light';

  it('switches one light off without touching the others or the original rig', () => {
    const next = updateLight(rig, id, { on: false });
    expect(next.find((light) => light.id === id)?.on).toBe(false);
    expect(next.filter((light) => light.id !== id).every((light) => light.on)).toBe(true);
    expect(rig.find((light) => light.id === id)?.on).toBe(true);
  });

  it('draws an off light with no brightness, and keeps its brightness for when it comes back on', () => {
    const off = updateLight(rig, id, { on: false }).find((light) => light.id === id);
    expect(off && lightIntensity(off)).toBe(0);
    expect(off?.intensity).toBeGreaterThan(0);
  });

  it('changes colour and brightness, and ignores an unknown id', () => {
    const next = updateLight(rig, id, { colour: '#ff0000', intensity: 3 }).find((light) => light.id === id);
    expect(next).toMatchObject({ colour: '#ff0000', intensity: 3 });
    expect(updateLight(rig, 'nope', { on: false })).toEqual(rig);
  });
});

describe('tvStandGlow', () => {
  const glow: StripLight = tvStandGlow(stand);

  it('hangs under the stand, hidden by it, facing down, and inside the Room', () => {
    const [x, y, z] = glow.position;
    const [sx, sy, sz] = stand.position;
    const [width, height, depth] = stand.size;
    expect(y).toBeLessThan(sy - height / 2);
    expect(y).toBeGreaterThan(0);
    expect(Math.abs(x - sx)).toBeLessThan(width / 2);
    expect(Math.abs(z - sz)).toBeLessThan(depth / 2);
    expect(glow.facing).toEqual([0, -1, 0]);
    expect(glow.along).toEqual([1, 0, 0]); // along the stand, which faces south
    const { minX, maxX, minZ, maxZ } = floorBounds(room);
    expect(x - glow.length / 2).toBeGreaterThan(minX);
    expect(x + glow.length / 2).toBeLessThan(maxX);
    expect(z).toBeGreaterThan(minZ);
    expect(z).toBeLessThan(maxZ);
  });

  it('runs most of the stand, following its Catalog length', () => {
    expect(glow.length).toBeLessThan(CATALOG['tv-stand'].size[0]);
    expect(glow.length).toBeGreaterThan(CATALOG['tv-stand'].size[0] * 0.8);
    const longer = tvStandGlow({ ...stand, size: [12, stand.size[1], stand.size[2]] });
    expect(longer.length).toBeGreaterThan(glow.length);
  });

  it('moves with the stand', () => {
    const [x, y, z] = stand.position;
    const moved = tvStandGlow({ ...stand, position: [x + 1, y + 0.25, z] });
    expect(moved.position[0]).toBeCloseTo(glow.position[0] + 1);
    expect(moved.position[1]).toBeCloseTo(glow.position[1] + 0.25);
  });
});

describe('dimLevel', () => {
  const glow = tvStandGlow(stand);

  it('is 100 % at full brightness and follows the brightness down', () => {
    expect(dimLevel(glow)).toBe(1);
    expect(dimLevel({ ...glow, intensity: glow.maxIntensity / 4 })).toBeCloseTo(0.25);
  });

  it('turns a share of full brightness into an intensity, kept between 0 and 100 %', () => {
    expect(dimTo(glow, 0.5)).toEqual({ intensity: glow.maxIntensity / 2 });
    expect(dimTo(glow, 3)).toEqual({ intensity: glow.maxIntensity });
    expect(dimTo(glow, -1)).toEqual({ intensity: 0 });
  });
});
