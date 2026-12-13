import { type Room } from '../room';
import { deskItems } from './desk';
import { lampItems } from './lamp';
import { type Item } from './items';
import { rugItems } from './rug';
import { sofaItems } from './sofa';
import { tvWallItems } from './tvWall';
import { wallDecorItems } from './wallDecor';

/** The starter arrangement: every fixed Item in the Room, placed from the Room and the Catalog. */
export function starterArrangement(room: Room): Item[] {
  return [
    ...tvWallItems(room),
    ...deskItems(room),
    ...sofaItems(room),
    ...lampItems(room),
    ...rugItems(room),
    ...wallDecorItems(room),
  ];
}
