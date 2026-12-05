import { useEffect, useMemo } from 'react';
import { BufferAttribute, BufferGeometry, DoubleSide, MeshBasicMaterial } from 'three';
import { type Item } from '../editor';
import { contactPatches } from './contactPatches';
import { CONTACT_SHADOW_MARGIN, CONTACT_SHADOW_OPACITY } from './look';

/** Lifts a patch just off the surface under it so it does not z-fight with it. */
const PATCH_LIFT = 0.015;
/** Corner vertices per patch: the footprint rectangle (opaque) inside a rectangle one margin larger (clear). */
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const;

/** Per patch: a dark footprint quad and a ring round it that fades to clear, so the shadow edge is soft. */
function patchGeometry(items: readonly Item[]): BufferGeometry {
  const patches = contactPatches(items);
  const positions = new Float32Array(patches.length * 8 * 3);
  const colours = new Float32Array(patches.length * 8 * 4);
  const indices: number[] = [];
  patches.forEach(({ centre: [x, z], size: [width, depth], height }, i) => {
    const y = height + PATCH_LIFT;
    CORNERS.forEach(([sx, sz], corner) => {
      const inner = (i * 8 + corner) * 3;
      positions.set([x + (sx * width) / 2, y, z + (sz * depth) / 2], inner);
      const outer = (i * 8 + 4 + corner) * 3;
      positions.set(
        [x + sx * (width / 2 + CONTACT_SHADOW_MARGIN), y, z + sz * (depth / 2 + CONTACT_SHADOW_MARGIN)],
        outer,
      );
      colours.set([0, 0, 0, 1], (i * 8 + corner) * 4);
      colours.set([0, 0, 0, 0], (i * 8 + 4 + corner) * 4);
    });
    const v = i * 8;
    indices.push(v, v + 2, v + 1, v, v + 3, v + 2);
    for (let c = 0; c < 4; c++) {
      const next = (c + 1) % 4;
      indices.push(v + c, v + next, v + 4 + next, v + c, v + 4 + next, v + 4 + c);
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colours, 4));
  geometry.setIndex(indices);
  return geometry;
}

/** Soft dark patches on the floor under the Items, drawn as one mesh. */
export function ContactShadows({ items }: { items: readonly Item[] }) {
  const geometry = useMemo(() => patchGeometry(items), [items]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        vertexColors: true,
        side: DoubleSide,
        transparent: true,
        opacity: CONTACT_SHADOW_OPACITY,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return <mesh geometry={geometry} material={material} renderOrder={1} />;
}
