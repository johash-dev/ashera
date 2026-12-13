import { statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { starterArrangement } from '../editor';
import { ASHERS_ROOM as room } from '../room';
import { BAKE_RECORD, bakedLightWeights, bakeInputs, type BakeRecord } from './bakedLight';
import { defaultLightRig, dimTo, updateLight } from './lightRig';

const items = starterArrangement(room);
const rig = defaultLightRig(room, items);

const record: BakeRecord = {
  inputs: bakeInputs(room, items, rig, ['ceiling-light']),
  atlas: { size: 16, padding: 1, chartCount: 1, texelFeet: 1, fingerprint: '0' },
  images: ['a.png'],
  lights: [{ id: 'ceiling-light', image: 0, channel: 0, scale: 2 }],
};

describe('bakedLightWeights', () => {
  it('weighs a baked light by its dimmer while it is on', () => {
    const ceiling = rig.find((light) => light.id === 'ceiling-light');
    if (!ceiling) throw new Error('no ceiling light');
    const dimmed = updateLight(rig, 'ceiling-light', dimTo(ceiling, 0.2));
    expect(bakedLightWeights(record, rig)).toEqual([1]);
    expect(bakedLightWeights(record, dimmed)).toEqual([expect.closeTo(0.2, 6)]);
  });

  it('weighs a light that is off, or no longer in the rig, as nothing', () => {
    expect(bakedLightWeights(record, updateLight(rig, 'ceiling-light', { on: false }))).toEqual([0]);
    expect(
      bakedLightWeights(
        record,
        rig.filter((light) => light.id !== 'ceiling-light'),
      ),
    ).toEqual([0]);
  });
});

describe('bakeInputs', () => {
  it('ignores what a light can be told live: switching or dimming needs no new bake', () => {
    const off = updateLight(rig, 'ceiling-light', { on: false, intensity: 1, colour: '#ff0000' });
    expect(bakeInputs(room, items, off, ['ceiling-light'])).toEqual(record.inputs);
  });

  it('changes when a baked light, an Item or the Room moves', () => {
    const [first, ...rest] = items;
    if (!first) throw new Error('no Items');
    const moved = [
      { ...first, position: [first.position[0] + 1, first.position[1], first.position[2]] as const },
      ...rest,
    ];
    expect(bakeInputs(room, moved, rig, ['ceiling-light'])).not.toEqual(record.inputs);
    expect(
      bakeInputs({ ...room, ceilingHeight: room.ceilingHeight + 1 }, items, rig, ['ceiling-light']),
    ).not.toEqual(record.inputs);
    const lowered = rig.map((light) =>
      light.id === 'ceiling-light' ? { ...light, position: [0, 1, 0] as const } : light,
    );
    expect(bakeInputs(room, items, lowered, ['ceiling-light'])).not.toEqual(record.inputs);
  });
});

describe('the baked light in the app', () => {
  it('was baked from the Room, Items and lights as they are now (bake again with `npm run bake-light`)', () => {
    const baked = BAKE_RECORD.lights.map((light) => light.id);
    expect(bakeInputs(room, items, rig, baked)).toEqual(BAKE_RECORD.inputs);
  });

  it('has a light map channel for the ceiling light', () => {
    expect(BAKE_RECORD.lights.map((light) => light.id)).toContain('ceiling-light');
  });
});

describe('the light-map images', () => {
  it('are all there and together at most 4 MB, a modest first download on a phone', () => {
    const bytes = BAKE_RECORD.images.map((file) => statSync(`public/light/${file}`).size);
    expect(bytes.length).toBeGreaterThan(0);
    expect(bytes.reduce((sum, size) => sum + size, 0)).toBeLessThanOrEqual(4 * 1024 * 1024);
  });
});
