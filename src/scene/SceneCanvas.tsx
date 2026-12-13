import { OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { NeutralToneMapping, PCFSoftShadowMap, PerspectiveCamera, Vector3 } from 'three';
import { clearOfAirConditioner, type Item, type SofaChoice, type TvSize } from '../editor';
import { airConditionerBox, DOOR_OPEN_ANGLE_DEG, type Room, wallPieces } from '../room';
import { ContactShadows } from './ContactShadows';
import { Items } from './Items';
import { RoomShell } from './RoomShell';
import { SlatPanel } from './SlatPanel';
import { publishSceneState, reportItems, reportLights, reportView } from './testHandle';
import { type Light, type LightChange, defaultLightRig, updateLight } from './lightRig';
import { keyShadow } from './keyShadow';
import { Lights } from './Lights';
import { AMBIENT_INTENSITY, KEY_LIGHT_INTENSITY, LOOK, SHADOW_MAP_SIZE, SHADOW_SOFTNESS } from './look';
import { type CameraView } from './views';

/** True for orbit-style controls: a target to look at and an update() to apply it. */
function isOrbit(controls: object | null): controls is { target: Vector3; update: () => void } {
  return (
    controls !== null &&
    'target' in controls &&
    controls.target instanceof Vector3 &&
    'update' in controls &&
    typeof controls.update === 'function'
  );
}

/** Moves the camera and the orbit target to a View whenever the selected View changes. */
function CameraRig({ view }: { view: CameraView }) {
  const get = useThree((state) => state.get);
  // Subscribed only so the effect re-runs once OrbitControls has registered itself.
  const hasControls = useThree((state) => state.controls !== null);
  useEffect(() => {
    const { camera, controls, invalidate } = get();
    camera.position.set(...view.position);
    if (camera instanceof PerspectiveCamera) {
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
    }
    if (isOrbit(controls)) {
      controls.target.set(...view.target);
      controls.update();
    }
    invalidate(); // frames are drawn on demand
  }, [get, hasControls, view]);
  return null;
}

/** The key light: one shadow map, sized from the Room. Only Items cast shadows. */
function KeyLight({ room }: { room: Room }) {
  const { position, extent, far } = keyShadow(room);
  return (
    <directionalLight
      position={[...position]}
      intensity={KEY_LIGHT_INTENSITY}
      castShadow
      shadow-mapSize={[SHADOW_MAP_SIZE, SHADOW_MAP_SIZE]}
      shadow-radius={SHADOW_SOFTNESS}
      shadow-bias={-0.0005}
    >
      <orthographicCamera attach="shadow-camera" args={[-extent, extent, extent, -extent, 0.1, far]} />
    </directionalLight>
  );
}

/** The shadow map is drawn only when something it shows has changed (an Item or a light), not every frame. */
function ShadowRefresh({ items, rig }: { items: readonly Item[]; rig: readonly Light[] }) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { gl, invalidate } = get();
    gl.shadowMap.needsUpdate = true;
    invalidate();
  }, [get, items, rig]);
  return null;
}

export function SceneCanvas({
  room,
  items,
  tvSize,
  sofa,
  view,
}: {
  room: Room;
  items: readonly Item[];
  tvSize: TvSize;
  sofa: SofaChoice;
  view: CameraView;
}) {
  // Room facts are published once per Room; Items and the View report themselves when they change, and
  // Cutaway from the camera, so values reported once (fittings) are never reset.
  useEffect(() => {
    publishSceneState({
      ready: false,
      view: null,
      room: { width: room.width, depth: room.depth, ceilingHeight: room.ceilingHeight },
      pieces: {
        north: wallPieces(room, 'north').length,
        east: wallPieces(room, 'east').length,
        south: wallPieces(room, 'south').length,
        west: wallPieces(room, 'west').length,
      },
      beams: room.beams.walls,
      door: { openAngleDeg: DOOR_OPEN_ANGLE_DEG },
      airConditioner: { ...airConditionerBox(room), itemsClear: null },
      items: [],
      tvSize: null,
      sofa: null,
      fittings: 0,
      drawCalls: 0,
      hidden: null,
      lights: [],
    });
  }, [room]);
  // Light changes are kept apart from the defaults, so a new Room starts from its own defaults.
  const [lightChanges, setLightChanges] = useState<Readonly<Record<string, LightChange>>>({});
  const rig = useMemo(
    () =>
      Object.entries(lightChanges).reduce(
        (lights, [id, change]) => updateLight(lights, id, change),
        defaultLightRig(room),
      ),
    [room, lightChanges],
  );
  useEffect(
    () =>
      reportLights(rig, (id, change) =>
        setLightChanges((changes) => ({ ...changes, [id]: { ...changes[id], ...change } })),
      ),
    [rig],
  );
  useEffect(
    () =>
      reportItems(
        items,
        tvSize,
        sofa,
        items.every((item) => clearOfAirConditioner(room, item)),
      ),
    [room, items, tvSize, sofa],
  );
  useEffect(() => reportView(view.id), [view]);

  return (
    <Canvas
      frameloop="demand"
      gl={{ toneMapping: NeutralToneMapping }}
      shadows={{ type: PCFSoftShadowMap, autoUpdate: false }}
      data-testid="scene-canvas"
      camera={{ position: [...view.position], fov: view.fov, near: 0.1, far: 200 }}
      onCreated={() => {
        if (window.__ASHERA__) window.__ASHERA__.ready = true;
      }}
    >
      <color attach="background" args={[LOOK.background]} />
      <ambientLight intensity={AMBIENT_INTENSITY} />
      <KeyLight room={room} />
      <ShadowRefresh items={items} rig={rig} />
      <Lights rig={rig} />
      <RoomShell room={room} lights={rig} wallContents={{ north: <SlatPanel room={room} /> }} />
      <Items items={items} />
      <ContactShadows items={items} />
      <OrbitControls makeDefault />
      <CameraRig view={view} />
    </Canvas>
  );
}
