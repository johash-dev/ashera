import { type Item, itemBox } from '../editor';

/** An Item whose underside is higher than this (feet) is not standing on the floor or the rug. */
const MAX_UNDERSIDE = 0.2;

/** A soft dark patch under an Item: the centre (x, z) and footprint size west–east × north–south, and the height it lies at (feet). */
export interface ContactPatch {
  readonly centre: readonly [number, number];
  readonly size: readonly [number, number];
  readonly height: number;
}

/**
 * Soft patches under every Item that stands on the floor or the rug. They come from the Items' footprints alone (not the floor lamp's: its footprint is its wide shade, high above a small round base), never
 * from a light, so they are not baked light.
 */
export function contactPatches(items: readonly Item[]): ContactPatch[] {
  return items
    .filter((item) => item.type !== 'rug' && item.type !== 'floor-lamp')
    .flatMap((item) => {
      const { position, size } = itemBox(item);
      const underside = position[1] - size[1] / 2;
      if (underside > MAX_UNDERSIDE) return [];
      return [
        {
          centre: [position[0], position[2]],
          size: [size[0], size[2]],
          height: underside,
        },
      ];
    });
}
