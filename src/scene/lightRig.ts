import { type Fitting, floorBounds, type Room } from '../room';
import { CEILING_LIGHT_INTENSITY, LOOK, RIM_LIGHT_COLOUR, RIM_LIGHT_INTENSITY } from './look';

type Vec3 = readonly [number, number, number];

/** What a light can be told to do: its colour, brightness and on/off are all live. */
interface LightBase {
  readonly id: string;
  readonly position: Vec3;
  readonly colour: string;
  readonly intensity: number;
  readonly on: boolean;
}

/** A flat soft light facing down, as big as the ceiling panel it hangs from. */
export interface PanelLight extends LightBase {
  readonly kind: 'panel';
  /** West–east × south–north, feet. */
  readonly size: readonly [number, number];
}

/** A faint light shining from `position` towards the middle of the Room. */
export interface RimLight extends LightBase {
  readonly kind: 'rim';
}

export type Light = PanelLight | RimLight;

/** Every light in the Room: plain data the scene draws from. */
export type LightRig = readonly Light[];

/** What may change on a light. */
export type LightChange = Partial<Pick<LightBase, 'colour' | 'intensity' | 'on'>>;

/** How far a ceiling panel's light sits below the ceiling (ft), so it is not inside the plate. */
const PANEL_DROP = 0.05;

function panelLight(room: Room, fitting: Fitting): PanelLight {
  const { minX, minZ } = floorBounds(room);
  const [u, v] = fitting.centre;
  return {
    id: fitting.id,
    kind: 'panel',
    position: [minX + u, room.ceilingHeight - PANEL_DROP, minZ + v],
    size: fitting.size,
    colour: LOOK.ceilingLight,
    intensity: CEILING_LIGHT_INTENSITY,
    on: true,
  };
}

/** The look's lights: one panel per ceiling light Fitting, and the rim light behind the TV wall. */
export function defaultLightRig(room: Room): LightRig {
  const panels = room.fittings
    .filter((fitting) => fitting.kind === 'ceiling-light')
    .map((f) => panelLight(room, f));
  const rim: RimLight = {
    id: 'rim',
    kind: 'rim',
    position: [room.width, room.ceilingHeight, -room.depth],
    colour: RIM_LIGHT_COLOUR,
    intensity: RIM_LIGHT_INTENSITY,
    on: true,
  };
  return [...panels, rim];
}

/** The rig with one light changed; an unknown id leaves it as it was. */
export function updateLight(rig: LightRig, id: string, change: LightChange): LightRig {
  return rig.map((light) => (light.id === id ? { ...light, ...change } : light));
}

/** The brightness to draw: nothing while the light is off. */
export function lightIntensity(light: Light): number {
  return light.on ? light.intensity : 0;
}
