import { floorBounds, type Room } from '../room';
import { CATALOG, inches } from './catalog';
import { type Item } from './items';
import { sofaItems } from './sofa';

/** The lamp stands this far off the window wall and this far north of the sofa's end (feet): chosen for the look, not measured. */
const LAMP_FROM_WALL = inches(4);
const LAMP_FROM_SOFA = inches(6);

/**
 * The floor lamp in the window corner: on the floor beside the sofa's west end, in front of the window
 * and clear of the sofa and the walls (docs/specs/lighting-preview.md).
 */
export function lampItems(room: Room): Item[] {
  const { minX } = floorBounds(room);
  const sofa = sofaItems(room)[0];
  if (!sofa) throw new Error('the sofa is missing from the starter arrangement');
  const [width, height, depth] = CATALOG['floor-lamp'].size;
  const sofaNorthEdge = sofa.position[2] - sofa.size[2] / 2;
  return [
    {
      id: 'floor-lamp',
      type: 'floor-lamp',
      position: [minX + LAMP_FROM_WALL + width / 2, height / 2, sofaNorthEdge - LAMP_FROM_SOFA - depth / 2],
      size: CATALOG['floor-lamp'].size,
      facing: 'east',
    },
  ];
}
