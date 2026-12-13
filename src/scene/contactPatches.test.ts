import { describe, expect, it } from 'vitest';
import { type Item } from '../editor';
import { contactPatches } from './contactPatches';

const item = (overrides: Partial<Item>): Item => ({
  id: 'x',
  type: 'desk',
  position: [1, 1, 2],
  size: [4, 2, 2],
  facing: 'south',
  ...overrides,
});

describe('contactPatches', () => {
  it('gives an Item standing on the floor a patch with the size of its footprint', () => {
    const [patch] = contactPatches([item({})]);
    expect(patch).toBeDefined();
    expect(patch?.centre).toEqual([1, 2]);
    expect(patch?.size).toEqual([4, 2]);
  });

  it('turns the patch with an Item facing east or west', () => {
    const [patch] = contactPatches([item({ facing: 'east' })]);
    expect(patch?.size).toEqual([2, 4]);
  });

  it("puts the patch at the Item's underside, so an Item on the rug shadows the rug", () => {
    const [patch] = contactPatches([item({ position: [0, 0.06 + 1, 0], size: [2, 2, 2] })]);
    expect(patch?.height).toBeCloseTo(0.06);
  });

  it('leaves out Items off the floor, such as wall decor and things on the desk', () => {
    expect(contactPatches([item({ position: [0, 4, 0], size: [1, 1, 1] })])).toEqual([]);
  });

  it('leaves out the floor lamp: its footprint is its wide shade, not its small round base', () => {
    expect(
      contactPatches([item({ type: 'floor-lamp', position: [0, 2.5, 0], size: [1.25, 5, 1.25] })]),
    ).toEqual([]);
  });

  it('leaves out the rug itself', () => {
    expect(contactPatches([item({ type: 'rug', position: [0, 0.03, 0], size: [6, 0.06, 4] })])).toEqual([]);
  });
});
