/** The look: every colour in the scene. A light room (white walls and floor, grey east Wall) with dark furniture and one restrained accent. */
export const LOOK = {
  background: '#0b0b10',
  wall: '#f2f2f4',
  /** The east (PC) Wall, mid grey. */
  wallGrey: '#8a8d94',
  /** Dark wood skirting, as in the photos. */
  skirting: '#3a2616',
  floor: '#e6e8ec',
  fitting: '#8a8fb0',
  windowFrame: '#5c6080',
  windowGlass: '#9db4d8',
  /** Dull metal of the Door handle. */
  doorHandle: '#6d7080',
  /** Brown wood of the Door leaf, as in docs/reference/photos. */
  doorWood: '#7a4a28',
  /** The floating TV stand (Asher's console): near-black cabinet, its fronts a shade lighter so the seams show, mid-grey sleeve at the east end. */
  standBody: '#101016',
  standFront: '#1c1d26',
  standSleeve: '#5a5d66',
  /** The TV: full black, a black glossy screen inside a black edge (no glow). */
  tvScreen: '#050508',
  tvEdge: '#050508',
  /** Soundbar: near-black body, its front grille a shade lighter. */
  soundbarBody: '#0e0e13',
  soundbarGrille: '#30323f',
  /** Computer desk: full black (near-black top, black legs). */
  deskTop: '#0d0d10',
  deskLeg: '#08080b',
  /** Desk setup: near-black PC gear (monitor, tower, keyboard, mouse) with lighter fronts and keys; */
  deviceBody: '#121218',
  deviceTrim: '#2a2c3a',
  /** Gaming chair: full black leather, a shade above the black desk so its shapes read in the dim light. */
  chairLeather: '#17171b',
  /** PC tower's dark glass side panel. */
  deviceGlass: '#07080d',
  /** Sofa: near-black bouclé, a shade above the black desk so its rolls read in the dim light. */
  sofa: '#1d1d21',
  /** Rug: dark, with a faint violet cast, a shade lighter than the floor so its edge reads. */
  rug: '#2a2840',
  /** The rug's darker border and the dim accent line round it. */
  rugBorder: '#1e1d30',
  rugLine: '#3b3070',
  /** Pegboard: a black board that stands out against the lighter wall tiles. */
  pegboard: '#15161d',
  /** The pegboard's frame, a shade lighter than its board, and the mat inside each picture frame. */
  pegboardRim: '#262731',
  frameMat: '#23243a',
  /** Picture frames: black frames around dark art, with a faint accent line so they read. */
  frame: '#0c0c11',
  frameArt: '#1c1d2a',
  frameLine: '#5a4aa8',
  /** Slat panel: black slats a shade lighter than the felt behind them, so the ribs read. */
  slat: '#17181f',
  slatBacking: '#050507',
  /** Soft white of the ceiling panel light and the light it casts. */
  ceilingLight: '#fff0dc',
  /** Faint grey grout between the floor tiles. */
  tileLine: '#8a8d94',
  /** The one accent colour, shared with the Header (--accent in styles.css): small glowing details. */
  accent: '#7c5cff',
  /** The warm amber (about 2000 K) of the planned LED strips (docs/specs/lighting-preview.md). */
  accentAmber: '#ffa040',
  /** Neutral white (6500 K): the TV's backlight. */
  neutralWhite: '#f2f4ff',
  /** Warm white (2700 K): the window lamp, the Beam uplight and the Slat wash. */
  warmWhite: '#ffb46b',
  /** The floor lamp's shade fabric when the lamp is off: off-white linen. */
  lampShade: '#d9d3c6',
} as const;

/** Opacity of the floor-tile joints; faint on purpose. */
export const TILE_LINE_OPACITY = 0.18;
/** How see-through the window pane is. */
export const WINDOW_GLASS_OPACITY = 0.3;
/** How strongly the TV's edge glows: not at all, the TV is full black. */
export const TV_EDGE_GLOW = 0;
/** How strongly small accent lights (tower strip, monitor light, mouse wheel) glow. */
export const ACCENT_GLOW = 1.5;
/** How strongly the ceiling panel glows. */
export const CEILING_LIGHT_GLOW = 2.5;
/** Brightness of the soft light cast from each ceiling light panel. */
export const CEILING_LIGHT_INTENSITY = 30;
/** How much the floor dims against the Walls (0 to 1), and how far from a Wall (ft) the dimming reaches. */
export const FLOOR_SHADE_DEPTH = 0.3;
export const FLOOR_SHADE_RANGE = 2;
/** Brightness of the amber glow under the TV stand: chosen for the look, not measured. */
export const TV_STAND_GLOW_INTENSITY = 20;
/** Brightness of the neutral white glow behind the TV. */
export const TV_BACKLIGHT_INTENSITY = 20;
/** Brightness of the amber glow behind the monitor and round the pegboard: chosen for the look, not measured. */
export const MONITOR_GLOW_INTENSITY = 2.5;
export const PEGBOARD_HALO_INTENSITY = 2.5;
/** Brightness of the amber glow behind the sofa and of the window lamp: chosen for the look, not measured. */
export const SOFA_GLOW_INTENSITY = 30;
export const WINDOW_LAMP_INTENSITY = 10;
/** Brightness of the warm Beam uplight and Slat wash: chosen for the look, not measured. */
export const BEAM_UPLIGHT_INTENSITY = 12;
export const SLAT_WASH_INTENSITY = 15;
/** A faint cool light from behind the TV wall, so dark furniture catches a rim against the dark Slat panel. */
export const RIM_LIGHT_COLOUR = '#a8b2ff';
export const RIM_LIGHT_INTENSITY = 1.1;
/** Faint fill so the shadowed side of the Room never goes fully black. */
export const AMBIENT_INTENSITY = 0.25;
/** Strength of the code-made light-card environment that gives the TV, glass and floor something soft to reflect. */
export const ENVIRONMENT_INTENSITY = 0.35;
export const KEY_LIGHT_INTENSITY = 0.15;
/** How far a soft contact shadow reaches past an Item's footprint (ft), and how dark it is at its centre (0 to 1). */
export const CONTACT_SHADOW_MARGIN = 0.4;
export const CONTACT_SHADOW_OPACITY = 0.8;
/** Size (pixels) and blur of the key light's one shadow map. */
export const SHADOW_MAP_SIZE = 1024;
export const SHADOW_SOFTNESS = 4;
