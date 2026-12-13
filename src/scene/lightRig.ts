import { FLOOR_LAMP, frontDirection, inches, type Item, itemBox, SLAT_PANEL, TV_LEG_HEIGHT } from '../editor';
import { type Fitting, floorBounds, type Room, type WallId, wallFrame, wallLength } from '../room';
import {
  CEILING_LIGHT_INTENSITY,
  LOOK,
  RIM_LIGHT_COLOUR,
  RIM_LIGHT_INTENSITY,
  TV_BACKLIGHT_INTENSITY,
  MONITOR_GLOW_INTENSITY,
  PEGBOARD_HALO_INTENSITY,
  SOFA_GLOW_INTENSITY,
  SLAT_WASH_INTENSITY,
  BEAM_UPLIGHT_INTENSITY,
  TV_STAND_GLOW_INTENSITY,
  WINDOW_LAMP_INTENSITY,
} from './look';

type Vec3 = readonly [number, number, number];

/**
 * What a light can be told to do: its colour, brightness and on/off are all live. For a strip, brightness is
 * how opaque its glow cards are at full (0 to 1); for the others it is a real-time light's intensity.
 */
interface LightBase {
  readonly id: string;
  readonly position: Vec3;
  readonly colour: string;
  readonly intensity: number;
  /** The brightness at 100 %: what the Lights panel's dimmer scales from. */
  readonly maxIntensity: number;
  readonly on: boolean;
  /** Its name in the Lights panel; a light without one is not listed there. */
  readonly label?: string;
}

/** A flat soft light facing down, as big as the ceiling panel it hangs from. */
export interface PanelLight extends LightBase {
  readonly kind: 'panel';
  /** West–east × south–north, feet. */
  readonly size: readonly [number, number];
}

/** A faint light shining from `position` towards the middle of the Room. */
export interface RimLight extends LightBase {
  readonly kind: 'rim';
}

/** What a glow card lies on: a Wall, the floor or the ceiling. Cutaway hides a card with its Wall or the ceiling. */
export type GlowSurface = WallId | 'floor' | 'ceiling';

/**
 * Where a strip's light lands, painted instead of cast (a real-time area light per strip is too slow for phones and the
 * CI renderer): a soft rectangle in the strip's colour, lying on `surface` and fading out at its edges.
 * Its local x runs `up` × `normal`, its y along `up`; `centre` is already lifted a hair off the surface.
 */
export interface GlowCard {
  readonly surface: GlowSurface;
  readonly centre: Vec3;
  /** Out of the surface into the Room (a unit vector). */
  readonly normal: Vec3;
  /** Which way the card's height runs along the surface (a unit vector, square to `normal`). */
  readonly up: Vec3;
  /** Feet, across (x) and along `up` (y). */
  readonly width: number;
  readonly height: number;
  /** How far in from each edge (ft) the glow fades from full strength to nothing. */
  readonly fade: number;
  /** One edge that does not fade: the glow starts there (`up` = the top, `down` = the bottom). */
  readonly solid?: 'up' | 'down';
  /** Its share (0 to 1) of the light's strength: a fainter band beside a strong pool. */
  readonly weight?: number;
  /** Add the light to a dark surface (the Slat panel) so its ribs still show; otherwise it tints the surface. */
  readonly additive?: boolean;
}

/**
 * One line of an LED strip: centred on `position`, running along `along`, its glow facing `facing`. Its
 * light is drawn as `glow` cards where it lands; a strip with none lights nothing.
 */
export interface StripLine {
  readonly position: Vec3;
  /** Feet, along `along`. */
  readonly length: number;
  /** The way the strip runs (a unit vector, square to `facing`). */
  readonly along: Vec3;
  /** The way the glow points (a unit vector). */
  readonly facing: Vec3;
  /** Where the light lands. */
  readonly glow?: readonly GlowCard[];
  /** Draw only its light, no glowing bar: for a line buried in a Beam or the Slat panel, which Cutaway can hide. */
  readonly lightOnly?: boolean;
}

/**
 * A strip light, as an LED strip. Its own line is its first; `segments` are further lines that share its
 * one switch and dimmer (the Beam uplight has one line per Beam).
 */
export interface StripLight extends LightBase, StripLine {
  readonly kind: 'strip';
  readonly segments?: readonly StripLine[];
}

/** Every line a strip light draws: its own, then its segments. */
export function stripLines(light: StripLight): readonly StripLine[] {
  return [light, ...(light.segments ?? [])];
}

/** A small round source inside a lamp shade: a point of light at `position`, with the shade glowing round it. */
export interface LampLight extends LightBase {
  readonly kind: 'lamp';
  /** The drum shade's radius and height (feet), centred on `position`. */
  readonly radius: number;
  readonly height: number;
  /** Where its light lands, as glow cards: a lamp casts no real-time light either (docs/r3f.md). */
  readonly glow: readonly GlowCard[];
}

export type Light = PanelLight | RimLight | StripLight | LampLight;

/** Every light in the Room: plain data the scene draws from. */
export type LightRig = readonly Light[];

/** What may change on a light. */
export type LightChange = Partial<Pick<LightBase, 'colour' | 'intensity' | 'on'>>;

/** How far a ceiling panel's light sits below the ceiling (ft), so it is not inside the plate. */
const PANEL_DROP = 0.05;

/** The strip stops this far short of each end of the stand (ft): chosen for the look, not measured. */
const GLOW_END_INSET = inches(4);
/**
 * It hangs this far below the stand's underside, and this far in from the stand's back (ft): chosen for the
 * look, not measured.
 */
const GLOW_DROP = inches(0.5);
const GLOW_SETBACK = inches(3);
/**
 * The sofa's strip sits this far in from the sofa's back and below its top (feet), and its glow leans this
 * far (radians) from straight up towards the wall: chosen for the look, not measured.
 */
const SOFA_GLOW_SETBACK = inches(3);
const SOFA_GLOW_DROP = inches(3);
const SOFA_GLOW_LEAN = (25 * Math.PI) / 180;
/** Its glow on the Wall starts this far below the sofa's top (behind the sofa) and fades out this far above it (ft): chosen for the look, not measured. */
const SOFA_GLOW_UNDER = 0.3;
const SOFA_GLOW_RISE = 1.5;

/** Where an Item is and which way it runs, for placing a light under, behind or on top of it. */
export interface ItemFrame {
  /** The centre of the Item's box along the Room's axes (feet). */
  readonly centre: Vec3;
  /** The direction across the Item's front, as a viewer facing it sees it left to right (a unit vector). */
  readonly along: Vec3;
  /** The direction from the Item's centre to its back (a unit vector). */
  readonly toBack: Vec3;
  /** The Item's extent in its own frame (feet): across its front, up, and front to back. */
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

/**
 * An Item in its own frame, whichever way it faces. A strip "N inches in from the back, under the Item" is
 * `centre + toBack * (depth / 2 - N)`, running `along` for up to `width`, at `centre[1] - height / 2`.
 */
export function itemFrame(item: Item): ItemFrame {
  const { position } = itemBox(item);
  const [fx, fz] = frontDirection(item.facing);
  const [width, height, depth] = item.size;
  return {
    centre: position,
    along: [fz, 0, 0 - fx],
    toBack: [0 - fx, 0, 0 - fz],
    width,
    height,
    depth,
  };
}

/** A glow card lies this far off its surface (ft) so it does not z-fight with it: chosen for the look, not measured. */
const GLOW_LIFT = 0.015;

/** The Wall a direction points at (a unit vector along the Room's axes, as an Item's `toBack` is). */
function wallToward(direction: Vec3): WallId {
  if (direction[2] < 0) return 'north';
  if (direction[2] > 0) return 'south';
  return direction[0] > 0 ? 'east' : 'west';
}

/**
 * A glow card on the Wall behind an Item that stands with its back to it (the back face of the Item's box is the
 * Wall's), centred `height`-wise at `y` and across the Item's middle.
 */
function wallCardBehind(
  frame: ItemFrame,
  y: number,
  box: Pick<GlowCard, 'width' | 'height'>,
  look: Pick<GlowCard, 'fade' | 'solid' | 'weight' | 'additive'>,
): GlowCard {
  const { centre, toBack, depth } = frame;
  const d = depth / 2 - GLOW_LIFT;
  return {
    surface: wallToward(toBack),
    centre: [centre[0] + toBack[0] * d, y, centre[2] + toBack[2] * d],
    normal: [0 - toBack[0], 0, 0 - toBack[2]],
    up: [0, 1, 0],
    ...box,
    ...look,
  };
}

/**
 * The stand's glow pools on the floor this far in front of its strip (ft), and climbs the Wall this far above the
 * stand's underside, and reaches this far past the strip's ends (ft): chosen for the look, not measured.
 */
const POOL_REACH = 1.3;
const POOL_SIDE_REACH = 0.6;
const BAND_RISE = inches(6);

/**
 * The TV stand's under-glow: an amber strip hidden under the floating stand, near its back and facing
 * down, so only its glow shows: a pool on the floor in front of the Wall, and a fainter band up the foot of the Wall
 * behind. Placed from the stand Item, whichever way it faces.
 */
export function tvStandGlow(stand: Item): StripLight {
  const frame = itemFrame(stand);
  const { centre, along, toBack, width, height, depth } = frame;
  const back = depth / 2 - GLOW_SETBACK;
  const underside = centre[1] - height / 2;
  const length = width - 2 * GLOW_END_INSET;
  // The pool runs from the Wall (GLOW_SETBACK behind the strip) out to POOL_REACH in front of it.
  const mid = (POOL_REACH - GLOW_SETBACK) / 2;
  const pool: GlowCard = {
    surface: 'floor',
    centre: [centre[0] + toBack[0] * (back - mid), GLOW_LIFT, centre[2] + toBack[2] * (back - mid)],
    normal: [0, 1, 0],
    up: [0 - toBack[0], 0, 0 - toBack[2]],
    width: length + 2 * POOL_SIDE_REACH,
    height: POOL_REACH + GLOW_SETBACK,
    fade: POOL_REACH,
    solid: 'down',
  };
  const band = wallCardBehind(
    frame,
    (underside + BAND_RISE) / 2,
    { width: length + 2 * POOL_SIDE_REACH, height: underside + BAND_RISE },
    { fade: 0.5, solid: 'down', weight: 0.4, additive: true },
  );
  return {
    id: 'tv-stand-glow',
    label: 'TV stand glow',
    kind: 'strip',
    position: [
      centre[0] + toBack[0] * back,
      centre[1] - height / 2 - GLOW_DROP,
      centre[2] + toBack[2] * back,
    ],
    length,
    along,
    facing: [0, -1, 0],
    glow: [pool, band],
    colour: LOOK.accentAmber,
    intensity: TV_STAND_GLOW_INTENSITY,
    maxIntensity: TV_STAND_GLOW_INTENSITY,
    on: true,
  };
}

/**
 * The TV backlight sits this far in from the panel's edges (ft) so it stays hidden behind the panel, and
 * this far in front of the TV's back (ft): chosen for the look, not measured.
 */
const BACKLIGHT_EDGE_INSET = inches(2);
const BACKLIGHT_SETBACK = inches(0.5);
/** Its glow shows this far past the TV's edges (ft): chosen for the look, not measured. */
const BACKLIGHT_REACH = 0.6;

/**
 * How far (ft) a Wall's face is from a point, along `toward`, the direction of the Wall it points at. The north
 * Wall's face is the front of the Slat panel.
 */
function distanceToWallFace(room: Room, centre: Vec3, toward: Vec3): number {
  const wall = wallToward(toward);
  const { start, outward } = wallFrame(room, wall);
  const inset = wall === 'north' ? SLAT_PANEL.depth : 0;
  return (
    start[0] * outward[0] + start[1] * outward[1] - inset - (centre[0] * outward[0] + centre[2] * outward[1])
  );
}

/**
 * The TV's bias light: neutral white, hidden behind the panel and shining back at the Slat panel, so the wall
 * glows evenly round the TV's edges (a card on the Wall's face, which the TV hides the middle of). Placed from the TV
 * Item and the Room (for the Wall's face), whichever way the TV faces; it never lights the screen.
 */
export function tvBacklight(tv: Item, room: Room): StripLight {
  const frame = itemFrame(tv);
  const { centre, along, toBack, width, height, depth } = frame;
  const back = depth / 2 - BACKLIGHT_SETBACK;
  const panelHeight = height - TV_LEG_HEIGHT; // the feet are in the Item's box, under the panel
  const panelCentre = centre[1] - height / 2 + TV_LEG_HEIGHT + panelHeight / 2;
  // The TV is not flush with the Wall: measure its depth to the Wall's face, not to its own back.
  const halo = wallCardBehind(
    { ...frame, depth: 2 * distanceToWallFace(room, centre, toBack) },
    panelCentre,
    { width: width + 2 * BACKLIGHT_REACH, height: panelHeight + 2 * BACKLIGHT_REACH },
    { fade: BACKLIGHT_REACH, additive: true },
  );
  return {
    id: 'tv-backlight',
    label: 'TV backlight',
    kind: 'strip',
    position: [centre[0] + toBack[0] * back, panelCentre, centre[2] + toBack[2] * back],
    length: width - 2 * BACKLIGHT_EDGE_INSET,
    along,
    facing: toBack,
    glow: [halo],
    colour: LOOK.neutralWhite,
    intensity: TV_BACKLIGHT_INTENSITY,
    maxIntensity: TV_BACKLIGHT_INTENSITY,
    on: true,
  };
}

/**
 * The sofa's back glow: an amber strip hidden inside the top of the sofa's back, near the wall, aimed up and
 * into the wall behind it so only the wash on the wall and the frames shows. It runs along the sofa
 * (all of its seats), whichever way it faces.
 */
export function sofaGlow(sofa: Item): StripLight {
  const frame = itemFrame(sofa);
  const { centre, along, toBack, width, height, depth } = frame;
  const back = depth / 2 - SOFA_GLOW_SETBACK;
  const top = centre[1] + height / 2;
  const length = width - 2 * GLOW_END_INSET;
  const wash = wallCardBehind(
    frame,
    top + (SOFA_GLOW_RISE - SOFA_GLOW_UNDER) / 2,
    { width: length, height: SOFA_GLOW_RISE + SOFA_GLOW_UNDER },
    { fade: SOFA_GLOW_RISE, solid: 'down' },
  );
  return {
    id: 'sofa-glow',
    label: 'Sofa glow',
    kind: 'strip',
    position: [
      centre[0] + toBack[0] * back,
      centre[1] + height / 2 - SOFA_GLOW_DROP,
      centre[2] + toBack[2] * back,
    ],
    length,
    along,
    facing: [
      toBack[0] * Math.sin(SOFA_GLOW_LEAN),
      Math.cos(SOFA_GLOW_LEAN),
      toBack[2] * Math.sin(SOFA_GLOW_LEAN),
    ],
    glow: [wash],
    colour: LOOK.accentAmber,
    intensity: SOFA_GLOW_INTENSITY,
    maxIntensity: SOFA_GLOW_INTENSITY,
    on: true,
  };
}

/**
 * Each Beam's line sits this far in from the Beam's inner face (ft), so the bar is hidden inside the Beam and
 * only the glow spilling past it shows; and just under the ceiling. Chosen for the look, not measured.
 */
const BEAM_GLOW_SETBACK = inches(0.6);
const CEILING_GAP = inches(0.4);
/** The warm band on the ceiling reaches this far in from the Beam's inner face (ft): chosen for the look, not measured. */
const BEAM_BAND_REACH = 1;

/**
 * The Beam uplight: warm strips hidden along the top of each Beam, facing up, so a soft warm band shows on the
 * ceiling beside them. One light, one line per Beam, placed from the room's Beams. None in a Room without Beams.
 */
export function beamUplight(room: Room): StripLight | undefined {
  const { walls, depth } = room.beams;
  const lines = walls.map((wall): StripLine => {
    const frame = wallFrame(room, wall);
    const u = wallLength(room, wall) / 2;
    const w = -(depth - BEAM_GLOW_SETBACK);
    const bandWidth = depth + BEAM_BAND_REACH; // from the Wall to the band's far edge
    const length = wallLength(room, wall) - 2 * depth;
    const band: GlowCard = {
      surface: 'ceiling',
      centre: [
        frame.start[0] + frame.along[0] * u - frame.outward[0] * (bandWidth / 2),
        room.ceilingHeight - GLOW_LIFT,
        frame.start[1] + frame.along[1] * u - frame.outward[1] * (bandWidth / 2),
      ],
      normal: [0, -1, 0],
      up: [0 - frame.outward[0], 0, 0 - frame.outward[1]],
      // Its long side runs along the Beam, so the card's width (its x) is that length.
      width: length,
      height: bandWidth,
      fade: bandWidth,
      solid: 'down',
      // Added light, not a tint: tinting the shaded ceiling made the band look brown.
      additive: true,
    };
    return {
      position: [
        frame.start[0] + frame.along[0] * u + frame.outward[0] * w,
        room.ceilingHeight - CEILING_GAP,
        frame.start[1] + frame.along[1] * u + frame.outward[1] * w,
      ],
      // Stops short of each end so it never pokes through the corner Beams.
      length,
      along: [frame.along[0], 0, frame.along[1]],
      facing: [0, 1, 0],
      glow: [band],
      lightOnly: true,
    };
  });
  const [first, ...segments] = lines;
  if (!first) return undefined;
  return {
    ...first,
    segments,
    id: 'beam-uplight',
    label: 'Beam uplight',
    kind: 'strip',
    colour: LOOK.warmWhite,
    intensity: BEAM_UPLIGHT_INTENSITY,
    maxIntensity: BEAM_UPLIGHT_INTENSITY,
    on: true,
  };
}

/** A back-glow strip sits this far in front of the wall, inside its holder (the pegboard's board is only 0.058 ft thick; ft): chosen for the look, not measured. */
const BACK_GLOW_SETBACK = 0.025;
/** The back-glow's light reaches this far past the holder's edges (ft): chosen for the look, not measured. */
const BACK_GLOW_REACH = 0.4;

/**
 * An amber strip hidden inside an Item that stands against a Wall, level with its middle and as wide as it,
 * glowing backwards onto the Wall so a halo shows round the Item's edges. Nothing lights the Item's front.
 */
function backGlow(holder: Item, id: string, label: string, intensity: number): StripLight {
  const frame = itemFrame(holder);
  const { centre, along, toBack, width, height, depth } = frame;
  const back = depth / 2 - BACK_GLOW_SETBACK;
  const halo = wallCardBehind(
    frame,
    centre[1],
    { width: width + 2 * BACK_GLOW_REACH, height: height + 2 * BACK_GLOW_REACH },
    { fade: BACK_GLOW_REACH },
  );
  return {
    id,
    label,
    kind: 'strip',
    position: [centre[0] + toBack[0] * back, centre[1], centre[2] + toBack[2] * back],
    length: width,
    along,
    facing: toBack,
    glow: [halo],
    colour: LOOK.accentAmber,
    intensity,
    maxIntensity: intensity,
    on: true,
  };
}

/**
 * The window lamp: a warm white point of light inside the drum shade at the top of the floor lamp, which
 * glows round it. Placed from the lamp Item.
 */
export function windowLamp(lamp: Item, room: Room): LampLight {
  const { centre, height } = itemFrame(lamp);
  const top = centre[1] + height / 2;
  return {
    id: 'window-lamp',
    label: 'Window lamp',
    kind: 'lamp',
    position: [centre[0], centre[1] + height / 2 - FLOOR_LAMP.shadeHeight / 2, centre[2]],
    radius: lamp.size[0] / 2,
    height: FLOOR_LAMP.shadeHeight,
    glow: [lampPool(room, centre), lampWash(room, centre, top)],
    colour: LOOK.warmWhite,
    intensity: WINDOW_LAMP_INTENSITY,
    maxIntensity: WINDOW_LAMP_INTENSITY,
    on: true,
  };
}

/**
 * The lamp's pool of light on the floor reaches this far from its foot, and its wash on the nearest Wall is this
 * wide and reaches this far above the shade (ft); the wash is fainter than the pool. Chosen for the look, not measured.
 */
const LAMP_POOL_REACH = 2.5;
const LAMP_WASH_WIDTH = 4;
const LAMP_WASH_RISE = 1;
const LAMP_WASH_WEIGHT = 0.45;

/** The lamp's warm pool on the floor round its foot, cut off at the Walls. */
function lampPool(room: Room, [x, , z]: Vec3): GlowCard {
  const { minX, maxX, minZ, maxZ } = floorBounds(room);
  const [x0, x1] = [Math.max(minX, x - LAMP_POOL_REACH), Math.min(maxX, x + LAMP_POOL_REACH)];
  const [z0, z1] = [Math.max(minZ, z - LAMP_POOL_REACH), Math.min(maxZ, z + LAMP_POOL_REACH)];
  return {
    surface: 'floor',
    centre: [(x0 + x1) / 2, GLOW_LIFT, (z0 + z1) / 2],
    normal: [0, 1, 0],
    up: [0, 0, -1],
    width: x1 - x0,
    height: z1 - z0,
    fade: LAMP_POOL_REACH * 0.9,
  };
}

/** The lamp's fainter wash on the Wall nearest its foot, from the floor to a little above the shade. */
function lampWash(room: Room, [x, , z]: Vec3, top: number): GlowCard {
  const { minX, maxX, minZ, maxZ } = floorBounds(room);
  const distances: [WallId, number][] = [
    ['west', x - minX],
    ['east', maxX - x],
    ['north', z - minZ],
    ['south', maxZ - z],
  ];
  const [wall] = distances.reduce((near, next) => (next[1] < near[1] ? next : near));
  const { start, along, outward } = wallFrame(room, wall);
  const length = wallLength(room, wall);
  const width = Math.min(LAMP_WASH_WIDTH, length);
  const u = Math.min(
    length - width / 2,
    Math.max(width / 2, (x - start[0]) * along[0] + (z - start[1]) * along[1]),
  );
  const inset = GLOW_LIFT + (wall === 'north' ? SLAT_PANEL.depth : 0);
  const rise = Math.min(room.ceilingHeight, top + LAMP_WASH_RISE);
  return {
    surface: wall,
    centre: [
      start[0] + along[0] * u - outward[0] * inset,
      rise / 2,
      start[1] + along[1] * u - outward[1] * inset,
    ],
    normal: [0 - outward[0], 0, 0 - outward[1]],
    up: [0, 1, 0],
    width,
    height: rise,
    fade: width / 2,
    solid: 'down',
    weight: LAMP_WASH_WEIGHT,
  };
}

/** Every glow card a light paints: a strip's (all its lines'), a lamp's; other lights paint none. */
export function glowCards(light: Light): readonly GlowCard[] {
  if (light.kind === 'strip') return stripLines(light).flatMap((line) => line.glow ?? []);
  if (light.kind === 'lamp') return light.glow;
  return [];
}

/** The Slat wash fades out this far down the panel from the ceiling line (ft): chosen for the look, not measured. */
const SLAT_WASH_REACH = 3;

/**
 * The Slat wash: a warm strip hidden at the ceiling line inside the north Slat panel's depth, shining down
 * so the slats' ribs catch grazing light, painted as a card on the panel's face fading down from the ceiling line. Runs the panel between the Beams.
 */
export function slatWash(room: Room): StripLight {
  const { minX, maxX, minZ } = floorBounds(room);
  const length = room.width - 2 * room.beams.depth;
  const wash: GlowCard = {
    surface: 'north',
    centre: [
      (minX + maxX) / 2,
      room.ceilingHeight - SLAT_WASH_REACH / 2,
      minZ + SLAT_PANEL.depth + GLOW_LIFT,
    ],
    normal: [0, 0, 1],
    up: [0, 1, 0],
    width: length,
    height: SLAT_WASH_REACH,
    fade: SLAT_WASH_REACH,
    solid: 'up',
    additive: true,
  };
  return {
    id: 'slat-wash',
    label: 'Slat wash',
    kind: 'strip',
    position: [(minX + maxX) / 2, room.ceilingHeight - CEILING_GAP, minZ + SLAT_PANEL.depth / 4],
    length,
    along: [1, 0, 0],
    facing: [0, -1, 0],
    glow: [wash],
    lightOnly: true,
    colour: LOOK.warmWhite,
    intensity: SLAT_WASH_INTENSITY,
    maxIntensity: SLAT_WASH_INTENSITY,
    on: true,
  };
}

/** The amber glow behind the desk monitor, on the Wall behind it. Placed from the monitor Item. */
export function monitorGlow(monitor: Item): StripLight {
  return backGlow(monitor, 'monitor-glow', 'Monitor glow', MONITOR_GLOW_INTENSITY);
}

/** The amber halo round the pegboard, on the Wall behind it. Placed from the pegboard Item. */
export function pegboardHalo(pegboard: Item): StripLight {
  return backGlow(pegboard, 'pegboard-halo', 'Pegboard halo', PEGBOARD_HALO_INTENSITY);
}

function panelLight(room: Room, fitting: Fitting): PanelLight {
  const { minX, minZ } = floorBounds(room);
  const [u, v] = fitting.centre;
  return {
    id: fitting.id,
    label: 'Ceiling light',
    kind: 'panel',
    position: [minX + u, room.ceilingHeight - PANEL_DROP, minZ + v],
    size: fitting.size,
    colour: LOOK.ceilingLight,
    intensity: CEILING_LIGHT_INTENSITY,
    maxIntensity: CEILING_LIGHT_INTENSITY,
    on: true,
  };
}

/** The look's lights: one panel per ceiling light Fitting, the rim light behind the TV wall, the TV stand's glow, the TV's backlight, the desk wall's monitor glow and pegboard halo, the sofa's glow, the window lamp, the Beam uplight and the Slat wash. */
export function defaultLightRig(room: Room, items: readonly Item[]): LightRig {
  const panels = room.fittings
    .filter((fitting) => fitting.kind === 'ceiling-light')
    .map((f) => panelLight(room, f));
  const rim: RimLight = {
    id: 'rim',
    kind: 'rim',
    position: [room.width, room.ceilingHeight, -room.depth],
    colour: RIM_LIGHT_COLOUR,
    intensity: RIM_LIGHT_INTENSITY,
    maxIntensity: RIM_LIGHT_INTENSITY,
    on: true,
  };
  const stand = items.find((item) => item.type === 'tv-stand');
  const tv = items.find((item) => item.type === 'tv-55');
  const monitor = items.find((item) => item.type === 'monitor');
  const pegboard = items.find((item) => item.type === 'pegboard');
  const sofa = items.find((item) => item.type === 'sofa');
  const lamp = items.find((item) => item.type === 'floor-lamp');
  const beams = beamUplight(room);
  return [
    ...panels,
    rim,
    ...(stand ? [tvStandGlow(stand)] : []),
    ...(tv ? [tvBacklight(tv, room)] : []),
    ...(monitor ? [monitorGlow(monitor)] : []),
    ...(pegboard ? [pegboardHalo(pegboard)] : []),
    ...(sofa ? [sofaGlow(sofa)] : []),
    ...(lamp ? [windowLamp(lamp, room)] : []),
    ...(beams ? [beams] : []),
    slatWash(room),
  ];
}

/** The rig with one light changed; an unknown id leaves it as it was. */
export function updateLight(rig: LightRig, id: string, change: LightChange): LightRig {
  return rig.map((light) => (light.id === id ? { ...light, ...change } : light));
}

/** The brightness to draw: nothing while the light is off. */
export function lightIntensity(light: Light): number {
  return light.on ? light.intensity : 0;
}

/** How bright the light is as a share of its maximum (0 to 1), as the Lights panel's dimmer shows it. */
export function dimLevel(light: Light): number {
  return light.intensity / light.maxIntensity;
}

/** The change that sets the light to a share (0 to 1) of its maximum brightness. */
export function dimTo(light: Light, level: number): LightChange {
  return { intensity: light.maxIntensity * Math.min(1, Math.max(0, level)) };
}

/** One light as the Lights panel shows it. */
export interface LightRow {
  readonly id: string;
  readonly label: string;
  readonly on: boolean;
  readonly level: number;
}

/** What the Lights panel asks for on one light: switched on or off, and/or dimmed to a share (0 to 1). */
export interface LightRowEdit {
  readonly on?: boolean;
  readonly level?: number;
}

/** The panel's rows: every light that has a name, in rig order. */
export function lightRows(rig: LightRig): LightRow[] {
  return rig.flatMap((light) =>
    light.label ? [{ id: light.id, label: light.label, on: light.on, level: dimLevel(light) }] : [],
  );
}

/** The change a panel row's switch or dimmer makes to its light. */
export function lightRowChange(light: Light, { on, level }: LightRowEdit): LightChange {
  return {
    ...(on === undefined ? {} : { on }),
    ...(level === undefined ? {} : dimTo(light, level)),
  };
}
