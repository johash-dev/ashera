import { describe, expect, it } from 'vitest';
import { airConditionerBox, ASHERS_ROOM } from '../room';
import {
  airConditionerBoxes,
  beamBox,
  type Box,
  doorFrameBoxes,
  doorHandleBox,
  doorLeafBox,
  skirtingCapBoxes,
  skirtingBoxes,
  wallBoxes,
  wallColour,
  windowBoxes,
} from './roomBoxes';

/** Rounds to 4 decimals so 1/12-ft measurements compare exactly. */
const round = (n: number) => Math.round(n * 1e4) / 1e4;
const rounded = (boxes: Box[]): Box[] =>
  boxes.map(({ position, size }) => ({
    position: [round(position[0]), round(position[1]), round(position[2])],
    size: [round(size[0]), round(size[1]), round(size[2])],
  }));

const [DOOR] = ASHERS_ROOM.doors;
if (!DOOR) throw new Error('config has no door');

describe('wallBoxes', () => {
  it('places a solid wall outside the interior face, covering both corners', () => {
    expect(wallBoxes(ASHERS_ROOM, 'north')).toEqual([{ position: [0, 4.75, -4.75], size: [11, 9.5, 0.5] }]);
  });

  it('leaves the doorway gap at the south-east end of south (x 2.92 to 5)', () => {
    expect(rounded(wallBoxes(ASHERS_ROOM, 'south'))).toEqual([
      { position: [3.7083, 8.3333, 4.75], size: [3.5833, 2.3333, 0.5] }, // header over the doorway, x 2.92 to 5.5
      { position: [-1.7917, 4.75, 4.75], size: [7.4167, 9.5, 0.5] }, // solid, x -5.5 to 2.92
    ]);
  });

  it('runs west from its south-west corner, leaving the window gap (z -2.875 to 2.875)', () => {
    expect(rounded(wallBoxes(ASHERS_ROOM, 'west'))).toEqual([
      { position: [-5.25, 4.75, 3.9375], size: [0.5, 9.5, 2.125] }, // from the SW corner, z 5 to 2.875
      { position: [-5.25, 1.75, 0], size: [0.5, 3.5, 5.75] }, // below the sill
      { position: [-5.25, 9.25, 0], size: [0.5, 0.5, 5.75] }, // above the window
      { position: [-5.25, 4.75, -3.9375], size: [0.5, 9.5, 2.125] }, // to the NW corner, z -2.875 to -5
    ]);
  });
});

describe('beamBox', () => {
  it('runs along the top of its wall, inside the room', () => {
    expect(beamBox(ASHERS_ROOM, 'east')).toEqual({ position: [4.625, 9.25, 0], size: [0.75, 0.5, 9] });
  });
});

describe('skirtingBoxes', () => {
  it('stands against the interior face of a wall without openings', () => {
    expect(skirtingBoxes(ASHERS_ROOM, 'north')).toEqual([
      { position: [0, 0.15, -4.475], size: [10, 0.3, 0.05] },
    ]);
  });

  it('stops at the doorway on the south wall', () => {
    expect(rounded(skirtingBoxes(ASHERS_ROOM, 'south'))).toEqual([
      { position: [-1.5417, 0.15, 4.475], size: [6.9167, 0.3, 0.05] }, // x -5 to 1.92
    ]);
  });

  it('runs unbroken past the window on the west wall', () => {
    expect(skirtingBoxes(ASHERS_ROOM, 'west')).toEqual([
      { position: [-4.975, 0.15, 0], size: [0.05, 0.3, 9] },
    ]);
  });
});

describe('skirtingCapBoxes', () => {
  it('lies along the top edge of the Skirting, standing proud of it', () => {
    expect(rounded(skirtingCapBoxes(ASHERS_ROOM, 'north'))).toEqual([
      { position: [0, 0.32, -4.465], size: [10, 0.04, 0.07] },
    ]);
  });

  it('stops where the Skirting does, at the doorway', () => {
    expect(rounded(skirtingCapBoxes(ASHERS_ROOM, 'south'))).toEqual([
      { position: [-1.5417, 0.32, 4.465], size: [6.9167, 0.04, 0.07] },
    ]);
  });
});

describe('doorFrameBoxes', () => {
  const [DOORWAY] = ASHERS_ROOM.openings;
  if (!DOORWAY) throw new Error('config has no doorway');

  it('trims the far side and the head, and drops the side board that would lie inside the corner', () => {
    expect(rounded(doorFrameBoxes(ASHERS_ROOM, DOORWAY))).toEqual([
      { position: [1.8167, 3.5833, 4.48], size: [0.2, 7.1667, 0.04] }, // far side board
      { position: [3.3583, 7.2667, 4.48], size: [3.2833, 0.2, 0.04] }, // head, from the corner
    ]);
  });
});

describe('doorHandleBox', () => {
  it('stands off the visible face of the leaf, near its free end', () => {
    expect(rounded([doorHandleBox(ASHERS_ROOM, DOOR)])).toEqual([
      { position: [4.825, 3, 1.8667], size: [0.1, 0.05, 0.4] },
    ]);
  });
});

describe('doorLeafBox', () => {
  it('lies flat against the east Wall, from the hinge corner along the doorway width', () => {
    expect(rounded([doorLeafBox(ASHERS_ROOM, DOOR)])).toEqual([
      { position: [4.9375, 3.5833, 2.9583], size: [0.125, 7.1667, 3.0833] },
    ]);
  });

  it('mirrors when the hinge is at the far end of the doorway', () => {
    expect(rounded([doorLeafBox(ASHERS_ROOM, { ...DOOR, hinge: 'end' })])).toEqual([
      { position: [1.9792, 3.5833, 2.9583], size: [0.125, 7.1667, 3.0833] },
    ]);
  });
});

describe('windowBoxes', () => {
  const [, WINDOW] = ASHERS_ROOM.openings;
  if (!WINDOW) throw new Error('config has no window');

  it('frames the opening with four bars, centred in the Wall', () => {
    const { frame } = windowBoxes(ASHERS_ROOM, WINDOW);
    expect(rounded(frame)).toEqual([
      { position: [-5.25, 3.55, 0], size: [0.2, 0.1, 5.75] }, // bottom, on the sill
      { position: [-5.25, 8.95, 0], size: [0.2, 0.1, 5.75] }, // top, under the Beam
      { position: [-5.25, 6.25, 2.825], size: [0.2, 5.3, 0.1] }, // south side
      { position: [-5.25, 6.25, -2.825], size: [0.2, 5.3, 0.1] }, // north side
    ]);
  });

  it('puts a sill ledge on the bottom bar, reaching into the Room past the Wall face', () => {
    expect(rounded([windowBoxes(ASHERS_ROOM, WINDOW).sill])).toEqual([
      { position: [-5, 3.54, 0], size: [0.3, 0.08, 6.05] },
    ]);
  });

  it('divides the window with evenly spaced mullions between the side bars', () => {
    expect(rounded(windowBoxes(ASHERS_ROOM, WINDOW).mullions)).toEqual([
      { position: [-5.25, 6.25, 0], size: [0.2, 5.3, 0.1] },
    ]);
    const two = windowBoxes(
      { ...ASHERS_ROOM, windowFrame: { ...ASHERS_ROOM.windowFrame, mullions: 2 } },
      WINDOW,
    );
    expect(two.mullions.map(({ position }) => round(position[2]))).toEqual([0.925, -0.925]);
  });

  it('fills the opening with one thin pane', () => {
    expect(rounded([windowBoxes(ASHERS_ROOM, WINDOW).glass])).toEqual([
      { position: [-5.25, 6.25, 0], size: [0.02, 5.5, 5.75] },
    ]);
  });
});

describe('airConditionerBoxes', () => {
  const unit = airConditionerBox(ASHERS_ROOM);
  const parts = airConditionerBoxes(ASHERS_ROOM);
  const span = ({ position, size }: Box, axis: 0 | 1 | 2) => [
    position[axis] - size[axis] / 2,
    position[axis] + size[axis] / 2,
  ];
  const EPS = 1e-9;

  it('keeps every part inside the unit’s box', () => {
    for (const part of Object.values(parts)) {
      for (const axis of [0, 1, 2] as const) {
        const [lo = 0, hi = 0] = span(part, axis);
        const [unitLo = 0, unitHi = 0] = span(unit, axis);
        expect(lo).toBeGreaterThanOrEqual(unitLo - EPS);
        expect(hi).toBeLessThanOrEqual(unitHi + EPS);
      }
    }
  });

  it('backs the body on the south Wall face', () => {
    expect(span(parts.body, 2)[1]).toBeCloseTo(4.5);
  });

  it('puts the front panel and the air outlet on the body’s front, the outlet along the bottom', () => {
    const bodyFront = span(parts.body, 2)[0] ?? 0;
    expect(span(parts.panel, 2)[1]).toBeCloseTo(bodyFront);
    expect(span(parts.outlet, 2)[1]).toBeCloseTo(bodyFront);
    expect(span(parts.outlet, 1)[1]).toBeLessThan(span(parts.panel, 1)[0] ?? 0);
    expect(span(parts.outlet, 1)[0]).toBeLessThan(unit.position[1]);
  });

  it('sets the air outlet back behind the front panel’s face', () => {
    expect(span(parts.outlet, 2)[0]).toBeGreaterThan(span(parts.panel, 2)[0] ?? 0);
  });

  it('puts a small status light on the front panel’s face, towards the window end', () => {
    expect(span(parts.light, 2)[1]).toBeCloseTo(span(parts.panel, 2)[0] ?? 0);
    expect(parts.light.position[0]).toBeLessThan(unit.position[0]); // west of the centre
    expect(parts.light.size[0]).toBeLessThan(0.2);
  });
});

describe('wallColour', () => {
  it('gives the east Wall the grey and every other Wall the white', () => {
    expect(wallColour('east')).toBe('wallGrey');
    for (const wall of ['west', 'south', 'north'] as const) expect(wallColour(wall)).toBe('wall');
  });
});
