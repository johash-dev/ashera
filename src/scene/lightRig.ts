import { FLOOR_LAMP, frontDirection, inches, type Item, itemBox, SLAT_PANEL, TV_LEG_HEIGHT } from '../editor';
import { type Fitting, floorBounds, type Room, wallFrame, wallLength } from '../room';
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

/** What a light can be told to do: its colour, brightness and on/off are all live. */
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

/** One line of an LED strip: centred on `position`, running along `along`, its glow facing `facing`. */
export interface StripLine {
  readonly position: Vec3;
  /** Feet, along `along`. */
  readonly length: number;
  /** The way the strip runs (a unit vector, square to `facing`). */
  readonly along: Vec3;
  /** The way the glow points (a unit vector). */
  readonly facing: Vec3;
  /** How wide the glow it casts is across the strip (ft); a thin default when left out. */
  readonly spread?: number;
  /**
   * For a strip hidden behind something against a Wall: how far (ft) a soft glow on the Wall reaches past the
   * strip's ends, fading out. The glow is as wide across as `spread`. A bare strip casts no such glow.
   */
  readonly halo?: number;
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

/**
 * The TV stand's under-glow: an amber strip hidden under the floating stand, near its back and facing
 * down, so only its glow shows on the floor and the Slat panel. Placed from the stand Item, whichever way it faces.
 */
export function tvStandGlow(stand: Item): StripLight {
  const { centre, along, toBack, width, height, depth } = itemFrame(stand);
  const back = depth / 2 - GLOW_SETBACK;
  return {
    id: 'tv-stand-glow',
    label: 'TV stand glow',
    kind: 'strip',
    position: [
      centre[0] + toBack[0] * back,
      centre[1] - height / 2 - GLOW_DROP,
      centre[2] + toBack[2] * back,
    ],
    length: width - 2 * GLOW_END_INSET,
    along,
    facing: [0, -1, 0],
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

/**
 * The TV's bias light: neutral white, hidden behind the panel and shining back at the Slat panel, so the wall
 * glows evenly round the TV's edges. Placed from the TV Item, whichever way it faces; it never lights the screen.
 */
export function tvBacklight(tv: Item): StripLight {
  const { centre, along, toBack, width, height, depth } = itemFrame(tv);
  const back = depth / 2 - BACKLIGHT_SETBACK;
  const panelHeight = height - TV_LEG_HEIGHT; // the feet are in the Item's box, under the panel
  return {
    id: 'tv-backlight',
    label: 'TV backlight',
    kind: 'strip',
    position: [
      centre[0] + toBack[0] * back,
      centre[1] - height / 2 + TV_LEG_HEIGHT + panelHeight / 2,
      centre[2] + toBack[2] * back,
    ],
    length: width - 2 * BACKLIGHT_EDGE_INSET,
    spread: panelHeight - 2 * BACKLIGHT_EDGE_INSET,
    along,
    facing: toBack,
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
  const { centre, along, toBack, width, height, depth } = itemFrame(sofa);
  const back = depth / 2 - SOFA_GLOW_SETBACK;
  return {
    id: 'sofa-glow',
    label: 'Sofa glow',
    kind: 'strip',
    position: [
      centre[0] + toBack[0] * back,
      centre[1] + height / 2 - SOFA_GLOW_DROP,
      centre[2] + toBack[2] * back,
    ],
    length: width - 2 * GLOW_END_INSET,
    along,
    facing: [
      toBack[0] * Math.sin(SOFA_GLOW_LEAN),
      Math.cos(SOFA_GLOW_LEAN),
      toBack[2] * Math.sin(SOFA_GLOW_LEAN),
    ],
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
    return {
      position: [
        frame.start[0] + frame.along[0] * u + frame.outward[0] * w,
        room.ceilingHeight - CEILING_GAP,
        frame.start[1] + frame.along[1] * u + frame.outward[1] * w,
      ],
      // Stops short of each end so it never pokes through the corner Beams.
      length: wallLength(room, wall) - 2 * depth,
      along: [frame.along[0], 0, frame.along[1]],
      facing: [0, 1, 0],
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
  const { centre, along, toBack, width, height, depth } = itemFrame(holder);
  const back = depth / 2 - BACK_GLOW_SETBACK;
  return {
    id,
    label,
    kind: 'strip',
    position: [centre[0] + toBack[0] * back, centre[1], centre[2] + toBack[2] * back],
    length: width,
    spread: height + 2 * BACK_GLOW_REACH,
    halo: BACK_GLOW_REACH,
    along,
    facing: toBack,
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
export function windowLamp(lamp: Item): LampLight {
  const { centre, height } = itemFrame(lamp);
  return {
    id: 'window-lamp',
    label: 'Window lamp',
    kind: 'lamp',
    position: [centre[0], centre[1] + height / 2 - FLOOR_LAMP.shadeHeight / 2, centre[2]],
    radius: lamp.size[0] / 2,
    height: FLOOR_LAMP.shadeHeight,
    colour: LOOK.warmWhite,
    intensity: WINDOW_LAMP_INTENSITY,
    maxIntensity: WINDOW_LAMP_INTENSITY,
    on: true,
  };
}

/**
 * The Slat wash: a warm strip hidden at the ceiling line inside the north Slat panel's depth, shining down
 * so the slats' ribs catch grazing light. Runs the panel between the Beams.
 */
export function slatWash(room: Room): StripLight {
  const { minX, maxX, minZ } = floorBounds(room);
  return {
    id: 'slat-wash',
    label: 'Slat wash',
    kind: 'strip',
    position: [(minX + maxX) / 2, room.ceilingHeight - CEILING_GAP, minZ + SLAT_PANEL.depth / 4],
    length: room.width - 2 * room.beams.depth,
    along: [1, 0, 0],
    facing: [0, -1, 0],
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

/** The look's lights: one panel per ceiling light Fitting, the rim light behind the TV wall, the TV stand's glow, the TV's backlight, the desk wall's monitor glow and pegboard halo, the sofa's glow and the window lamp. */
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
    ...(tv ? [tvBacklight(tv)] : []),
    ...(monitor ? [monitorGlow(monitor)] : []),
    ...(pegboard ? [pegboardHalo(pegboard)] : []),
    ...(sofa ? [sofaGlow(sofa)] : []),
    ...(lamp ? [windowLamp(lamp)] : []),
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
