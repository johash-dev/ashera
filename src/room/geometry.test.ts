import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM } from './room.config';
import { clearHeightAtWall, floorBounds, validateRoom, wallLength } from './geometry';
import type { AirConditioner, Fitting, Room } from './types';

describe("Asher's room config", () => {
  it('is physically consistent', () => {
    expect(validateRoom(ASHERS_ROOM)).toEqual([]);
  });

  it('matches the measured footprint (10 ft × 9 ft, 9.5 ft ceiling)', () => {
    expect(wallLength(ASHERS_ROOM, 'north')).toBe(10);
    expect(wallLength(ASHERS_ROOM, 'west')).toBe(9);
    expect(ASHERS_ROOM.ceilingHeight).toBe(9.5);
  });

  it('has the measured doorway (3′ 1″ × 7′ 2″) and window (5′ 9″ × 5′ 6″)', () => {
    const find = (id: string) => ASHERS_ROOM.openings.find((o) => o.id === id);
    expect(find('doorway')).toMatchObject({ width: 37 / 12, height: 86 / 12, placeholder: false });
    expect(find('window')).toMatchObject({ width: 5.75, height: 5.5, offset: 1.625, sill: 3.5 });
  });

  it('has no beam on the north (TV) wall', () => {
    expect(clearHeightAtWall(ASHERS_ROOM, 'north')).toBe(9.5);
    expect(clearHeightAtWall(ASHERS_ROOM, 'west')).toBe(9);
  });
});

describe('floorBounds', () => {
  it('centres the footprint on the origin', () => {
    expect(floorBounds(ASHERS_ROOM)).toEqual({ minX: -5, maxX: 5, minZ: -4.5, maxZ: 4.5 });
  });
});

describe('validateRoom', () => {
  const withOpenings = (openings: Room['openings']): Room => ({ ...ASHERS_ROOM, openings, doors: [] });

  it('rejects an opening that runs past the end of its wall', () => {
    const problems = validateRoom(
      withOpenings([
        {
          id: 'w',
          kind: 'window',
          wall: 'west',
          offset: 6,
          width: 4,
          height: 2,
          sill: 3,
          placeholder: false,
        },
      ]),
    );
    expect(problems).toHaveLength(1);
    expect(problems[0]).toMatch(/does not fit/);
  });

  it('rejects an opening that rises into the beam', () => {
    const problems = validateRoom(
      withOpenings([
        {
          id: 'w',
          kind: 'window',
          wall: 'west',
          offset: 1,
          width: 2,
          height: 6,
          sill: 3.5,
          placeholder: false,
        },
      ]),
    );
    expect(problems[0]).toMatch(/above the clear height/);
  });

  it('rejects overlapping openings on the same wall', () => {
    const problems = validateRoom(
      withOpenings([
        {
          id: 'a',
          kind: 'window',
          wall: 'east',
          offset: 1,
          width: 3,
          height: 2,
          sill: 3,
          placeholder: false,
        },
        {
          id: 'b',
          kind: 'window',
          wall: 'east',
          offset: 3,
          width: 3,
          height: 2,
          sill: 3,
          placeholder: false,
        },
      ]),
    );
    expect(problems.some((p) => p.includes('overlap'))).toBe(true);
  });

  it('rejects a door pointing at a missing opening', () => {
    const room: Room = {
      ...ASHERS_ROOM,
      doors: [
        {
          id: 'd',
          openingId: 'nope',
          hinge: 'start',
          swingsInward: true,
          thickness: 0.125,
          handle: ASHERS_ROOM.doors[0]?.handle ?? {
            height: 3,
            length: 0.4,
            thickness: 0.05,
            projection: 0.1,
            inset: 0.25,
          },
          placeholder: false,
        },
      ],
    };
    expect(validateRoom(room).some((p) => p.includes('missing opening'))).toBe(true);
  });

  it('rejects a skirting depth that is not positive', () => {
    const room: Room = { ...ASHERS_ROOM, skirting: { ...ASHERS_ROOM.skirting, depth: 0 } };
    expect(validateRoom(room).some((p) => p.includes('Skirting depth'))).toBe(true);
  });

  it('rejects a floor tile that is not positive', () => {
    const room: Room = { ...ASHERS_ROOM, floorTile: { ...ASHERS_ROOM.floorTile, width: 0 } };
    expect(validateRoom(room).some((p) => p.includes('Floor tile'))).toBe(true);
  });

  it('rejects a window frame that is not positive', () => {
    const room: Room = { ...ASHERS_ROOM, windowFrame: { ...ASHERS_ROOM.windowFrame, width: 0 } };
    expect(validateRoom(room).some((p) => p.includes('Window frame'))).toBe(true);
  });

  it('rejects a skirting cap, window sill, door frame or door handle that is not positive', () => {
    const [door] = ASHERS_ROOM.doors;
    if (!door) throw new Error('config has no door');
    const bad: Room[] = [
      { ...ASHERS_ROOM, skirting: { ...ASHERS_ROOM.skirting, cap: { height: 0, projection: 0.02 } } },
      {
        ...ASHERS_ROOM,
        windowFrame: { ...ASHERS_ROOM.windowFrame, sill: { projection: 0.15, thickness: 0 } },
      },
      { ...ASHERS_ROOM, windowFrame: { ...ASHERS_ROOM.windowFrame, mullions: 1.5 } },
      { ...ASHERS_ROOM, doorFrame: { ...ASHERS_ROOM.doorFrame, width: 0 } },
      { ...ASHERS_ROOM, doors: [{ ...door, handle: { ...door.handle, length: 0 } }] },
    ];
    for (const room of bad) expect(validateRoom(room)).not.toEqual([]);
  });

  it('rejects a door thickness that is not positive', () => {
    const [door] = ASHERS_ROOM.doors;
    if (!door) throw new Error('config has no door');
    const room: Room = { ...ASHERS_ROOM, doors: [{ ...door, thickness: 0 }] };
    expect(validateRoom(room).some((p) => p.includes('thickness'))).toBe(true);
  });

  describe('Fittings', () => {
    const plate: Fitting = {
      id: 'f',
      kind: 'switch-plate',
      surface: 'east',
      centre: [4.5, 4],
      size: [0.28, 0.28],
      placeholder: false,
    };
    const withFitting = (fitting: Fitting): Room => ({ ...ASHERS_ROOM, fittings: [fitting] });
    const outside = (fitting: Fitting) =>
      validateRoom(withFitting(fitting)).some((p) => p.includes(`Fitting "f"`));

    it('accepts a plate inside its Wall', () => {
      expect(outside(plate)).toBe(false);
    });

    it('rejects a plate running past the end of its Wall', () => {
      expect(outside({ ...plate, centre: [8.9, 4] })).toBe(true);
    });

    it('rejects a plate rising into the Beam', () => {
      expect(outside({ ...plate, centre: [4.5, 8.9] })).toBe(true);
    });

    it('rejects a ceiling plate outside the ceiling', () => {
      expect(outside({ ...plate, surface: 'ceiling', centre: [9.5, 4.5], size: [2, 2] })).toBe(true);
    });

    it('rejects a plate inside an Opening of its Wall', () => {
      expect(outside({ ...plate, surface: 'south', centre: [1.5, 2] })).toBe(true);
    });

    it('rejects a plate size that is not positive', () => {
      expect(outside({ ...plate, size: [-0.28, 0.28] })).toBe(true);
    });

    it('rejects duplicate Fitting ids', () => {
      const room: Room = { ...ASHERS_ROOM, fittings: [plate, { ...plate, centre: [2, 1] }] };
      expect(validateRoom(room).some((p) => p.includes('Duplicate fitting id "f"'))).toBe(true);
    });
  });

  describe('Air conditioner', () => {
    const unit = ASHERS_ROOM.airConditioner;
    const withUnit = (change: Partial<AirConditioner>): Room => ({
      ...ASHERS_ROOM,
      airConditioner: { ...unit, ...change },
    });
    const rejected = (change: Partial<AirConditioner>) =>
      validateRoom(withUnit(change)).some((p) => p.includes('Air conditioner'));

    it('accepts the placeholder unit in the window corner of the Door wall', () => {
      expect(rejected({})).toBe(false);
    });

    it('rejects a size that is not positive', () => {
      expect(rejected({ size: [3, 0, 2 / 3] })).toBe(true);
    });

    it('rejects a unit running past the end of its Wall', () => {
      expect(rejected({ offset: 7.5 })).toBe(true);
    });

    it('rejects a unit below the floor', () => {
      expect(rejected({ bottom: -0.5 })).toBe(true);
    });

    it('rejects a unit rising into the Beam', () => {
      expect(rejected({ bottom: 8.5 })).toBe(true);
    });

    it('rejects a unit inside an Opening of its Wall', () => {
      expect(rejected({ offset: 1, bottom: 6 })).toBe(true);
    });
  });

  it('rejects a wall thickness that is not positive', () => {
    const room: Room = { ...ASHERS_ROOM, walls: { thickness: 0, placeholder: false } };
    expect(validateRoom(room).some((p) => p.includes('thickness'))).toBe(true);
  });
});
