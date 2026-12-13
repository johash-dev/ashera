import { type Facing, inches, type ItemTypeId, type Item, itemBox } from '../editor';
import { type DrawnBox } from './mergedBoxes';
import { type Box } from './roomBoxes';

/** Gap around and between the stand's doors, so they read as separate doors. */
const DOOR_GAP = 0.03;
/** Thickness of each door, of the handle bar on its front, and of the stand's top slab (feet). */
const DOOR_THICKNESS = 0.02;
const HANDLE_THICKNESS = 0.01;
const STAND_TOP = 0.05;
/** Handle bar width and height, and how far it sits in from the door's inner edge. */
const HANDLE_WIDTH = 0.03;
const HANDLE_HEIGHT = 0.5;
const HANDLE_INSET = 0.12;

type Vec3 = Box['size'];

/** Unit vector (west–east, north–south) of the way an Item's front points. */
const FRONT: Record<Facing, readonly [number, number]> = {
  north: [0, -1],
  south: [0, 1],
  east: [1, 0],
  west: [-1, 0],
};

/**
 * A part of an Item, in the Item's own frame: `lateral` to its right, `bottom` above the Item's floor
 * (feet) and `forward` towards its front, from the Item's centre. Sized width × height × depth in that frame.
 */
function part(item: Item, lateral: number, bottom: number, forward: number, size: Vec3): Box {
  const [fx, fz] = FRONT[item.facing];
  const [rx, rz] = [-fz, fx];
  const [x, y, z] = item.position;
  const [width, height, depth] = size;
  const turned = fx !== 0;
  return {
    position: [
      x + rx * lateral + fx * forward,
      y - item.size[1] / 2 + bottom + height / 2,
      z + rz * lateral + fz * forward,
    ],
    size: turned ? [depth, height, width] : size,
  };
}

/**
 * A stand: its body, a top slab over the whole footprint, the doors side by side on its front face,
 * and a handle bar on each door's inner edge. Everything lies within the Item's box; the doors and
 * handles are set into its front.
 */
export function standBoxes(
  item: Item,
  doorCount: number,
): { body: Box; top: Box; doors: Box[]; handles: Box[] } {
  const [width, height, depth] = item.size;
  const doorWidth = (width - DOOR_GAP * (doorCount + 1)) / doorCount;
  const doorHeight = height - STAND_TOP - 2 * DOOR_GAP;
  const doorLateral = (i: number) => -width / 2 + DOOR_GAP + doorWidth / 2 + i * (doorWidth + DOOR_GAP);
  const bodyDepth = depth - DOOR_THICKNESS - HANDLE_THICKNESS;
  return {
    body: part(item, 0, 0, -depth / 2 + bodyDepth / 2, [width, height - STAND_TOP, bodyDepth]),
    top: part(item, 0, height - STAND_TOP, 0, [width, STAND_TOP, depth]),
    doors: Array.from({ length: doorCount }, (_, i) =>
      part(item, doorLateral(i), DOOR_GAP, depth / 2 - HANDLE_THICKNESS - DOOR_THICKNESS / 2, [
        doorWidth,
        doorHeight,
        DOOR_THICKNESS,
      ]),
    ),
    handles: Array.from({ length: doorCount }, (_, i) =>
      part(
        item,
        doorLateral(i) - Math.sign(doorLateral(i)) * (doorWidth / 2 - HANDLE_INSET),
        DOOR_GAP + (doorHeight - HANDLE_HEIGHT) / 2,
        depth / 2 - HANDLE_THICKNESS / 2,
        [HANDLE_WIDTH, HANDLE_HEIGHT, HANDLE_THICKNESS],
      ),
    ),
  };
}

/** How far the screen and the status light stand proud of the panel front (feet), within the Item's depth. */
const SCREEN_THICKNESS = inches(0.1);
/** Width of the panel edge left showing around the screen. */
const TV_EDGE = 0.04;
/** Depth of the thin panel; the housing behind it takes the rest of the Item's depth. */
const TV_PANEL_DEPTH = inches(0.7);
/** Each leg's thickness, its slant from upright, and where its top sits in from the panel's ends (share of the width). */
const TV_LEG_THICKNESS = 0.04;
const TV_LEG_SLANT_RAD = (35 * Math.PI) / 180;
const TV_LEG_INSET = 1 / 6;
/** The housing behind the panel: its share of the panel's width and height, and how far up from the panel's bottom (share of height). */
const TV_HOUSING_WIDTH = 0.7;
const TV_HOUSING_HEIGHT = 0.7;
const TV_HOUSING_RAISE = 0.15;

/** A box tilted about the z axis (from the front): a positive angle tilts its top towards -x. */
export interface TiltedBox extends Box {
  readonly angleRad: number;
}

/**
 * A TV on its legs: a thin panel with the screen on its front, a housing behind the panel's middle, a
 * status light in the bottom edge, and two legs slanting outward below. Everything lies within the
 * Item's box.
 */
export function tvBoxes(
  item: Item,
  legHeight: number,
): { panel: Box; housing: Box; screen: Box; led: Box; legs: TiltedBox[] } {
  const [x, y, z] = item.position;
  const [width, height, depth] = item.size;
  const floor = y - height / 2;
  const panelHeight = height - legHeight;
  const panelForward = depth / 2 - SCREEN_THICKNESS - TV_PANEL_DEPTH / 2;
  const housingDepth = depth - SCREEN_THICKNESS - TV_PANEL_DEPTH;
  const legLength = legHeight / Math.cos(TV_LEG_SLANT_RAD);
  // Each leg's top is set in from the panel end; its centre is half the slant further out.
  const legOffset = width / 2 - width * TV_LEG_INSET + (legHeight / 2) * Math.tan(TV_LEG_SLANT_RAD);
  return {
    panel: part(item, 0, legHeight, panelForward, [width, panelHeight, TV_PANEL_DEPTH]),
    housing: part(item, 0, legHeight + panelHeight * TV_HOUSING_RAISE, -depth / 2 + housingDepth / 2, [
      width * TV_HOUSING_WIDTH,
      panelHeight * TV_HOUSING_HEIGHT,
      housingDepth,
    ]),
    screen: part(item, 0, legHeight + TV_EDGE, depth / 2 - SCREEN_THICKNESS / 2, [
      width - 2 * TV_EDGE,
      panelHeight - 2 * TV_EDGE,
      SCREEN_THICKNESS,
    ]),
    led: part(item, 0, legHeight + TV_EDGE / 4, depth / 2 - SCREEN_THICKNESS / 2, [
      inches(0.6),
      TV_EDGE / 2,
      SCREEN_THICKNESS,
    ]),
    legs: [-1, 1].map((side): TiltedBox => ({
      position: [x + side * legOffset, floor + legHeight / 2, z],
      size: [TV_LEG_THICKNESS, legLength, depth],
      // The left leg's top leans right (towards the centre), the right leg's leans left.
      angleRad: side * TV_LEG_SLANT_RAD,
    })),
  };
}

/** Share of the PS5's width taken by each white side panel, and the height of its base plate. */
const PS5_SIDE_SHARE = 0.3;
const PS5_BASE = inches(0.6);

/**
 * An upright PS5: a black core between white side panels on its east and west faces, a thin base plate
 * under them, and a glowing light strip down the front of the core.
 */
export function ps5Boxes(item: Item): { core: Box; sides: Box[]; base: Box; strip: Box } {
  const [width, height, depth] = item.size;
  const side = width * PS5_SIDE_SHARE;
  const stripDepth = inches(0.1);
  return {
    core: part(item, 0, PS5_BASE, -stripDepth / 2, [width - 2 * side, height - PS5_BASE, depth - stripDepth]),
    sides: [-1, 1].map((dir) =>
      part(item, (dir * (width - side)) / 2, PS5_BASE, 0, [side, height - PS5_BASE, depth]),
    ),
    base: part(item, 0, 0, 0, [width, PS5_BASE, depth]),
    strip: part(item, 0, PS5_BASE + inches(1), depth / 2 - stripDepth / 2, [
      inches(0.3),
      height - PS5_BASE - inches(2),
      stripDepth,
    ]),
  };
}

/** Width of the soundbar body left showing around its grille. */
const SOUNDBAR_EDGE = 0.03;
/** How far the grille is set into the soundbar front. */
const GRILLE_THICKNESS = 0.01;

/** A soundbar: its body, the grille on its front face and a status light at its right-hand end. */
export function soundbarBoxes(item: Item): { body: Box; grille: Box; led: Box } {
  const [width, height, depth] = item.size;
  const ledSize = inches(0.2);
  return {
    body: part(item, 0, 0, -GRILLE_THICKNESS / 2, [width, height, depth - GRILLE_THICKNESS]),
    grille: part(item, 0, SOUNDBAR_EDGE, depth / 2 - GRILLE_THICKNESS / 2, [
      width - 2 * SOUNDBAR_EDGE,
      height - 2 * SOUNDBAR_EDGE,
      GRILLE_THICKNESS,
    ]),
    led: part(item, width / 2 - SOUNDBAR_EDGE / 2, (height - ledSize) / 2, depth / 2 - GRILLE_THICKNESS / 2, [
      ledSize,
      ledSize,
      GRILLE_THICKNESS,
    ]),
  };
}

/** Thickness of the desk top, and of each square leg. */
const DESK_TOP_THICKNESS = 0.1;
const DESK_LEG = 0.15;
/** Under-top rails (aprons) along the front and back; low stretchers between the legs at each end. */
const DESK_APRON_HEIGHT = 0.3;
const DESK_APRON_THICKNESS = 0.06;
const DESK_STRETCHER_HEIGHT = 0.1;
const DESK_STRETCHER_THICKNESS = 0.06;
const DESK_STRETCHER_BOTTOM = 0.6;

/**
 * A desk: its top over the whole footprint, four square legs under its corners, an apron under the
 * top along the front and the back, and a low stretcher between the legs at each end.
 */
export function deskBoxes(item: Item): { top: Box; legs: Box[]; rails: Box[] } {
  const { position, size } = itemBox(item);
  const [x, y, z] = position;
  const [width, height, depth] = size;
  const floor = y - height / 2;
  const legHeight = height - DESK_TOP_THICKNESS;
  const legX = width / 2 - DESK_LEG / 2;
  const legZ = depth / 2 - DESK_LEG / 2;
  const betweenX = width - 2 * DESK_LEG;
  const betweenZ = depth - 2 * DESK_LEG;
  return {
    top: {
      position: [x, floor + legHeight + DESK_TOP_THICKNESS / 2, z],
      size: [width, DESK_TOP_THICKNESS, depth],
    },
    legs: [-1, 1].flatMap((sx) =>
      [-1, 1].map((sz): Box => ({
        position: [x + sx * legX, floor + legHeight / 2, z + sz * legZ],
        size: [DESK_LEG, legHeight, DESK_LEG],
      })),
    ),
    rails: [
      ...[-1, 1].map((sx): Box => ({
        position: [
          x + sx * (width / 2 - DESK_APRON_THICKNESS / 2),
          floor + legHeight - DESK_APRON_HEIGHT / 2,
          z,
        ],
        size: [DESK_APRON_THICKNESS, DESK_APRON_HEIGHT, betweenZ],
      })),
      ...[-1, 1].map((sz): Box => ({
        position: [x, floor + DESK_STRETCHER_BOTTOM + DESK_STRETCHER_HEIGHT / 2, z + sz * legZ],
        size: [betweenX, DESK_STRETCHER_HEIGHT, DESK_STRETCHER_THICKNESS],
      })),
    ],
  };
}

/**
 * A monitor: a flat foot, a neck, the panel near the back with a housing behind it, the screen on the
 * panel's front and a small status light in the bottom bezel.
 */
export function monitorBoxes(item: Item): {
  foot: Box;
  neck: Box;
  panel: Box;
  back: Box;
  screen: Box;
  led: Box;
} {
  const [width, height, depth] = item.size;
  const footHeight = inches(0.6);
  const panelHeight = inches(14.2);
  const panelDepth = inches(1);
  const bezel = inches(0.4);
  const panelBottom = height - panelHeight;
  const panelForward = -depth / 2 + inches(2);
  const backDepth = inches(1.2);
  const backForward = panelForward - panelDepth / 2 - backDepth / 2;
  const ledSize = inches(0.1);
  return {
    foot: part(item, 0, 0, 0, [inches(12), footHeight, depth - inches(1)]),
    neck: part(item, 0, footHeight, backForward, [
      inches(2.5),
      panelBottom - footHeight + inches(4),
      backDepth,
    ]),
    panel: part(item, 0, panelBottom, panelForward, [width, panelHeight, panelDepth]),
    back: part(item, 0, panelBottom + inches(3), backForward, [inches(13), inches(8), backDepth]),
    screen: part(item, 0, panelBottom + bezel, panelForward + panelDepth / 2 + inches(0.05), [
      width - 2 * bezel,
      panelHeight - 2 * bezel,
      inches(0.1),
    ]),
    led: part(item, inches(10), panelBottom + ledSize, panelForward + panelDepth / 2 + inches(0.05), [
      inches(0.4),
      ledSize,
      inches(0.1),
    ]),
  };
}

/** Width of the pegboard's frame, and the depth of the board inside it (feet); the frame stands proud of the board. */
const PEGBOARD_RIM = inches(0.75);
const PEGBOARD_BOARD_DEPTH = inches(0.7);

/** A pegboard: the board at the back and a frame round its edge, standing a little proud of it. */
export function pegboardBoxes(item: Item): { board: Box; rails: Box[] } {
  const [width, height, depth] = item.size;
  const sideHeight = height - 2 * PEGBOARD_RIM;
  return {
    board: part(item, 0, PEGBOARD_RIM, -depth / 2 + PEGBOARD_BOARD_DEPTH / 2, [
      width - 2 * PEGBOARD_RIM,
      sideHeight,
      PEGBOARD_BOARD_DEPTH,
    ]),
    rails: [
      part(item, 0, 0, 0, [width, PEGBOARD_RIM, depth]),
      part(item, 0, height - PEGBOARD_RIM, 0, [width, PEGBOARD_RIM, depth]),
      ...[-1, 1].map((side) =>
        part(item, side * (width / 2 - PEGBOARD_RIM / 2), PEGBOARD_RIM, 0, [PEGBOARD_RIM, sideHeight, depth]),
      ),
    ],
  };
}

/** Thickness of a shelf's board, and of the lip along its front and the rail along its back (feet). */
const SHELF_BOARD = inches(0.4);
const SHELF_EDGE = inches(0.3);

/** A small shelf: a thin board with a lip along its front edge and a rail along its back. */
export function shelfBoxes(item: Item): { board: Box; lip: Box; rail: Box } {
  const [width, height, depth] = item.size;
  return {
    board: part(item, 0, 0, 0, [width, SHELF_BOARD, depth - 2 * SHELF_EDGE]),
    lip: part(item, 0, 0, depth / 2 - SHELF_EDGE / 2, [width, height, SHELF_EDGE]),
    rail: part(item, 0, 0, -depth / 2 + SHELF_EDGE / 2, [width, height, SHELF_EDGE]),
  };
}

/**
 * Headphones on a hook: a headband arching from one cup to the other with a pad under its crown, a cup
 * at each side with an ear pad on its inner face, and the hook behind the band. The arch is the box it
 * is bent to fit: it spans the width, from the cups' tops to the full height.
 */
export function headphonesBoxes(item: Item): {
  arch: Box;
  cups: Box[];
  pads: Box[];
  headbandPad: Box;
  hook: Box;
} {
  const [width, height, depth] = item.size;
  const bandHeight = inches(1);
  const cupWidth = inches(2);
  const cupHeight = inches(4.5);
  const padWidth = inches(0.5);
  const hookDepth = inches(1);
  const cupLateral = (width - cupWidth) / 2;
  const bandBottom = height - bandHeight;
  return {
    arch: part(item, 0, cupHeight, 0, [width, height - cupHeight, inches(1)]),
    cups: [-1, 1].map((side) => part(item, side * cupLateral, 0, 0, [cupWidth, cupHeight, depth])),
    pads: [-1, 1].map((side) =>
      part(item, side * (cupLateral - cupWidth / 2 - padWidth / 2), inches(0.5), 0, [
        padWidth,
        cupHeight - inches(1),
        depth - inches(1),
      ]),
    ),
    headbandPad: part(item, 0, bandBottom - inches(0.4), 0, [inches(3.5), inches(0.4), inches(0.8)]),
    hook: part(item, 0, bandBottom, -depth / 2 + hookDepth / 2, [inches(0.6), bandHeight, hookDepth]),
  };
}

/** Thickness of the figure rack's boards and of its back panel (typical; feet). */
const RACK_BOARD = inches(0.75);
const RACK_BACK = inches(0.25);

/**
 * A figure rack: a thin back panel against the Wall and, in front of it, a grid of boards making
 * `columns` × `rows` equal open cubbies. The sides run full height; the top, bottom and shelves run
 * between them; the dividers stand between the shelves in each row, so no two boards overlap.
 */
export function rackBoxes(item: Item, columns: number, rows: number): { back: Box; boards: Box[] } {
  const [width, height, depth] = item.size;
  const boardDepth = depth - RACK_BACK;
  const forward = -depth / 2 + RACK_BACK + boardDepth / 2;
  const cubbyWidth = (width - (columns + 1) * RACK_BOARD) / columns;
  const cubbyHeight = (height - (rows + 1) * RACK_BOARD) / rows;
  const sides = [-1, 1].map((side) =>
    part(item, side * (width / 2 - RACK_BOARD / 2), 0, forward, [RACK_BOARD, height, boardDepth]),
  );
  const shelves = Array.from({ length: rows + 1 }, (_, row) =>
    part(item, 0, row * (cubbyHeight + RACK_BOARD), forward, [
      width - 2 * RACK_BOARD,
      RACK_BOARD,
      boardDepth,
    ]),
  );
  const dividers = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns - 1 }, (_, i) =>
      part(
        item,
        -width / 2 + (i + 1) * (cubbyWidth + RACK_BOARD) + RACK_BOARD / 2,
        RACK_BOARD + row * (cubbyHeight + RACK_BOARD),
        forward,
        [RACK_BOARD, cubbyHeight, boardDepth],
      ),
    ),
  ).flat();
  return {
    back: part(item, 0, 0, -depth / 2 + RACK_BACK / 2, [width, height, RACK_BACK]),
    boards: [...sides, ...shelves, ...dividers],
  };
}

/** Thickness of a PC tower's front panel and the height of its rubber feet. */
const TOWER_FRONT = inches(0.5);
const TOWER_FEET = inches(0.5);
/** Thickness of the glass side panel (north side). */
const TOWER_GLASS = inches(0.2);

/**
 * A PC tower on two feet: the body, a lighter front panel with air-vent slots and a glowing accent strip,
 * and a dark glass side panel on its north face. Facing west, its front is its west face.
 */
export function towerBoxes(item: Item): {
  body: Box;
  front: Box;
  vents: Box[];
  strip: Box;
  glass: Box;
  feet: Box[];
} {
  const [width, height, depth] = item.size;
  const bodyHeight = height - TOWER_FEET;
  const ventDepth = inches(0.1);
  return {
    body: part(item, -TOWER_GLASS / 2, TOWER_FEET, -TOWER_FRONT / 2, [
      width - TOWER_GLASS,
      bodyHeight,
      depth - TOWER_FRONT,
    ]),
    front: part(item, 0, TOWER_FEET, depth / 2 - TOWER_FRONT / 2 - ventDepth / 2, [
      width,
      bodyHeight,
      TOWER_FRONT - ventDepth,
    ]),
    vents: Array.from({ length: 5 }, (_, i) =>
      part(item, -inches(0.5), TOWER_FEET + inches(2 + i * 0.8), depth / 2 - ventDepth / 2, [
        width - inches(3),
        inches(0.3),
        ventDepth,
      ]),
    ),
    strip: part(
      item,
      width / 2 - inches(0.9),
      TOWER_FEET + inches(3),
      depth / 2 - inches(0.075) - ventDepth / 2,
      [inches(0.3), bodyHeight - inches(6), inches(0.15)],
    ),
    glass: part(item, width / 2 - TOWER_GLASS / 2, TOWER_FEET + inches(0.5), -TOWER_FRONT / 2, [
      TOWER_GLASS,
      bodyHeight - inches(1),
      depth - TOWER_FRONT - inches(1),
    ]),
    feet: [-1, 1].map((side) =>
      part(item, side * (width / 2 - inches(1)), 0, 0, [inches(1), TOWER_FEET, depth - inches(2)]),
    ),
  };
}

/** Rows of keys on a keyboard, keys in each row, and the gap between neighbouring keys (feet). */
const KEY_ROWS = 5;
const KEY_COLUMNS = 15;
const KEY_GAP = inches(0.15);

/** A keyboard: a low body and a grid of single keys on top, the gaps between them showing the body. */
export function keyboardBoxes(item: Item): { body: Box; keys: Box[] } {
  const [width, height, depth] = item.size;
  const rim = inches(0.4);
  const bodyHeight = inches(1);
  const keyDepth = (depth - 2 * rim - (KEY_ROWS - 1) * KEY_GAP) / KEY_ROWS;
  const keyWidth = (width - 2 * rim - (KEY_COLUMNS - 1) * KEY_GAP) / KEY_COLUMNS;
  return {
    body: part(item, 0, 0, 0, [width, bodyHeight, depth]),
    keys: Array.from({ length: KEY_ROWS * KEY_COLUMNS }, (_, i) =>
      part(
        item,
        -width / 2 + rim + keyWidth / 2 + (i % KEY_COLUMNS) * (keyWidth + KEY_GAP),
        bodyHeight,
        -depth / 2 + rim + keyDepth / 2 + Math.floor(i / KEY_COLUMNS) * (keyDepth + KEY_GAP),
        [keyWidth, height - bodyHeight, keyDepth],
      ),
    ),
  };
}

/** A mouse: a low shell, a raised hump at the back, two buttons at the front and a scroll wheel between them. */
export function mouseBoxes(item: Item): { shell: Box; hump: Box; buttons: Box[]; wheel: Box } {
  const [width, height, depth] = item.size;
  const shellHeight = inches(0.7);
  const humpDepth = inches(2.8);
  const buttonGap = inches(0.1);
  const buttonDepth = depth - humpDepth;
  const buttonWidth = (width - buttonGap) / 2;
  const wheelDepth = inches(0.8);
  return {
    shell: part(item, 0, 0, 0, [width, shellHeight, depth]),
    hump: part(item, 0, shellHeight, -depth / 2 + humpDepth / 2, [
      width,
      height - inches(0.2) - shellHeight,
      humpDepth,
    ]),
    buttons: [-1, 1].map((side) =>
      part(item, (side * (buttonWidth + buttonGap)) / 2, shellHeight, depth / 2 - buttonDepth / 2, [
        buttonWidth,
        inches(0.5),
        buttonDepth,
      ]),
    ),
    wheel: part(item, 0, shellHeight, depth / 2 - buttonDepth - wheelDepth / 2, [
      inches(0.3),
      height - shellHeight,
      wheelDepth,
    ]),
  };
}

/** A box turned about the vertical axis; a positive angle turns its x axis towards -z. */
export interface YawedBox extends Box {
  readonly yawRad: number;
}

/** Legs in a chair's star base, and how far each reaches from the centre (feet). */
const CHAIR_LEGS = 5;
const CHAIR_LEG_REACH = inches(12.5);
/** Edge round of the chair's padded parts (feet); a slim part gets as much as its thinnest side allows. */
const CHAIR_PUFF = inches(1.5);

/**
 * A gaming chair: a five-star base on casters, a column, a seat with side bolsters, a tall backrest with
 * a headrest and side wings, two accent stripes on the backrest's front, and two armrests.
 */
export function chairBoxes(item: Item): {
  base: YawedBox[];
  casters: Box[];
  column: Box;
  seat: DrawnBox;
  bolsters: DrawnBox[];
  back: DrawnBox;
  headrest: DrawnBox;
  wings: DrawnBox[];
  stripes: Box[];
  arms: Box[];
} {
  const [, height, depth] = item.size;
  const [x, y, z] = item.position;
  const floor = y - height / 2;
  const [fx, fz] = FRONT[item.facing];
  const frontAngle = Math.atan2(fz, fx);
  const legAngle = (i: number) => frontAngle + (i * 2 * Math.PI) / CHAIR_LEGS;
  const casterSize = inches(1.6);
  const legHeight = inches(1.2);
  const legBottom = casterSize - inches(0.6);
  const baseTop = legBottom + legHeight;
  const seatBottom = inches(17);
  const seatThickness = inches(3.5);
  const seatWidth = inches(20);
  const seatDepth = inches(20);
  const seatTop = seatBottom + seatThickness;
  const backBottom = inches(21);
  const backHeight = inches(25);
  const backDepth = inches(4);
  const backForward = -depth / 2 + backDepth / 2;
  const headrestHeight = height - (backBottom + backHeight - inches(2.5));
  return {
    base: Array.from({ length: CHAIR_LEGS }, (_, i): YawedBox => ({
      position: [
        x + (Math.cos(legAngle(i)) * CHAIR_LEG_REACH) / 2,
        floor + legBottom + legHeight / 2,
        z + (Math.sin(legAngle(i)) * CHAIR_LEG_REACH) / 2,
      ],
      size: [CHAIR_LEG_REACH, legHeight, inches(1.8)],
      yawRad: -legAngle(i),
    })),
    casters: Array.from({ length: CHAIR_LEGS }, (_, i): Box => {
      const reach = CHAIR_LEG_REACH - casterSize / 2;
      return {
        position: [
          x + Math.cos(legAngle(i)) * reach,
          floor + casterSize / 2,
          z + Math.sin(legAngle(i)) * reach,
        ],
        size: [casterSize, casterSize, casterSize],
      };
    }),
    column: part(item, 0, baseTop, 0, [inches(2.5), seatBottom - baseTop, inches(2.5)]),
    seat: {
      ...part(item, 0, seatBottom, inches(3), [seatWidth, seatThickness, seatDepth]),
      radius: CHAIR_PUFF,
    },
    bolsters: [-1, 1].map((side) => ({
      ...part(item, side * inches(8.75), seatTop, inches(3.5), [inches(2.5), inches(1.5), inches(17)]),
      radius: CHAIR_PUFF,
    })),
    back: {
      ...part(item, 0, backBottom, backForward, [seatWidth - inches(1), backHeight, backDepth]),
      radius: CHAIR_PUFF,
    },
    headrest: {
      ...part(item, 0, height - headrestHeight, backForward, [inches(10), headrestHeight, inches(3.5)]),
      radius: CHAIR_PUFF,
    },
    wings: [-1, 1].map((side) => ({
      ...part(item, side * inches(8.5), backBottom + inches(8), -depth / 2 + inches(3.5), [
        inches(3),
        inches(12),
        inches(7),
      ]),
      radius: CHAIR_PUFF,
    })),
    stripes: [-1, 1].map((side) =>
      part(item, side * inches(3.5), backBottom + inches(1), -depth / 2 + backDepth + inches(0.075), [
        inches(0.8),
        backHeight - inches(2),
        inches(0.15),
      ]),
    ),
    arms: [-1, 1].flatMap((side) => [
      part(item, side * inches(11.5), seatTop, inches(2), [inches(1.5), inches(7), inches(1.5)]),
      part(item, side * inches(11.5), seatTop + inches(7), inches(3), [inches(2.5), inches(1.2), inches(10)]),
    ]),
  };
}

/** Which end of a sofa piece an armrest stands at: -1 is the left end, 1 the right, as seen from the front. */
export type ArmSide = -1 | 1;

/**
 * Where each sofa piece has its arms. The L-shaped sofa's two sides join at the corner, so each has an
 * arm only at its free end: the long side (facing north) at its east end, the short side (facing east)
 * at its north end.
 */
export function sofaArmSides(type: ItemTypeId): readonly ArmSide[] {
  switch (type) {
    case 'sofa-l-long':
      return [1];
    case 'sofa-l-short':
      return [-1];
    default:
      return [-1, 1];
  }
}

/** Seats wider than this get another cushion (feet). */
const CUSHION_WIDTH = 2.2;

/** Height of a sofa's feet, and the side and inset from the corners of each (feet). */
const SOFA_FOOT = inches(3);
const SOFA_FOOT_SIZE = inches(2);
const SOFA_FOOT_INSET = inches(1.5);
/** Edge round of the soft parts (feet); a thin cushion gets as much as its thinnest side allows. */
const SOFA_PUFF = inches(2);
/** How far the back cushions stop short of the top of the back frame. */
const SOFA_BACK_CUSHION_CLEARANCE = inches(2);

/**
 * A sofa piece: a low base on four feet, a back frame, slim arms at the given ends, seat cushions
 * between them and a back cushion in front of the frame behind each seat cushion.
 */
export function sofaBoxes(
  item: Item,
  armSides: readonly ArmSide[],
): { base: Box; back: Box; arms: DrawnBox[]; cushions: DrawnBox[]; backCushions: DrawnBox[]; feet: Box[] } {
  const [width, height, depth] = item.size;
  const baseHeight = inches(14);
  const armWidth = inches(5);
  const armHeight = inches(10);
  const backDepth = inches(10);
  const frameDepth = inches(5);
  const backCushionHeight = height - baseHeight - SOFA_BACK_CUSHION_CLEARANCE;
  const cushionHeight = inches(5);
  const cushionGap = inches(0.5);
  const left = armSides.includes(-1) ? armWidth : 0;
  const right = armSides.includes(1) ? armWidth : 0;
  const seatWidth = width - left - right;
  const seatCentre = (left - right) / 2;
  const cushionCount = Math.max(1, Math.round(seatWidth / CUSHION_WIDTH));
  const cushionWidth = (seatWidth - (cushionCount - 1) * cushionGap) / cushionCount;
  const cushionDepth = depth - backDepth;
  const cushionLateral = (i: number) =>
    seatCentre - seatWidth / 2 + cushionWidth / 2 + i * (cushionWidth + cushionGap);
  return {
    base: part(item, 0, SOFA_FOOT, 0, [width, baseHeight - SOFA_FOOT, depth]),
    back: part(item, seatCentre, baseHeight, -depth / 2 + frameDepth / 2, [
      seatWidth,
      height - baseHeight,
      frameDepth,
    ]),
    arms: armSides.map((side) => ({
      ...part(item, side * (width / 2 - armWidth / 2), baseHeight, 0, [armWidth, armHeight, depth]),
      radius: SOFA_PUFF,
    })),
    cushions: Array.from({ length: cushionCount }, (_, i) => ({
      ...part(item, cushionLateral(i), baseHeight, backDepth / 2, [
        cushionWidth,
        cushionHeight,
        cushionDepth,
      ]),
      radius: SOFA_PUFF,
    })),
    backCushions: Array.from({ length: cushionCount }, (_, i) => ({
      ...part(item, cushionLateral(i), baseHeight, -depth / 2 + frameDepth + (backDepth - frameDepth) / 2, [
        cushionWidth,
        backCushionHeight,
        backDepth - frameDepth,
      ]),
      radius: SOFA_PUFF,
    })),
    feet: [-1, 1].flatMap((sx) =>
      [-1, 1].map((sz) =>
        part(
          item,
          sx * (width / 2 - SOFA_FOOT_INSET - SOFA_FOOT_SIZE / 2),
          0,
          sz * (depth / 2 - SOFA_FOOT_INSET - SOFA_FOOT_SIZE / 2),
          [SOFA_FOOT_SIZE, SOFA_FOOT, SOFA_FOOT_SIZE],
        ),
      ),
    ),
  };
}

/** Width of the rug's border, the thickness of its top layer and of the accent line, and the line's inset (feet). */
const RUG_BORDER = 0.25;
const RUG_LAYER = 0.005;
const RUG_LINE = 0.03;

/**
 * A rug: a base the full footprint, a field on top inside a border, and a thin accent line round the
 * border's middle. The field and the line share the same top, a hair above the base.
 */
export function rugBoxes(item: Item): { base: Box; field: Box; lines: Box[] } {
  const { position, size } = itemBox(item);
  const [x, y, z] = position;
  const [width, height, depth] = size;
  const top = y + height / 2;
  const layerY = top - RUG_LAYER / 2;
  const half = RUG_BORDER / 2;
  const alongX = width - RUG_BORDER + RUG_LINE;
  const alongZ = depth - RUG_BORDER - RUG_LINE;
  return {
    base: { position: [x, y - RUG_LAYER / 2, z], size: [width, height - RUG_LAYER, depth] },
    field: {
      position: [x, layerY, z],
      size: [width - 2 * RUG_BORDER, RUG_LAYER, depth - 2 * RUG_BORDER],
    },
    lines: [
      ...[-1, 1].map((side): Box => ({
        position: [x, layerY, z + side * (depth / 2 - half)],
        size: [alongX, RUG_LAYER, RUG_LINE],
      })),
      ...[-1, 1].map((side): Box => ({
        position: [x + side * (width / 2 - half), layerY, z],
        size: [RUG_LINE, RUG_LAYER, alongZ],
      })),
    ],
  };
}
