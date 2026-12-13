import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM, clearHeightAtWall, floorBounds } from '../room';
import { CATALOG, inches, type ItemTypeId, SLAT_PANEL, TV_STAND } from './catalog';
import { clearOfDoorSwing, type Item, itemsIntersect } from './items';
import { standShelf, tvWallItems } from './tvWall';

const round = (n: number) => Math.round(n * 1e4) / 1e4;

function find(type: ItemTypeId): Item {
  const item = tvWallItems(ASHERS_ROOM).find((i) => i.type === type);
  if (!item) throw new Error(`no ${type} in the starter arrangement`);
  return item;
}
const stand = () => find('tv-stand');
const bottom = ({ position, size }: Item) => position[1] - size[1] / 2;
const top = ({ position, size }: Item) => position[1] + size[1] / 2;
const westEnd = ({ position, size }: Item) => position[0] - size[0] / 2;
/** The cabinet's top, where the TV and soundbar stand: a little below the stand's top. */
const cabinetTop = () => top(stand()) - TV_STAND.cabinetDrop;

describe('tvWallItems: the stand', () => {
  it('has the TV stand at its Catalog size: 8 ft wide, 1.5 ft tall, 1 ft deep', () => {
    expect(stand().size).toEqual([8, 1.5, 1]);
    expect(stand().size).toEqual(CATALOG['tv-stand'].size);
  });

  it('hangs the stand with its underside 0.5 ft and its top 2 ft above the floor', () => {
    expect(bottom(stand())).toBe(0.5);
    expect(top(stand())).toBe(2);
  });

  it('centres the stand on the TV wall with its back against the Slat panel face', () => {
    const { minZ } = floorBounds(ASHERS_ROOM);
    const { position, size } = stand();
    expect(position[0]).toBe(0);
    expect(position[2] - size[2] / 2).toBeCloseTo(minZ + SLAT_PANEL.depth);
  });
});

describe('tvWallItems: the TV', () => {
  it('uses the Fuji 55″ TV from the Catalog: 48.4 × 28.2 in panel on 2.5 in feet, 9.6 in deep', () => {
    expect(find('tv-55').size.map(round)).toEqual([4.0333, 2.5583, 0.8]);
    expect(find('tv-55').size).toEqual(CATALOG['tv-55'].size);
  });

  it('stands the TV on the cabinet top, 3 in from the stand’s west end, set back towards the Wall', () => {
    const tv = find('tv-55');
    expect(bottom(tv)).toBeCloseTo(cabinetTop());
    expect(westEnd(tv)).toBeCloseTo(westEnd(stand()) + inches(3));
    expect(tv.position[2]).toBeLessThan(stand().position[2]);
  });
});

describe('tvWallItems: the PS5 and the soundbar', () => {
  it('uses the Catalog sizes: PS5 4.1 × 15.35 × 10.2 in upright (original disc edition), soundbar 2.5 ft × 2.6 in × 4 in', () => {
    expect(find('ps5').size.map(round)).toEqual([0.3417, 1.2792, 0.85]);
    expect(find('soundbar').size.map(round)).toEqual([2.5, 0.2167, 0.3333]);
  });

  it('opens a shelf between the cabinet and the sleeve’s end panel, between its slabs', () => {
    const shelf = standShelf(stand());
    const { slab, cabinetLength } = TV_STAND;
    expect(shelf.position[0] - shelf.size[0] / 2).toBeCloseTo(westEnd(stand()) + cabinetLength);
    expect(shelf.position[0] + shelf.size[0] / 2).toBeCloseTo(westEnd(stand()) + 8 - slab);
    expect(shelf.position[1] - shelf.size[1] / 2).toBeCloseTo(bottom(stand()) + slab);
    expect(shelf.position[1] + shelf.size[1] / 2).toBeCloseTo(top(stand()) - slab);
    expect(shelf.size[2]).toBe(1);
  });

  it('stands the PS5 upright in the open shelf, centred, clear of every side', () => {
    const ps5 = find('ps5');
    const shelf = standShelf(stand());
    expect(bottom(ps5)).toBeCloseTo(shelf.position[1] - shelf.size[1] / 2);
    expect(top(ps5)).toBeLessThan(shelf.position[1] + shelf.size[1] / 2);
    expect(ps5.position[0]).toBeCloseTo(shelf.position[0]);
    expect(ps5.position[2]).toBeCloseTo(shelf.position[2]);
    expect(ps5.size[0]).toBeLessThan(shelf.size[0]);
    expect(ps5.size[2]).toBeLessThan(shelf.size[2]);
  });

  it('stands the soundbar on the cabinet in front of the TV, centred, front flush with the stand', () => {
    const bar = find('soundbar');
    const tv = find('tv-55');
    const s = stand();
    expect(bottom(bar)).toBeCloseTo(cabinetTop());
    expect(bar.position[0] + bar.size[0] / 2).toBeLessThan(westEnd(s) + TV_STAND.cabinetLength);
    expect(bar.position[0]).toBe(tv.position[0]);
    expect(bar.position[2] + bar.size[2] / 2).toBeCloseTo(s.position[2] + s.size[2] / 2);
    expect(bar.position[2]).toBeGreaterThan(tv.position[2]);
  });

  it('keeps everything on or in the stand within its footprint', () => {
    const s = stand();
    for (const item of tvWallItems(ASHERS_ROOM).filter((i) => i.type !== 'tv-stand')) {
      expect(item.position[0] - item.size[0] / 2).toBeGreaterThanOrEqual(s.position[0] - s.size[0] / 2);
      expect(item.position[0] + item.size[0] / 2).toBeLessThanOrEqual(s.position[0] + s.size[0] / 2);
      expect(item.position[2] - item.size[2] / 2).toBeGreaterThanOrEqual(s.position[2] - s.size[2] / 2);
      expect(item.position[2] + item.size[2] / 2).toBeLessThanOrEqual(s.position[2] + s.size[2] / 2 + 1e-9);
    }
  });
});

describe('tvWallItems', () => {
  const items = tvWallItems(ASHERS_ROOM);

  it('keeps every Item within the floor and below the TV wall', () => {
    const { minX, maxX, minZ, maxZ } = floorBounds(ASHERS_ROOM);
    for (const { position, size } of items) {
      expect(position[0] - size[0] / 2).toBeGreaterThanOrEqual(minX);
      expect(position[0] + size[0] / 2).toBeLessThanOrEqual(maxX);
      expect(position[2] - size[2] / 2).toBeGreaterThanOrEqual(minZ);
      expect(position[2] + size[2] / 2).toBeLessThanOrEqual(maxZ);
      expect(position[1] - size[1] / 2).toBeGreaterThanOrEqual(0);
      expect(position[1] + size[1] / 2).toBeLessThanOrEqual(clearHeightAtWall(ASHERS_ROOM, 'north'));
    }
  });

  it('stands every Item off the Slat panel face', () => {
    const { minZ } = floorBounds(ASHERS_ROOM);
    for (const { position, size } of items) {
      expect(position[2] - size[2] / 2).toBeGreaterThanOrEqual(minZ + SLAT_PANEL.depth - 1e-9);
    }
  });

  it('has no two Items intersecting', () => {
    for (const a of items) for (const b of items) if (a !== b) expect(itemsIntersect(a, b)).toBe(false);
  });

  it('keeps every Item out of the Door swing', () => {
    for (const item of items) expect(clearOfDoorSwing(ASHERS_ROOM, item)).toBe(true);
  });
});
