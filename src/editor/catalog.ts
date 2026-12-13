/** Width (along the Wall it backs onto), height, depth — in feet. */
export type Size = readonly [number, number, number];

export type ItemTypeId =
  | 'tv-stand'
  | 'tv-55'
  | 'tv-65'
  | 'ps5'
  | 'soundbar'
  | 'desk'
  | 'monitor'
  | 'pc-tower'
  | 'keyboard'
  | 'mouse'
  | 'gaming-chair'
  | 'sofa-compact'
  | 'sofa-l-long'
  | 'sofa-l-short'
  | 'rug'
  | 'pegboard'
  | 'headphones'
  | 'shelf'
  | 'frame';

/** An Item type Asher can place: its name and real size. */
export interface ItemType {
  readonly id: ItemTypeId;
  readonly name: string;
  readonly size: Size;
  /** True while the size is a typical one, until the owner names a product model. */
  readonly placeholder: boolean;
}

/** Inches to feet, for sizes quoted in inches. */
export const inches = (n: number) => n / 12;

/** How tall a TV's legs are, under the panel. */
export const TV_LEG_HEIGHT = inches(3);

/** Every Item type, by id. Item sizes live only here (docs/specs/tv-wall.md). */
export const CATALOG: Readonly<Record<ItemTypeId, ItemType>> = {
  'tv-stand': {
    id: 'tv-stand',
    name: 'TV stand',
    size: [8, 1.5, 1], // owner's sketch
    placeholder: false,
  },
  'tv-55': {
    id: 'tv-55',
    name: '55″ TV',
    size: [inches(48.4), inches(27.9) + TV_LEG_HEIGHT, inches(2)], // typical 55″ panel
    placeholder: true,
  },
  'tv-65': {
    id: 'tv-65',
    name: '65″ TV',
    size: [inches(57), inches(32.7) + TV_LEG_HEIGHT, inches(2)], // typical 65″ panel
    placeholder: true,
  },
  ps5: {
    id: 'ps5',
    name: 'PS5',
    size: [inches(3.8), inches(14.1), inches(8.5)], // PS5 slim, standing upright
    placeholder: true,
  },
  soundbar: {
    id: 'soundbar',
    name: 'Soundbar',
    size: [2.5, inches(2.6), inches(4)], // typical
    placeholder: true,
  },
  desk: {
    id: 'desk',
    name: 'Computer desk',
    size: [4, inches(30), 2], // owner: 4 × 2 ft; typical 30 in height until measured
    placeholder: true,
  },
  monitor: {
    id: 'monitor',
    name: 'Monitor 27″',
    size: [inches(24.1), inches(20), inches(8)], // typical 27″ panel on its stand
    placeholder: true,
  },
  'pc-tower': {
    id: 'pc-tower',
    name: 'PC tower',
    size: [inches(8.5), inches(18), inches(17)], // typical mid-size tower
    placeholder: true,
  },
  keyboard: {
    id: 'keyboard',
    name: 'Keyboard',
    size: [inches(17.5), inches(1.5), inches(5.5)], // typical full-size
    placeholder: true,
  },
  mouse: {
    id: 'mouse',
    name: 'Mouse',
    size: [inches(2.5), inches(1.5), inches(4.7)], // typical
    placeholder: true,
  },
  'gaming-chair': {
    id: 'gaming-chair',
    name: 'Gaming chair',
    size: [inches(27), inches(50), inches(27)], // typical
    placeholder: true,
  },
  'sofa-compact': {
    id: 'sofa-compact',
    name: 'Compact sofa',
    size: [5.5, 2.5, 3], // agreed in the grill: low back, slim arms, typical 2–3 seater
    placeholder: true,
  },
  'sofa-l-long': {
    id: 'sofa-l-long',
    name: 'L-shaped sofa, long side',
    size: [5.5, 2.5, 3], // agreed in the grill
    placeholder: true,
  },
  'sofa-l-short': {
    id: 'sofa-l-short',
    name: 'L-shaped sofa, short side',
    size: [2, 2.5, 3], // 2 ft along the window wall past the long side's 3 ft depth: 5 ft overall
    placeholder: true,
  },
  rug: {
    id: 'rug',
    name: 'Rug',
    size: [5, inches(0.5), 3.5], // agreed in the grill: dark, typical
    placeholder: true,
  },
  pegboard: {
    id: 'pegboard',
    name: 'Pegboard',
    size: [4, 2, inches(1)], // agreed in the grill: black, typical
    placeholder: true,
  },
  headphones: {
    id: 'headphones',
    name: 'Headphones',
    size: [inches(7), inches(8), inches(3.5)], // typical, hung on a hook
    placeholder: true,
  },
  shelf: {
    id: 'shelf',
    name: 'Pegboard shelf',
    size: [1, inches(1), inches(4)], // typical small shelf
    placeholder: true,
  },
  frame: {
    id: 'frame',
    name: 'Picture frame',
    size: [1, 1.5, inches(1)], // agreed in the grill: black, portrait, typical
    placeholder: true,
  },
};

/**
 * The TV stand's design (Asher's bought console, docs/specs/tv-console.md): a near-black cabinet from
 * the west end with flat fronts, and a grey sleeve at the east end — a top slab a little above the
 * cabinet's top, an end panel and a bottom slab running under the cabinet — leaving an open shelf.
 * Lengths are measured from the stand's west end; proportions estimated from the owner's photo.
 */
export const TV_STAND = {
  fronts: 3,
  cabinetLength: 5.8,
  /** How far the cabinet's top sits below the stand's top (the sleeve's top). */
  cabinetDrop: inches(1.25),
  /** Thickness of the sleeve's top slab, end panel and bottom slab. */
  slab: inches(1),
  /** Lengths of the sleeve's top and bottom slabs, from the east end. */
  sleeveTopLength: 3.5,
  sleeveBottomLength: 5.6,
  placeholder: true,
} as const;

/** The Slat panel over the TV wall: a felt backing with vertical slats in front (typical acoustic panel). */
export const SLAT_PANEL = {
  slatWidth: inches(1),
  gap: inches(0.5),
  /** Overall depth, backing and slats together. */
  depth: inches(0.75),
  /** Depth of the felt backing; the slats make up the rest. */
  backingDepth: inches(0.25),
  /** Clearance left around each Fitting plate by its cut-out. */
  cutoutMargin: inches(0.5),
  placeholder: true,
} as const;
