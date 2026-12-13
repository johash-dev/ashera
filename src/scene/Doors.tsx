import { Line } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { MeshStandardMaterial } from 'three';
import { doorSwing, type Room } from '../room';
import { LOOK } from './look';
import { MergedBoxes } from './MergedBoxesMesh';
import { doorHandleBox, doorLeafBox } from './roomBoxes';

const SWING_COLOR = '#8a8fb0';
/** Lifts the swing arc just off the floor so it does not z-fight with it. */
const ARC_LIFT = 0.01;

/**
 * Each Door as a leaf fixed open 90° against the neighbouring Wall, with its swing arc on the floor.
 * Drawn outside the Wall groups on purpose: Cutaway does not hide the leaf, so the clearance it
 * needs stays visible from outside even when its Wall is hidden. The leaf is also drawn through
 * the Skirting (see docs/log.md).
 */
export function Doors({ room }: { room: Room }) {
  const leafMaterial = useMemo(() => new MeshStandardMaterial({ color: LOOK.doorWood, roughness: 0.6 }), []);
  const handleMaterial = useMemo(
    () => new MeshStandardMaterial({ color: LOOK.doorHandle, metalness: 0.6, roughness: 0.4 }),
    [],
  );
  // Built once per Room: a new handle geometry on every render would lose its place in the baked light.
  const handles = useMemo(() => room.doors.map((door) => [doorHandleBox(room, door)]), [room]);
  useEffect(
    () => () => {
      leafMaterial.dispose();
      handleMaterial.dispose();
    },
    [leafMaterial, handleMaterial],
  );

  return (
    <>
      {room.doors.map((door, i) => {
        const leaf = doorLeafBox(room, door);
        const arc = doorSwing(room, door).arc.map(([x, z]): [number, number, number] => [x, ARC_LIFT, z]);
        return (
          <group key={door.id}>
            <mesh position={[...leaf.position]} material={leafMaterial}>
              <boxGeometry args={[...leaf.size]} />
            </mesh>
            <MergedBoxes boxes={handles[i] ?? []} material={handleMaterial} />
            <Line points={arc} color={SWING_COLOR} transparent opacity={0.4} lineWidth={1} />
          </group>
        );
      })}
    </>
  );
}
