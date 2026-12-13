import { describe, expect, it } from 'vitest';
import { ASHERS_ROOM, floorBounds } from '../room';
import { CATALOG } from './catalog';
import { itemBox, type Item } from './items';
import { sofaItems } from './sofa';

const edges = (item: Item) => {
  const { position, size } = itemBox(item);
  return {
    west: position[0] - size[0] / 2,
    east: position[0] + size[0] / 2,
    south: position[2] + size[2] / 2,
    bottom: position[1] - size[1] / 2,
    top: position[1] + size[1] / 2,
  };
};

const opening = (id: string) => {
  const found = ASHERS_ROOM.openings.find((o) => o.id === id);
  if (!found) throw new Error(`no ${id}`);
  return found;
};

describe('sofaItems', () => {
  const items = sofaItems(ASHERS_ROOM);
  const sofa = () => {
    const [only] = items;
    if (!only || items.length !== 1) throw new Error('expected exactly one sofa');
    return only;
  };

  it('is one sofa of three 1.9 ft seats: 5.7 ft wide, 2½ ft high, 3 ft deep', () => {
    expect(sofa().type).toBe('sofa');
    expect(sofa().size).toEqual(CATALOG.sofa.size);
    expect(CATALOG.sofa.size[0]).toBeCloseTo(3 * 1.9);
    expect(CATALOG.sofa.size.slice(1)).toEqual([2.5, 3]);
  });

  it('stands on the floor against the south wall, facing north towards the TV', () => {
    expect(sofa().facing).toBe('north');
    expect(edges(sofa()).bottom).toBe(0);
    expect(edges(sofa()).south).toBe(floorBounds(ASHERS_ROOM).maxZ);
  });

  it('starts in the window corner and ends west of the doorway', () => {
    const { minX, maxX } = floorBounds(ASHERS_ROOM);
    expect(edges(sofa()).west).toBe(minX);
    expect(edges(sofa()).east).toBeLessThan(maxX - opening('doorway').width);
  });

  it('stays below the window sill', () => {
    expect(edges(sofa()).top).toBeLessThan(opening('window').sill);
  });
});
