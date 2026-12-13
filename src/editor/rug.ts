import { floorBounds, type Room } from '../room';
import { CATALOG } from './catalog';
import { type Item } from './items';
import { tvStandFront } from './tvWall';

/** The rug's north–south centre is midway between the TV stand's front and a line this far off the south wall (feet). */
const RUG_SOUTH_LINE = 3;

/**
 * The dark rug: its east edge level with the desk's front so the gaming chair stands on it, centred
 * north–south between the TV stand's front and a line 3 ft off the south wall (docs/specs/desk-and-sofa.md).
 */
export function rugItems(room: Room): Item[] {
  const { maxX, maxZ } = floorBounds(room);
  const [width, height] = CATALOG.rug.size;
  const deskFront = maxX - CATALOG.desk.size[2];
  return [
    {
      id: 'rug',
      type: 'rug',
      position: [deskFront - width / 2, height / 2, (tvStandFront(room) + maxZ - RUG_SOUTH_LINE) / 2],
      size: CATALOG.rug.size,
      facing: 'north',
    },
  ];
}
