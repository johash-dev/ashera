import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM as room } from '../room';
import { defaultLightRig, lightIntensity, updateLight } from './lightRig';

describe('defaultLightRig', () => {
  const rig = defaultLightRig(room);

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

  it('starts with every light on and visible', () => {
    for (const light of rig) {
      expect(light.on).toBe(true);
      expect(lightIntensity(light)).toBeGreaterThan(0);
    }
  });
});

describe('updateLight', () => {
  const rig = defaultLightRig(room);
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
