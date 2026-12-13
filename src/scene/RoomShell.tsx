import { addAfterEffect, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import { type Group, MeshStandardMaterial, Vector3 } from 'three';
import { type Fitting, floorTileLines, type Room, type WallId, WALLS } from '../room';
import { hiddenSurfaces } from './cutaway';
import { Doors } from './Doors';
import { shadedFloorGeometry } from './floorShade';
import { fittingPlate } from './fittingPlates';
import { ACCENT_GLOW, CEILING_LIGHT_GLOW, LOOK, TILE_LINE_OPACITY, WINDOW_GLASS_OPACITY } from './look';
import { type Light, lightIntensity } from './lightRig';
import { MergedBoxes } from './MergedBoxesMesh';
import { type DrawnBox } from './mergedBoxes';
import {
  airConditionerBoxes,
  beamBox,
  doorFrameBoxes,
  skirtingBoxes,
  skirtingCapBoxes,
  wallBoxes,
  wallColour,
  windowBoxes,
} from './roomBoxes';
import { useShadowFlags } from './useShadowFlags';
import { reportDrawCalls, reportFittingsDrawn, reportHiddenSurfaces } from './testHandle';

/** Lifts the floor-tile joints just off the floor so they do not z-fight with it. */
const TILE_LINE_LIFT = 0.01;
/** Object name of every Fitting plate, so the test handle can count what is drawn. */
const FITTING_PLATE = 'fitting-plate';

type ShellMaterials = Record<
  | 'wall'
  | 'wallGrey'
  | 'skirting'
  | 'windowFrame'
  | 'windowGlass'
  | 'acBody'
  | 'acPanel'
  | 'acOutlet'
  | 'acLight',
  MeshStandardMaterial
>;

/** The air conditioner, one mesh per material; drawn with its Wall so Cutaway hides it too. */
function AirConditionerMeshes({ room, materials }: { room: Room; materials: ShellMaterials }) {
  const parts = useMemo(() => airConditionerBoxes(room), [room]);
  const body = useMemo(() => [parts.body], [parts]);
  const panel = useMemo(() => [parts.panel], [parts]);
  const outlet = useMemo(() => [parts.outlet], [parts]);
  const light = useMemo(() => [parts.light], [parts]);
  return (
    <>
      <MergedBoxes boxes={body} material={materials.acBody} />
      <MergedBoxes boxes={panel} material={materials.acPanel} />
      <MergedBoxes boxes={outlet} material={materials.acOutlet} />
      <MergedBoxes boxes={light} material={materials.acLight} />
    </>
  );
}

/**
 * One Wall's solid parts, merged per material (a few draw calls instead of one per piece). Wall pieces stay sharp so
 * the seams around an Opening do not show; skirting, Beam and window frames get the soft edge.
 */
function WallMeshes({ room, wall, materials }: { room: Room; wall: WallId; materials: ShellMaterials }) {
  const pieces = useMemo(
    () => wallBoxes(room, wall).map((box): DrawnBox => ({ ...box, radius: 0 })),
    [room, wall],
  );
  const skirting = useMemo(
    () => [...skirtingBoxes(room, wall), ...skirtingCapBoxes(room, wall)],
    [room, wall],
  );
  const doorTrim = useMemo(
    () =>
      room.openings
        .filter((opening) => opening.wall === wall && opening.kind === 'doorway')
        .flatMap((opening) => doorFrameBoxes(room, opening)),
    [room, wall],
  );
  const beam = useMemo(() => (room.beams.walls.includes(wall) ? [beamBox(room, wall)] : []), [room, wall]);
  const windows = useMemo(
    () =>
      room.openings
        .filter((opening) => opening.wall === wall && opening.kind === 'window')
        .map((opening) => windowBoxes(room, opening)),
    [room, wall],
  );
  const frames = useMemo(
    () => windows.flatMap(({ frame, mullions, sill }) => [...frame, ...mullions, sill]),
    [windows],
  );
  const glass = useMemo(() => windows.map((window) => window.glass), [windows]);
  return (
    <>
      <MergedBoxes boxes={pieces} material={materials[wallColour(wall)]} />
      <MergedBoxes boxes={skirting} material={materials.skirting} />
      {doorTrim.length > 0 && <MergedBoxes boxes={doorTrim} material={materials.skirting} />}
      {beam.length > 0 && <MergedBoxes boxes={beam} material={materials.wall} />}
      {frames.length > 0 && <MergedBoxes boxes={frames} material={materials.windowFrame} />}
      {glass.length > 0 && <MergedBoxes boxes={glass} material={materials.windowGlass} />}
      {room.airConditioner.wall === wall && <AirConditionerMeshes room={room} materials={materials} />}
    </>
  );
}

function FittingPlates({
  room,
  surface,
  materials,
}: {
  room: Room;
  surface: Fitting['surface'];
  materials: { fitting: MeshStandardMaterial; light: MeshStandardMaterial };
}) {
  return room.fittings
    .filter((fitting) => fitting.surface === surface)
    .map((fitting) => {
      const plate = fittingPlate(room, fitting);
      return (
        <mesh
          key={fitting.id}
          name={FITTING_PLATE}
          position={[...plate.position]}
          rotation={[...plate.rotation]}
          material={fitting.kind === 'ceiling-light' ? materials.light : materials.fitting}
        >
          <planeGeometry args={[...plate.size]} />
        </mesh>
      );
    });
}

/** The floor-tile joints as one set of line segments (a single draw call). */
function FloorTileLines({ room }: { room: Room }) {
  const positions = useMemo(
    () =>
      new Float32Array(
        floorTileLines(room).flatMap(({ from, to }) => [
          from[0],
          TILE_LINE_LIFT,
          from[1],
          to[0],
          TILE_LINE_LIFT,
          to[1],
        ]),
      ),
    [room],
  );
  return (
    <lineSegments>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <lineBasicMaterial color={LOOK.tileLine} transparent opacity={TILE_LINE_OPACITY} />
    </lineSegments>
  );
}

/**
 * The Room's shell: floor, ceiling, four Walls with their Openings cut out, Beams and Fittings.
 * Cutaway hides the Walls and ceiling facing the camera, with their Fittings and `wallContents`, whenever the camera moves.
 */
export function RoomShell({
  room,
  lights,
  wallContents,
}: {
  room: Room;
  /** The light rig: the ceiling panel glows with its light. */
  lights: readonly Light[];
  /** Things fixed to a Wall (the Slat panel), hidden by Cutaway together with it. */
  wallContents: Partial<Record<WallId, ReactNode>>;
}) {
  const root = useRef<Group>(null);
  useShadowFlags(root, { receive: true }, room);
  const walls = useRef<Partial<Record<WallId, Group>>>({});
  const ceiling = useRef<Group>(null);

  const materials = useMemo(
    () => ({
      wall: new MeshStandardMaterial({ color: LOOK.wall }),
      wallGrey: new MeshStandardMaterial({ color: LOOK.wallGrey }),
      skirting: new MeshStandardMaterial({ color: LOOK.skirting }),
      floor: new MeshStandardMaterial({ color: LOOK.floor, roughness: 0.6, vertexColors: true }),
      fitting: new MeshStandardMaterial({ color: LOOK.fitting }),
      windowFrame: new MeshStandardMaterial({ color: LOOK.windowFrame }),
      windowGlass: new MeshStandardMaterial({
        color: LOOK.windowGlass,
        roughness: 0.1,
        transparent: true,
        opacity: WINDOW_GLASS_OPACITY,
      }),
      acBody: new MeshStandardMaterial({ color: LOOK.acBody }),
      acPanel: new MeshStandardMaterial({ color: LOOK.acPanel }),
      acOutlet: new MeshStandardMaterial({ color: LOOK.acOutlet }),
      acLight: new MeshStandardMaterial({
        color: LOOK.accent,
        emissive: LOOK.accent,
        emissiveIntensity: ACCENT_GLOW,
      }),
    }),
    [],
  );
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials]);

  // The panel glows with the first panel light's colour and on/off, so switching that light changes the glow too.
  const panel = lights.find((light) => light.kind === 'panel');
  const panelColour = panel?.colour ?? LOOK.ceilingLight;
  const panelGlow = panel && lightIntensity(panel) > 0 ? CEILING_LIGHT_GLOW : 0;
  const lightMaterial = useMemo(
    () =>
      new MeshStandardMaterial({ color: panelColour, emissive: panelColour, emissiveIntensity: panelGlow }),
    [panelColour, panelGlow],
  );
  useEffect(() => () => lightMaterial.dispose(), [lightMaterial]);
  const plateMaterials = useMemo(
    () => ({ fitting: materials.fitting, light: lightMaterial }),
    [materials, lightMaterial],
  );

  const floorGeometry = useMemo(() => shadedFloorGeometry(room), [room]);
  useEffect(() => () => floorGeometry.dispose(), [floorGeometry]);

  // Draw calls are counted after each frame is rendered (frames are drawn on demand only).
  const gl = useThree((state) => state.gl);
  useEffect(() => addAfterEffect(() => reportDrawCalls(gl.info.render.calls)), [gl]);

  // Re-run Cutaway only when the camera has moved; NaN forces the first frame through.
  const lastCamera = useMemo(() => new Vector3(NaN, NaN, NaN), []);
  const cameraTuple = useMemo<[number, number, number]>(() => [0, 0, 0], []);
  useFrame(({ camera }) => {
    if (camera.position.equals(lastCamera)) return;
    if (Number.isNaN(lastCamera.x) && root.current) {
      reportFittingsDrawn(root.current.getObjectsByProperty('name', FITTING_PLATE).length);
    }
    lastCamera.copy(camera.position);
    const hidden = hiddenSurfaces(room, camera.position.toArray(cameraTuple));
    for (const wall of WALLS) {
      const group = walls.current[wall];
      if (group) group.visible = !hidden.walls.includes(wall);
    }
    if (ceiling.current) ceiling.current.visible = !hidden.ceiling;
    reportHiddenSurfaces(hidden);
  });

  return (
    <group ref={root}>
      <mesh rotation-x={-Math.PI / 2} material={materials.floor} geometry={floorGeometry} />
      <FloorTileLines room={room} />
      <group ref={ceiling}>
        <mesh position-y={room.ceilingHeight} rotation-x={Math.PI / 2} material={materials.wall}>
          <planeGeometry args={[room.width, room.depth]} />
        </mesh>
        <FittingPlates room={room} surface="ceiling" materials={plateMaterials} />
      </group>
      {WALLS.map((wall) => (
        <group
          key={wall}
          ref={(group) => {
            if (group) walls.current[wall] = group;
          }}
        >
          <WallMeshes room={room} wall={wall} materials={materials} />
          <FittingPlates room={room} surface={wall} materials={plateMaterials} />
          {wallContents[wall]}
        </group>
      ))}
      <Doors room={room} />
    </group>
  );
}
