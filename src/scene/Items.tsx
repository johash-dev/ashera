import { useEffect, useMemo, useRef } from 'react';
import { type Group, MeshStandardMaterial } from 'three';
import { type Item, TV_LEG_HEIGHT } from '../editor';
import { boucleTexture } from './boucle';
import { facingYaw, FEET_PER_METRE, type Models } from './models';
import {
  chairBoxes,
  deskBoxes,
  frameBoxes,
  headphonesBoxes,
  keyboardBoxes,
  monitorBoxes,
  mouseBoxes,
  pegboardBoxes,
  ps5Boxes,
  rugBoxes,
  shelfBoxes,
  soundbarBoxes,
  standBoxes,
  towerBoxes,
  tvBoxes,
} from './itemBoxes';
import { ACCENT_GLOW, LOOK, TV_EDGE_GLOW } from './look';
import { MergedBoxes } from './MergedBoxesMesh';
import { useShadowFlags } from './useShadowFlags';
import { archIn, cylinderIn, ellipsoidIn } from './mergedBoxes';

type ItemMaterials = Record<
  | 'standBody'
  | 'standFront'
  | 'standSleeve'
  | 'tvPanel'
  | 'tvScreen'
  | 'ps5Side'
  | 'ps5Core'
  | 'soundbarBody'
  | 'soundbarGrille'
  | 'deskTop'
  | 'deskLeg'
  | 'deviceBody'
  | 'deviceTrim'
  | 'deviceGlass'
  | 'accentGlow'
  | 'chairBody'
  | 'chairTrim'
  | 'chairStripe'
  | 'sofa'
  | 'rug'
  | 'rugBorder'
  | 'rugLine'
  | 'pegboard'
  | 'pegboardRim'
  | 'frameMat'
  | 'frame'
  | 'frameArt'
  | 'frameLine',
  MeshStandardMaterial
>;

function StandMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { cabinet, plinth, fronts, sleeve } = useMemo(() => standBoxes(item), [item]);
  const carcass = useMemo(() => [cabinet, plinth], [cabinet, plinth]);
  return (
    <>
      <MergedBoxes boxes={carcass} material={materials.standBody} />
      <MergedBoxes boxes={fronts} material={materials.standFront} />
      <MergedBoxes boxes={sleeve} material={materials.standSleeve} />
    </>
  );
}

function TvMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { panel, housing, screen, led, legs } = useMemo(() => tvBoxes(item, TV_LEG_HEIGHT), [item]);
  const panelBoxes = useMemo(() => [panel], [panel]);
  const housingBoxes = useMemo(() => [housing], [housing]);
  const screenBoxes = useMemo(() => [screen], [screen]);
  const ledBoxes = useMemo(() => [led], [led]);
  return (
    <>
      <MergedBoxes boxes={panelBoxes} material={materials.tvPanel} />
      <MergedBoxes boxes={housingBoxes} material={materials.deviceBody} />
      <MergedBoxes boxes={screenBoxes} material={materials.tvScreen} />
      <MergedBoxes boxes={ledBoxes} material={materials.accentGlow} />
      {legs.map((leg, i) => (
        <mesh key={i} position={[...leg.position]} rotation-z={leg.angleRad} material={materials.tvPanel}>
          <boxGeometry args={[...leg.size]} />
        </mesh>
      ))}
    </>
  );
}

function Ps5Meshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { core, sides, base, strip } = useMemo(() => ps5Boxes(item), [item]);
  const dark = useMemo(() => [core, base], [core, base]);
  const stripBoxes = useMemo(() => [strip], [strip]);
  return (
    <>
      <MergedBoxes boxes={dark} material={materials.ps5Core} />
      <MergedBoxes boxes={sides} material={materials.ps5Side} />
      <MergedBoxes boxes={stripBoxes} material={materials.accentGlow} />
    </>
  );
}

function SoundbarMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { body, grille, led } = useMemo(() => soundbarBoxes(item), [item]);
  const bodyBoxes = useMemo(() => [body], [body]);
  const grilleBoxes = useMemo(() => [grille], [grille]);
  const ledBoxes = useMemo(() => [led], [led]);
  return (
    <>
      <MergedBoxes boxes={bodyBoxes} material={materials.soundbarBody} />
      <MergedBoxes boxes={grilleBoxes} material={materials.soundbarGrille} />
      <MergedBoxes boxes={ledBoxes} material={materials.accentGlow} />
    </>
  );
}

function PegboardMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { board, rails } = useMemo(() => pegboardBoxes(item), [item]);
  const boardBoxes = useMemo(() => [board], [board]);
  return (
    <>
      <MergedBoxes boxes={boardBoxes} material={materials.pegboard} />
      <MergedBoxes boxes={rails} material={materials.pegboardRim} />
    </>
  );
}

function FrameMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { body, mat, art, line } = useMemo(() => frameBoxes(item), [item]);
  const bodyBoxes = useMemo(() => [body], [body]);
  const matBoxes = useMemo(() => [mat], [mat]);
  const artBoxes = useMemo(() => [art], [art]);
  const lineBoxes = useMemo(() => [line], [line]);
  return (
    <>
      <MergedBoxes boxes={bodyBoxes} material={materials.frame} />
      <MergedBoxes boxes={matBoxes} material={materials.frameMat} />
      <MergedBoxes boxes={artBoxes} material={materials.frameArt} />
      <MergedBoxes boxes={lineBoxes} material={materials.frameLine} />
    </>
  );
}

function ShelfMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { board, lip, rail } = useMemo(() => shelfBoxes(item), [item]);
  const boxes = useMemo(() => [board, lip, rail], [board, lip, rail]);
  return <MergedBoxes boxes={boxes} material={materials.deviceTrim} />;
}

function HeadphonesMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { arch, cups, pads, headbandPad, hook } = useMemo(() => headphonesBoxes(item), [item]);
  const shell = useMemo(() => [archIn(arch), ...cups.map((cup) => cylinderIn(cup))], [arch, cups]);
  const soft = useMemo(
    () => [...pads.map((pad) => cylinderIn(pad)), headbandPad, hook],
    [pads, headbandPad, hook],
  );
  return (
    <>
      <MergedBoxes boxes={shell} material={materials.deviceBody} />
      <MergedBoxes boxes={soft} material={materials.deviceTrim} />
    </>
  );
}

function DeskMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { top, legs, rails } = useMemo(() => deskBoxes(item), [item]);
  const frame = useMemo(() => [...legs, ...rails], [legs, rails]);
  const topBoxes = useMemo(() => [top], [top]);
  return (
    <>
      <MergedBoxes boxes={topBoxes} material={materials.deskTop} />
      <MergedBoxes boxes={frame} material={materials.deskLeg} />
    </>
  );
}

function MonitorMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { foot, neck, panel, back, screen, led } = useMemo(() => monitorBoxes(item), [item]);
  const body = useMemo(() => [cylinderIn(foot, 'y'), neck, panel, back], [foot, neck, panel, back]);
  const screenBoxes = useMemo(() => [screen], [screen]);
  const ledBoxes = useMemo(() => [led], [led]);
  return (
    <>
      <MergedBoxes boxes={body} material={materials.deviceBody} />
      <MergedBoxes boxes={screenBoxes} material={materials.tvScreen} />
      <MergedBoxes boxes={ledBoxes} material={materials.accentGlow} />
    </>
  );
}

function TowerMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { body, front, vents, strip, glass, feet } = useMemo(() => towerBoxes(item), [item]);
  const dark = useMemo(() => [body, ...vents, ...feet], [body, vents, feet]);
  const frontBoxes = useMemo(() => [front], [front]);
  const glassBoxes = useMemo(() => [glass], [glass]);
  const stripBoxes = useMemo(() => [strip], [strip]);
  return (
    <>
      <MergedBoxes boxes={dark} material={materials.deviceBody} />
      <MergedBoxes boxes={frontBoxes} material={materials.deviceTrim} />
      <MergedBoxes boxes={glassBoxes} material={materials.deviceGlass} />
      <MergedBoxes boxes={stripBoxes} material={materials.accentGlow} />
    </>
  );
}

function KeyboardMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { body, keys } = useMemo(() => keyboardBoxes(item), [item]);
  const bodyBoxes = useMemo(() => [body], [body]);
  return (
    <>
      <MergedBoxes boxes={bodyBoxes} material={materials.deviceBody} />
      <MergedBoxes boxes={keys} material={materials.deviceTrim} />
    </>
  );
}

function MouseMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { shell, hump, buttons, wheel } = useMemo(() => mouseBoxes(item), [item]);
  const shape = useMemo(() => [shell, ellipsoidIn(hump), ...buttons], [shell, hump, buttons]);
  const wheelBoxes = useMemo(() => [wheel], [wheel]);
  return (
    <>
      <MergedBoxes boxes={shape} material={materials.deviceTrim} />
      <MergedBoxes boxes={wheelBoxes} material={materials.accentGlow} />
    </>
  );
}

function ChairMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const parts = useMemo(() => chairBoxes(item), [item]);
  const body = useMemo(
    () => [
      ...parts.base,
      ...parts.casters.map(ellipsoidIn),
      cylinderIn(parts.column, 'y'),
      ...parts.arms.filter((_, i) => i % 2 === 0),
    ],
    [parts],
  );
  const trim = useMemo(
    () => [
      parts.seat,
      ...parts.bolsters,
      parts.back,
      parts.headrest,
      ...parts.wings,
      ...parts.arms.filter((_, i) => i % 2 === 1),
    ],
    [parts],
  );
  return (
    <>
      <MergedBoxes boxes={body} material={materials.chairBody} />
      <MergedBoxes boxes={trim} material={materials.chairTrim} />
      <MergedBoxes boxes={parts.stripes} material={materials.chairStripe} />
    </>
  );
}

/** The sofa: the Blender model (metres, standing on the floor, facing north) placed in the Item's box. */
function SofaMeshes({ item, models, materials }: { item: Item; models: Models; materials: ItemMaterials }) {
  const [x, y, z] = item.position;
  return (
    <mesh
      geometry={models.sofa}
      material={materials.sofa}
      position={[x, y - item.size[1] / 2, z]}
      rotation-y={facingYaw(item.facing)}
      scale={FEET_PER_METRE}
    />
  );
}

function RugMeshes({ item, materials }: { item: Item; materials: ItemMaterials }) {
  const { base, field, lines } = useMemo(() => rugBoxes(item), [item]);
  const baseBoxes = useMemo(() => [base], [base]);
  const fieldBoxes = useMemo(() => [field], [field]);
  return (
    <>
      <MergedBoxes boxes={baseBoxes} material={materials.rugBorder} />
      <MergedBoxes boxes={fieldBoxes} material={materials.rug} />
      <MergedBoxes boxes={lines} material={materials.rugLine} />
    </>
  );
}

function ItemMeshes({ item, models, materials }: { item: Item; models: Models; materials: ItemMaterials }) {
  switch (item.type) {
    case 'tv-stand':
      return <StandMeshes item={item} materials={materials} />;
    case 'tv-55':
    case 'tv-65':
      return <TvMeshes item={item} materials={materials} />;
    case 'ps5':
      return <Ps5Meshes item={item} materials={materials} />;
    case 'soundbar':
      return <SoundbarMeshes item={item} materials={materials} />;
    case 'desk':
      return <DeskMeshes item={item} materials={materials} />;
    case 'monitor':
      return <MonitorMeshes item={item} materials={materials} />;
    case 'pc-tower':
      return <TowerMeshes item={item} materials={materials} />;
    case 'keyboard':
      return <KeyboardMeshes item={item} materials={materials} />;
    case 'mouse':
      return <MouseMeshes item={item} materials={materials} />;
    case 'sofa':
      return <SofaMeshes item={item} models={models} materials={materials} />;
    case 'rug':
      return <RugMeshes item={item} materials={materials} />;
    case 'pegboard':
      return <PegboardMeshes item={item} materials={materials} />;
    case 'frame':
      return <FrameMeshes item={item} materials={materials} />;
    case 'shelf':
      return <ShelfMeshes item={item} materials={materials} />;
    case 'headphones':
      return <HeadphonesMeshes item={item} materials={materials} />;
    case 'gaming-chair':
      return <ChairMeshes item={item} materials={materials} />;
  }
}

/** The Items of the starter arrangement, drawn where the editor placed them. */
export function Items({ items, models }: { items: readonly Item[]; models: Models }) {
  const materials = useMemo<ItemMaterials>(
    () => ({
      standBody: new MeshStandardMaterial({ color: LOOK.standBody, roughness: 0.5 }),
      standFront: new MeshStandardMaterial({ color: LOOK.standFront, roughness: 0.4 }),
      standSleeve: new MeshStandardMaterial({ color: LOOK.standSleeve, roughness: 0.5 }),
      tvPanel: new MeshStandardMaterial({
        color: LOOK.tvEdge,
        emissive: LOOK.tvEdge,
        emissiveIntensity: TV_EDGE_GLOW,
        roughness: 0.4,
      }),
      tvScreen: new MeshStandardMaterial({ color: LOOK.tvScreen, roughness: 0.15 }),
      ps5Side: new MeshStandardMaterial({ color: LOOK.ps5Side, roughness: 0.35 }),
      ps5Core: new MeshStandardMaterial({ color: LOOK.ps5Core, roughness: 0.4 }),
      soundbarBody: new MeshStandardMaterial({ color: LOOK.soundbarBody, roughness: 0.5 }),
      soundbarGrille: new MeshStandardMaterial({ color: LOOK.soundbarGrille, roughness: 0.8 }),
      deskTop: new MeshStandardMaterial({ color: LOOK.deskTop, roughness: 0.6 }),
      deskLeg: new MeshStandardMaterial({ color: LOOK.deskLeg, roughness: 0.5 }),
      deviceBody: new MeshStandardMaterial({ color: LOOK.deviceBody, roughness: 0.5 }),
      deviceTrim: new MeshStandardMaterial({ color: LOOK.deviceTrim, roughness: 0.6 }),
      deviceGlass: new MeshStandardMaterial({ color: LOOK.deviceGlass, roughness: 0.1 }),
      accentGlow: new MeshStandardMaterial({
        color: LOOK.accent,
        emissive: LOOK.accent,
        emissiveIntensity: ACCENT_GLOW,
        roughness: 0.5,
      }),
      chairBody: new MeshStandardMaterial({ color: LOOK.chairBody, roughness: 0.6 }),
      chairStripe: new MeshStandardMaterial({ color: LOOK.chairStripe, roughness: 0.7 }),
      sofa: new MeshStandardMaterial({
        color: LOOK.sofa,
        roughness: 1,
        bumpMap: boucleTexture(),
        bumpScale: 1,
      }),
      rug: new MeshStandardMaterial({ color: LOOK.rug, roughness: 1 }),
      rugBorder: new MeshStandardMaterial({ color: LOOK.rugBorder, roughness: 1 }),
      rugLine: new MeshStandardMaterial({ color: LOOK.rugLine, roughness: 0.9 }),
      frame: new MeshStandardMaterial({ color: LOOK.frame, roughness: 0.6 }),
      frameArt: new MeshStandardMaterial({ color: LOOK.frameArt, roughness: 0.8 }),
      frameLine: new MeshStandardMaterial({ color: LOOK.frameLine, roughness: 0.8 }),
      pegboard: new MeshStandardMaterial({ color: LOOK.pegboard, roughness: 0.8 }),
      pegboardRim: new MeshStandardMaterial({ color: LOOK.pegboardRim, roughness: 0.6 }),
      frameMat: new MeshStandardMaterial({ color: LOOK.frameMat, roughness: 0.9 }),
      chairTrim: new MeshStandardMaterial({ color: LOOK.chairTrim, roughness: 0.8 }),
    }),
    [],
  );
  useEffect(
    () => () => {
      materials.sofa.bumpMap?.dispose();
      Object.values(materials).forEach((material) => material.dispose());
    },
    [materials],
  );

  const root = useRef<Group>(null);
  useShadowFlags(root, { cast: true, receive: true }, items);

  return (
    <group ref={root}>
      {items.map((item) => (
        <group key={item.id}>
          <ItemMeshes item={item} models={models} materials={materials} />
        </group>
      ))}
    </group>
  );
}
