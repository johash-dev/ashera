/**
 * Public API of the editor module (Phase 2): the Catalog, the starter arrangement (TV wall, desk) and
 * the Slat panel, and the rules Items obey (inside the Room, no overlaps, Door swing and air conditioner clear), as pure logic.
 */
export { CATALOG, inches, SLAT_PANEL, TV_LEG_HEIGHT, TV_STAND_DOORS } from './catalog';
export { slatPanelBacking, slatPanelSlats } from './slatPanel';
export type { PanelBox } from './slatPanel';
export type { ItemType, ItemTypeId, Size } from './catalog';
export { starterArrangement } from './arrangement';
export { clearOfAirConditioner, clearOfDoorSwing, itemBox, itemsIntersect } from './items';
export type { Facing, Item, ItemBox } from './items';
export { sofaFromSearch, SOFA_CHOICES } from './sofa';
export type { SofaChoice } from './sofa';
export { tvSizeFromSearch, tvWallItems } from './tvWall';
export type { TvSize } from './tvWall';
