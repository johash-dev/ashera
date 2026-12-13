import { describe, expect, it } from 'vitest';
import { CATALOG, SLAT_PANEL, type Facing, type Item, starterArrangement } from '../editor';
import { ASHERS_ROOM as room, floorBounds, wallFrame, wallLength, type WallId } from '../room';
import { LOOK } from './look';
import {
  defaultLightRig,
  dimLevel,
  dimTo,
  itemFrame,
  lightIntensity,
  lightRowChange,
  lightRows,
  monitorGlow,
  pegboardHalo,
  sofaGlow,
  windowLamp,
  type StripLight,
  tvBacklight,
  beamUplight,
  slatWash,
  stripLines,
  type StripLine,
  type GlowCard,
  tvStandGlow,
  updateLight,
} from './lightRig';

const items = starterArrangement(room);
const sofa = items.find((item) => item.type === 'sofa');
const lamp = items.find((item) => item.type === 'floor-lamp');
if (!sofa || !lamp) throw new Error('the starter arrangement has no sofa or floor lamp');
const stand = items.find((item) => item.type === 'tv-stand');
if (!stand) throw new Error('the starter arrangement has no TV stand');
const tv = items.find((item) => item.type === 'tv-55');
if (!tv) throw new Error('the starter arrangement has no TV');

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

  it('has the neutral white TV backlight and a named, full-brightness ceiling light', () => {
    expect(rig.find((light) => light.id === 'tv-backlight')).toMatchObject({
      kind: 'strip',
      label: 'TV backlight',
      colour: LOOK.neutralWhite,
      on: true,
    });
    expect(LOOK.neutralWhite).toBe('#f2f4ff');
    const ceiling = rig.find((light) => light.id === 'ceiling-light');
    expect(ceiling).toMatchObject({ label: 'Ceiling light', intensity: 30, on: true });
    expect(ceiling && dimLevel(ceiling)).toBe(1);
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

describe('tvBacklight', () => {
  const glow = tvBacklight(tv, room);

  it('hides behind the panel, facing the Slat panel, inside the Room', () => {
    const [x, y, z] = glow.position;
    const [tx, ty, tz] = tv.position;
    const [width, height, depth] = tv.size;
    expect(glow.facing).toEqual([0, 0, -1]); // the TV faces south, so its back is to the north Wall
    expect(z).toBeLessThan(tz);
    expect(z).toBeGreaterThan(tz - depth / 2);
    expect(glow.length).toBeLessThan(width);
    expect(glow.length).toBeGreaterThan(width * 0.8);
    expect(Math.abs(x - tx)).toBeLessThan(0.01);
    expect(y).toBeGreaterThan(ty - height / 2);
    expect(y).toBeLessThan(ty + height / 2);
    const { minX, maxX, minZ, maxZ } = floorBounds(room);
    expect(x - glow.length / 2).toBeGreaterThan(minX);
    expect(x + glow.length / 2).toBeLessThan(maxX);
    expect(z).toBeGreaterThan(minZ);
    expect(z).toBeLessThan(maxZ);
  });

  it('follows the TV: its position, its size and its facing', () => {
    const [x, y, z] = tv.position;
    const moved = tvBacklight({ ...tv, position: [x + 1, y + 0.5, z] }, room);
    expect(moved.position[0]).toBeCloseTo(glow.position[0] + 1);
    expect(moved.position[1]).toBeCloseTo(glow.position[1] + 0.5);
    const wider = tvBacklight({ ...tv, size: [tv.size[0] + 1, tv.size[1], tv.size[2]] }, room);
    expect(wider.length).toBeCloseTo(glow.length + 1);
    const west = tvBacklight({ ...tv, facing: 'west' }, room);
    expect(west.facing).toEqual([1, 0, 0]);
    expect(west.position[0]).toBeGreaterThan(x);
  });
});

const monitor = items.find((item) => item.type === 'monitor');
const pegboard = items.find((item) => item.type === 'pegboard');
if (!monitor || !pegboard) throw new Error('the starter arrangement has no monitor or pegboard');

describe.each([
  { name: 'monitorGlow', holder: monitor, glowFor: monitorGlow, id: 'monitor-glow' },
  { name: 'pegboardHalo', holder: pegboard, glowFor: pegboardHalo, id: 'pegboard-halo' },
])('$name', ({ holder, glowFor, id }) => {
  const glow: StripLight = glowFor(holder);

  it('is an amber strip with its own name, inside the Room', () => {
    expect(glow).toMatchObject({ id, kind: 'strip', colour: LOOK.accentAmber, on: true });
    expect(glow.label).toBeTruthy();
    const { minX, maxX, minZ, maxZ } = floorBounds(room);
    const [x, y, z] = glow.position;
    expect(x).toBeGreaterThan(minX);
    expect(x).toBeLessThan(maxX);
    expect(z).toBeGreaterThan(minZ);
    expect(z).toBeLessThan(maxZ);
    expect(y).toBeGreaterThan(0);
    expect(y).toBeLessThan(room.ceilingHeight);
  });

  it('is hidden inside its holder, towards its back, and glows backwards onto the Wall', () => {
    const [x, y, z] = glow.position;
    const [hx, hy, hz] = holder.position;
    const [width, height, depth] = holder.size;
    expect(glow.facing).toEqual([1, 0, 0]); // the holder faces west, so its back is the east Wall
    expect(x).toBeGreaterThan(hx); // behind the middle...
    expect(x).toBeLessThan(hx + depth / 2); // ...but still inside it
    expect(y).toBeCloseTo(hy);
    expect(z).toBeCloseTo(hz);
    expect(glow.length).toBeLessThanOrEqual(width);
    const [card] = glow.glow ?? [];
    expect(glow.glow).toHaveLength(1);
    expect(card?.width).toBeGreaterThan(width); // the glow reaches past the edges, as a halo...
    expect(card?.height).toBeGreaterThan(height);
    expect(card?.fade).toBeGreaterThan(0);
    expect(card?.centre[1]).toBeCloseTo(hy); // ...round the holder's middle
  });

  it('follows the holder', () => {
    const [x, y, z] = holder.position;
    const moved = glowFor({ ...holder, position: [x, y + 0.5, z + 1] });
    expect(moved.position[1]).toBeCloseTo(glow.position[1] + 0.5);
    expect(moved.position[2]).toBeCloseTo(glow.position[2] + 1);
    const wider = glowFor({ ...holder, size: [holder.size[0] + 1, holder.size[1], holder.size[2]] });
    expect(wider.length).toBeCloseTo(glow.length + 1);
  });
});

describe('beamUplight', () => {
  const light = beamUplight(room);
  if (!light) throw new Error('the Room has Beams but no Beam uplight');
  const lines = stripLines(light);
  const { minX, maxX, minZ, maxZ } = floorBounds(room);

  it('is one light with one line per Beam, warm white, facing up', () => {
    expect(light).toMatchObject({ id: 'beam-uplight', kind: 'strip', colour: LOOK.warmWhite, on: true });
    expect(lines).toHaveLength(room.beams.walls.length);
    for (const line of lines) expect(line.facing).toEqual([0, 1, 0]);
  });

  it('hides each line inside its Beam, just under the ceiling, within the Room', () => {
    for (const line of lines) {
      const [x, y, z] = line.position;
      expect(y).toBeLessThan(room.ceilingHeight);
      expect(y).toBeGreaterThan(room.ceilingHeight - room.beams.drop);
      expect(x).toBeGreaterThan(minX);
      expect(x).toBeLessThan(maxX);
      expect(z).toBeGreaterThan(minZ);
      expect(z).toBeLessThan(maxZ);
    }
    const lineOn = (wall: WallId): StripLine => {
      const line = lines[room.beams.walls.indexOf(wall)];
      if (!line) throw new Error('no line for the ' + wall + ' Beam');
      return line;
    };
    const [west, east, south] = [lineOn('west'), lineOn('east'), lineOn('south')];
    expect(west.position[0] - minX).toBeLessThan(room.beams.depth);
    expect(maxX - east.position[0]).toBeLessThan(room.beams.depth);
    expect(maxZ - south.position[2]).toBeLessThan(room.beams.depth);
    expect(west.along[2]).not.toBe(0); // runs north–south along the west wall
    expect(south.along[0]).not.toBe(0); // runs west–east along the south wall
  });

  it('runs most of each Beam, following the Room', () => {
    for (const [i, wall] of room.beams.walls.entries()) {
      const length = lines[i]?.length ?? 0;
      expect(length).toBeLessThan(wallLength(room, wall));
      expect(length).toBeGreaterThan(wallLength(room, wall) * 0.7);
    }
    const southLength = (r: typeof room) => {
      const wide = beamUplight(r);
      return wide ? (stripLines(wide)[room.beams.walls.indexOf('south')]?.length ?? 0) : 0;
    };
    expect(southLength({ ...room, width: room.width + 4 })).toBeGreaterThan(southLength(room));
  });

  it('is no light at all in a Room without Beams', () => {
    expect(beamUplight({ ...room, beams: { ...room.beams, walls: [] } })).toBeUndefined();
  });
});

describe('slatWash', () => {
  const light = slatWash(room);
  const { minX, maxX, minZ } = floorBounds(room);

  it('is warm white, at the ceiling line of the north wall, facing down, hidden in the panel depth', () => {
    expect(light).toMatchObject({ id: 'slat-wash', kind: 'strip', colour: LOOK.warmWhite, on: true });
    expect(light.facing).toEqual([0, -1, 0]);
    expect(light.along).toEqual([1, 0, 0]);
    expect(light.position[1]).toBeLessThan(room.ceilingHeight);
    expect(light.position[1]).toBeGreaterThan(room.ceilingHeight - 0.25);
    expect(light.position[2]).toBeGreaterThan(minZ);
    expect(light.position[2]).toBeLessThan(minZ + SLAT_PANEL.depth);
  });

  it('runs the panel between the Beams, and follows the Room width', () => {
    expect(light.length).toBeLessThan(room.width);
    expect(light.position[0] - light.length / 2).toBeGreaterThan(minX);
    expect(light.position[0] + light.length / 2).toBeLessThan(maxX);
    expect(slatWash({ ...room, width: room.width + 4 }).length).toBeGreaterThan(light.length);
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

describe('itemFrame', () => {
  const box = (facing: Facing): Item => ({
    id: 'box',
    type: 'tv-stand',
    position: [10, 1, 20],
    size: [4, 1, 2],
    facing,
  });

  it('runs along the front and has the back behind it, for each facing', () => {
    const expected = {
      south: { along: [1, 0, 0], toBack: [0, 0, -1] },
      north: { along: [-1, 0, 0], toBack: [0, 0, 1] },
      west: { along: [0, 0, 1], toBack: [1, 0, 0] },
      east: { along: [0, 0, -1], toBack: [-1, 0, 0] },
    } as const;
    for (const facing of ['south', 'north', 'west', 'east'] as const) {
      const frame = itemFrame(box(facing));
      expect(frame.along).toEqual(expected[facing].along);
      expect(frame.toBack).toEqual(expected[facing].toBack);
    }
  });

  it('keeps width, height and depth in the Item own frame, and its centre', () => {
    expect(itemFrame(box('west'))).toMatchObject({ width: 4, height: 1, depth: 2, centre: [10, 1, 20] });
  });
});

describe('tvStandGlow facing', () => {
  it('runs north-south and sits on the east side of a west-facing stand', () => {
    const west: Item = { ...stand, facing: 'west' };
    const glow = tvStandGlow(west);
    const [sx, , sz] = west.position;
    expect(glow.along.map(Math.abs)).toEqual([0, 0, 1]);
    expect(glow.position[0]).toBeGreaterThan(sx);
    expect(glow.position[0]).toBeLessThan(sx + west.size[2] / 2);
    expect(glow.position[2]).toBeCloseTo(sz);
    expect(glow.length).toBeCloseTo(tvStandGlow(stand).length);
  });
});

describe('lightRows and lightRowChange', () => {
  const rig = defaultLightRig(room, items);

  it('lists only the lights that have a name, with their level', () => {
    const rows = lightRows(rig);
    expect(rows).toEqual([
      { id: 'ceiling-light', label: 'Ceiling light', on: true, level: 1 },
      { id: 'tv-stand-glow', label: 'TV stand glow', on: true, level: 1 },
      { id: 'tv-backlight', label: 'TV backlight', on: true, level: 1 },
      { id: 'monitor-glow', label: 'Monitor glow', on: true, level: 1 },
      { id: 'pegboard-halo', label: 'Pegboard halo', on: true, level: 1 },
      { id: 'sofa-glow', label: 'Sofa glow', on: true, level: 1 },
      { id: 'window-lamp', label: 'Window lamp', on: true, level: 1 },
      { id: 'beam-uplight', label: 'Beam uplight', on: true, level: 1 },
      { id: 'slat-wash', label: 'Slat wash', on: true, level: 1 },
    ]);
    expect(rows.map((row) => row.id)).not.toContain('rim');
    const dimmed = lightRows(
      rig.map((l) => (l.id === 'tv-stand-glow' ? { ...l, intensity: l.maxIntensity / 2 } : l)),
    );
    expect(dimmed[1]?.level).toBeCloseTo(0.5);
  });

  it('turns a switch into on/off and a dimmer into an intensity, or both together', () => {
    const glow = tvStandGlow(stand);
    expect(lightRowChange(glow, { on: false })).toEqual({ on: false });
    expect(lightRowChange(glow, { level: 0.5 })).toEqual({ intensity: glow.maxIntensity / 2 });
    expect(lightRowChange(glow, { on: true, level: 2 })).toEqual({ on: true, intensity: glow.maxIntensity });
    expect(lightRowChange(glow, {})).toEqual({});
  });
});

describe('sofaGlow', () => {
  const glow = sofaGlow(sofa);

  it('is an amber strip hidden at the top of the sofa back, facing the south wall and up', () => {
    expect(glow).toMatchObject({
      id: 'sofa-glow',
      label: 'Sofa glow',
      kind: 'strip',
      colour: LOOK.accentAmber,
    });
    const frame = itemFrame(sofa);
    const [x, y, z] = glow.position;
    expect(y).toBeLessThan(sofa.position[1] + sofa.size[1] / 2);
    expect(y).toBeGreaterThan(sofa.position[1]);
    expect(z).toBeGreaterThan(sofa.position[2]);
    expect(z).toBeLessThan(sofa.position[2] + sofa.size[2] / 2);
    expect(Math.abs(x - sofa.position[0])).toBeLessThan(sofa.size[0] / 2);
    expect(glow.facing[2]).toBeGreaterThan(0.3); // towards the south wall, which the sofa backs onto
    expect(glow.facing[1]).toBeGreaterThan(0);
    expect(glow.along).toEqual(frame.along);
  });

  it('runs along the whole sofa, following its Catalog length, and stays inside the Room', () => {
    expect(glow.length).toBeLessThan(sofa.size[0]);
    expect(glow.length).toBeGreaterThan(sofa.size[0] * 0.8);
    const { minX, maxX } = floorBounds(room);
    expect(glow.position[0] - glow.length / 2).toBeGreaterThan(minX);
    expect(glow.position[0] + glow.length / 2).toBeLessThan(maxX);
    expect(sofaGlow({ ...sofa, size: [9, sofa.size[1], sofa.size[2]] }).length).toBeGreaterThan(glow.length);
  });

  it('moves with the sofa', () => {
    const moved = sofaGlow({ ...sofa, position: [sofa.position[0] + 1, sofa.position[1], sofa.position[2]] });
    expect(moved.position[0]).toBeCloseTo(glow.position[0] + 1);
  });
});

describe('windowLamp', () => {
  const light = windowLamp(lamp);

  it('is a warm white lamp inside the shade at the top of the floor lamp', () => {
    expect(light).toMatchObject({
      id: 'window-lamp',
      label: 'Window lamp',
      kind: 'lamp',
      colour: LOOK.warmWhite,
    });
    expect(LOOK.warmWhite).toBe('#ffb46b');
    const top = lamp.position[1] + lamp.size[1] / 2;
    expect(light.position[1]).toBeLessThan(top);
    expect(light.position[1] - light.height / 2).toBeGreaterThan(top - 2 * light.height);
    expect(light.position[0]).toBeCloseTo(lamp.position[0]);
    expect(light.position[2]).toBeCloseTo(lamp.position[2]);
    expect(light.radius).toBeLessThanOrEqual(lamp.size[0] / 2);
  });

  it('moves with the lamp', () => {
    const [x, y, z] = lamp.position;
    expect(windowLamp({ ...lamp, position: [x + 1, y, z] }).position[0]).toBeCloseTo(light.position[0] + 1);
  });
});

/** The four corners of a glow card, in the Room's axes. */
function corners(card: GlowCard): [number, number, number][] {
  const [ux, uy, uz] = card.up;
  const [nx, ny, nz] = card.normal;
  const x = [uy * nz - uz * ny, uz * nx - ux * nz, ux * ny - uy * nx]; // up × normal
  return [-1, 1].flatMap((sx) =>
    [-1, 1].map((sy): [number, number, number] => [
      card.centre[0] + ((sx * card.width) / 2) * (x[0] ?? 0) + ((sy * card.height) / 2) * ux,
      card.centre[1] + ((sx * card.width) / 2) * (x[1] ?? 0) + ((sy * card.height) / 2) * uy,
      card.centre[2] + ((sx * card.width) / 2) * (x[2] ?? 0) + ((sy * card.height) / 2) * uz,
    ]),
  );
}

describe('glow cards of the default rig', () => {
  const rig = defaultLightRig(room, items);
  const strips = rig.flatMap((light) => (light.kind === 'strip' ? [light] : []));
  const cards = strips.flatMap((light) => stripLines(light).flatMap((line) => line.glow ?? []));
  const { minX, maxX, minZ, maxZ } = floorBounds(room);
  const EPS = 1e-6;
  const lift = 0.05; // "a hair" off the surface

  it('gives every strip at least one card, and the cards of a strip it lights', () => {
    for (const light of strips) {
      expect(
        stripLines(light).every((line) => (line.glow ?? []).length > 0),
        light.id,
      ).toBe(true);
    }
    expect(cards.length).toBeGreaterThan(strips.length);
  });

  it('lies each card on its surface, facing into the Room, a hair off it', () => {
    for (const card of cards) {
      const [x, y, z] = card.centre;
      expect(Math.hypot(...card.normal)).toBeCloseTo(1);
      expect(Math.hypot(...card.up)).toBeCloseTo(1);
      expect(
        card.normal[0] * card.up[0] + card.normal[1] * card.up[1] + card.normal[2] * card.up[2],
      ).toBeCloseTo(0);
      if (card.surface === 'floor') {
        expect(card.normal).toEqual([0, 1, 0]);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(lift);
      } else if (card.surface === 'ceiling') {
        expect(card.normal).toEqual([0, -1, 0]);
        expect(y).toBeLessThan(room.ceilingHeight);
        expect(y).toBeGreaterThan(room.ceilingHeight - lift);
      } else {
        const { start, outward } = wallFrame(room, card.surface);
        expect([card.normal[0], card.normal[2]]).toEqual([0 - outward[0], 0 - outward[1]]);
        const face =
          start[0] * outward[0] + start[1] * outward[1] - (card.surface === 'north' ? SLAT_PANEL.depth : 0);
        const depthIn = face - (x * outward[0] + z * outward[1]); // in front of the Wall's face (the Slat panel's, on the north)
        expect(depthIn).toBeGreaterThan(0);
        expect(depthIn).toBeLessThan(lift);
      }
    }
  });

  it('keeps every card inside the Room, so none pokes through a Wall, the floor or the ceiling', () => {
    for (const card of cards) {
      for (const [x, y, z] of corners(card)) {
        expect(x).toBeGreaterThanOrEqual(minX - EPS);
        expect(x).toBeLessThanOrEqual(maxX + EPS);
        expect(z).toBeGreaterThanOrEqual(minZ - EPS);
        expect(z).toBeLessThanOrEqual(maxZ + EPS);
        expect(y).toBeGreaterThanOrEqual(-EPS);
        expect(y).toBeLessThanOrEqual(room.ceilingHeight + EPS);
      }
    }
  });

  it('has a strength between 0 and 1 for every strip, and a weight when it has one', () => {
    for (const light of strips) {
      expect(light.maxIntensity, light.id).toBeGreaterThan(0);
      expect(light.maxIntensity, light.id).toBeLessThanOrEqual(1);
    }
    for (const card of cards) expect(card.weight ?? 1).toBeGreaterThan(0);
  });

  it('puts each light where it belongs', () => {
    const surfaces = (id: string) => {
      const light = strips.find((l) => l.id === id);
      return light ? stripLines(light).flatMap((line) => (line.glow ?? []).map((card) => card.surface)) : [];
    };
    expect(surfaces('tv-stand-glow')).toEqual(['floor', 'north']);
    expect(surfaces('tv-backlight')).toEqual(['north']);
    expect(surfaces('monitor-glow')).toEqual(['east']);
    expect(surfaces('pegboard-halo')).toEqual(['east']);
    expect(surfaces('sofa-glow')).toEqual(['south']);
    expect(surfaces('beam-uplight')).toEqual(['ceiling', 'ceiling', 'ceiling']);
    expect(surfaces('slat-wash')).toEqual(['north']);
  });
});

describe('glow cards follow their holder', () => {
  it('moves and resizes the stand pool with the stand', () => {
    const base = tvStandGlow(stand).glow?.[0];
    const [x, y, z] = stand.position;
    const moved = tvStandGlow({ ...stand, position: [x + 1, y, z] }).glow?.[0];
    expect(moved?.centre[0]).toBeCloseTo((base?.centre[0] ?? 0) + 1);
    const wider = tvStandGlow({ ...stand, size: [12, stand.size[1], stand.size[2]] }).glow?.[0];
    expect(wider?.width).toBeGreaterThan(base?.width ?? 0);
  });

  it('puts the stand pool in front of a west-facing stand, on the floor', () => {
    const pool = tvStandGlow({ ...stand, facing: 'west' }).glow?.[0];
    expect(pool?.surface).toBe('floor');
    expect(pool?.centre[0]).toBeLessThan(stand.position[0]); // its front is the west side
    expect(pool?.up).toEqual([-1, 0, 0]); // out from the back, towards the front
  });

  it('sizes the TV halo from the TV and puts it on the Slat panel behind it', () => {
    const card = tvBacklight(tv, room).glow?.[0];
    const { minZ } = floorBounds(room);
    expect(card?.surface).toBe('north');
    expect(card?.centre[2]).toBeGreaterThan(minZ + SLAT_PANEL.depth);
    expect(card?.centre[2]).toBeLessThan(minZ + SLAT_PANEL.depth + 0.05);
    expect(card?.width).toBeGreaterThan(tv.size[0]);
    const wider = tvBacklight({ ...tv, size: [tv.size[0] + 1, tv.size[1], tv.size[2]] }, room).glow?.[0];
    expect(wider?.width).toBeCloseTo((card?.width ?? 0) + 1);
  });

  it('puts the sofa wash on the south wall above the sofa, rising to about the frames', () => {
    const card = sofaGlow(sofa).glow?.[0];
    const top = sofa.position[1] + sofa.size[1] / 2;
    expect(card?.surface).toBe('south');
    expect((card?.centre[1] ?? 0) + (card?.height ?? 0) / 2).toBeGreaterThan(top + 1);
    expect(card?.solid).toBe('down');
    const moved = sofaGlow({
      ...sofa,
      position: [sofa.position[0], sofa.position[1] + 0.5, sofa.position[2]],
    }).glow?.[0];
    expect(moved?.centre[1]).toBeCloseTo((card?.centre[1] ?? 0) + 0.5);
  });

  it('puts a ceiling band beside each Beam and a wash down the Slat panel from the ceiling line', () => {
    const uplight = beamUplight(room);
    const bands = uplight ? stripLines(uplight).flatMap((line) => line.glow ?? []) : [];
    expect(bands).toHaveLength(room.beams.walls.length);
    const wash = slatWash(room).glow?.[0];
    expect((wash?.centre[1] ?? 0) + (wash?.height ?? 0) / 2).toBeCloseTo(room.ceilingHeight);
    expect(wash?.solid).toBe('up');
    const taller = slatWash({ ...room, ceilingHeight: room.ceilingHeight + 1 }).glow?.[0];
    expect(taller?.centre[1]).toBeCloseTo((wash?.centre[1] ?? 0) + 1);
  });
});
