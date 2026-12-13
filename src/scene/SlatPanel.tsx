import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { slatPanelBacking, slatPanelSlats } from '../editor';
import { type Room } from '../room';
import { LOOK } from './look';
import { MergedBoxes } from './MergedBoxesMesh';

/**
 * The black Slat panel over the TV wall: felt backing strips and the slats in front, open at the cut-outs. Each set
 * is one merged mesh (one draw call), so every slat has its own place in the baked light.
 */
export function SlatPanel({ room }: { room: Room }) {
  const slats = useMemo(() => slatPanelSlats(room).map((box) => ({ ...box, radius: 0 })), [room]);
  const backing = useMemo(() => slatPanelBacking(room).map((box) => ({ ...box, radius: 0 })), [room]);
  const materials = useMemo(
    () => ({
      slat: new MeshStandardMaterial({ color: LOOK.slat, roughness: 0.6 }),
      backing: new MeshStandardMaterial({ color: LOOK.slatBacking, roughness: 1 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      materials.slat.dispose();
      materials.backing.dispose();
    },
    [materials],
  );
  return (
    <group>
      <MergedBoxes boxes={backing} material={materials.backing} />
      <MergedBoxes boxes={slats} material={materials.slat} />
    </group>
  );
}
