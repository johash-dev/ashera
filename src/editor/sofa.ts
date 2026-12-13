import { floorBounds, type Room } from '../room';
import { CATALOG } from './catalog';
import { type Item } from './items';

/**
 * The bouclé sofa: its back against the south wall, west end in the window corner, facing north
 * towards the TV (docs/specs/boucle-sofa.md).
 */
export function sofaItems(room: Room): Item[] {
  const { minX, maxZ } = floorBounds(room);
  const [width, height, depth] = CATALOG.sofa.size;
  return [
    {
      id: 'sofa',
      type: 'sofa',
      position: [minX + width / 2, height / 2, maxZ - depth / 2],
      size: CATALOG.sofa.size,
      facing: 'north',
    },
  ];
}
