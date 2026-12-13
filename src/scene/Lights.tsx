import { Environment, Lightformer } from '@react-three/drei';
import { useEffect, useMemo } from 'react';
import { CanvasTexture, Color, DoubleSide, Matrix4, Quaternion, Vector3 } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ENVIRONMENT_INTENSITY, LOOK } from './look';
import {
  type Light,
  lightIntensity,
  dimLevel,
  type StripLight,
  type StripLine,
  stripLines,
} from './lightRig';

/** Soft area lights need their lookup tables loaded once. */
function useAreaLightTables() {
  useEffect(() => {
    RectAreaLightUniformsLib.init();
  }, []);
}

/**
 * Width and thickness (ft) of a strip's glowing bar, and the default width of the soft light it casts (a strip may set its own `spread`): chosen for
 * the look, not measured from any real strip.
 */
const STRIP_BAR_WIDTH = 0.08;
const STRIP_BAR_THICKNESS = 0.04;
const STRIP_LIGHT_WIDTH = 0.3;
/**
 * A strip with a halo also paints a soft glow card on the Wall behind it: this far in front of the strip's
 * Wall (just behind the strip, ft), how opaque it is at full brightness, and the share of the strip's
 * intensity its area light keeps for the spill. All chosen for the look, not measured.
 */
const CARD_OFFSET = 0.015;
const CARD_OPACITY = 0.6;
const SPILL_SHARE = 0.06;
const FALLOFF_PIXELS = 64;

/** A grey square (an alpha map reads its green channel) that is 1 inside and fades to 0 at the edges, over `fadeX` and `fadeY` (0 to 0.5, shares of the width and height). */
function useFalloffTexture(fadeX: number, fadeY: number) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = FALLOFF_PIXELS;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('no 2D canvas for the glow card');
    const image = context.createImageData(FALLOFF_PIXELS, FALLOFF_PIXELS);
    const fade = (edge: number, width: number) => {
      const t = Math.min(1, Math.max(0, edge / width));
      return t * t * (3 - 2 * t);
    };
    for (let j = 0; j < FALLOFF_PIXELS; j++) {
      for (let i = 0; i < FALLOFF_PIXELS; i++) {
        const u = (i + 0.5) / FALLOFF_PIXELS;
        const v = (j + 0.5) / FALLOFF_PIXELS;
        const alpha = fade(0.5 - Math.abs(u - 0.5), fadeX) * fade(0.5 - Math.abs(v - 0.5), fadeY);
        const grey = Math.round(alpha * 255);
        image.data.set([grey, grey, grey, 255], (j * FALLOFF_PIXELS + i) * 4);
      }
    }
    context.putImageData(image, 0, 0);
    return new CanvasTexture(canvas);
  }, [fadeX, fadeY]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** The soft glow on the Wall behind a strip: a plane painted in the strip's colour, fading out at its edges. */
function GlowCard({
  light,
  width,
  height,
  halo,
}: {
  light: StripLight;
  width: number;
  height: number;
  halo: number;
}) {
  const texture = useFalloffTexture(halo / width, halo / height);
  return (
    <mesh position-z={-CARD_OFFSET}>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial
        color={light.colour}
        alphaMap={texture}
        transparent
        opacity={light.on ? CARD_OPACITY * dimLevel(light) : 0}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/**
 * A strip: for each of its lines, one soft area light facing the way its glow points and the glowing bar
 * itself, which what holds it hides. The bar's colour dims with the light, so a dimmed strip also looks dimmer.
 */
function StripFor({ light }: { light: StripLight }) {
  const barColour = new Color(light.colour).multiplyScalar(light.on ? dimLevel(light) : 0);
  return (
    <>
      {stripLines(light).map((line, i) => (
        <StripLineFor key={i} line={line} light={light} barColour={barColour} />
      ))}
    </>
  );
}

function StripLineFor({ line, light, barColour }: { line: StripLine; light: StripLight; barColour: Color }) {
  // Turn the strip so its local x runs along it and its local -z, the way an area light shines, is its facing.
  const x = new Vector3(...line.along);
  const z = new Vector3(...line.facing).negate();
  const y = new Vector3().crossVectors(z, x);
  const aim = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
  const { halo } = line;
  const spread = line.spread ?? STRIP_LIGHT_WIDTH;
  const spill = halo === undefined ? 1 : SPILL_SHARE;
  return (
    <group position={[...line.position]} quaternion={aim}>
      <rectAreaLight
        width={line.length}
        height={spread}
        color={light.colour}
        intensity={lightIntensity(light) * spill}
      />
      {halo !== undefined && (
        <GlowCard light={light} width={line.length + 2 * halo} height={spread} halo={halo} />
      )}
      {!line.lightOnly && (
        <mesh>
          <boxGeometry args={[line.length, STRIP_BAR_WIDTH, STRIP_BAR_THICKNESS]} />
          <meshBasicMaterial color={barColour} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/**
 * How strongly the shade's fabric glows from inside at 100 %, and how much stronger its lower rim glows:
 * chosen for the look, not measured.
 */
const SHADE_GLOW = 0.55;
const SHADE_RIM_GLOW = 1.1;
/** The brighter band along the shade's lower edge, as a share of the shade's height. */
const SHADE_RIM_SHARE = 0.15;

/**
 * A lamp: one point light inside the drum shade (no shadows), and the shade itself, off-white linen that
 * glows warm from inside, a little brighter at its lower rim, in step with the light's on/dim state.
 */
function LampFor({ light }: { light: Extract<Light, { kind: 'lamp' }> }) {
  const level = light.on ? dimLevel(light) : 0;
  const glow = new Color(light.colour).multiplyScalar(level * SHADE_GLOW);
  const rimColour = new Color(light.colour).multiplyScalar(level * SHADE_RIM_GLOW);
  const rimHeight = light.height * SHADE_RIM_SHARE;
  return (
    <group position={[...light.position]}>
      <pointLight color={light.colour} intensity={lightIntensity(light)} />
      <mesh>
        <cylinderGeometry args={[light.radius, light.radius, light.height, 32, 1, true]} />
        <meshStandardMaterial
          color={LOOK.lampShade}
          emissive={glow}
          roughness={1}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, -(light.height - rimHeight) / 2, 0]}>
        <cylinderGeometry args={[light.radius * 1.002, light.radius * 1.002, rimHeight, 32, 1, true]} />
        <meshStandardMaterial
          color={LOOK.lampShade}
          emissive={rimColour}
          roughness={1}
          side={DoubleSide}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}

function LightFor({ light }: { light: Light }) {
  const intensity = lightIntensity(light);
  if (light.kind === 'panel') {
    const [width, height] = light.size;
    return (
      <rectAreaLight
        position={[...light.position]}
        rotation-x={-Math.PI / 2}
        width={width}
        height={height}
        color={light.colour}
        intensity={intensity}
      />
    );
  }
  if (light.kind === 'strip') return <StripFor light={light} />;
  if (light.kind === 'lamp') return <LampFor light={light} />;
  return <directionalLight position={[...light.position]} color={light.colour} intensity={intensity} />;
}

/**
 * The scene's lights, drawn from the light rig, plus a code-made environment of a few soft light cards
 * (no image file) that the TV, the glass and the floor reflect.
 */
export function Lights({ rig }: { rig: readonly Light[] }) {
  useAreaLightTables();
  return (
    <>
      {rig.map((light) => (
        <LightFor key={light.id} light={light} />
      ))}
      <Environment resolution={64} environmentIntensity={ENVIRONMENT_INTENSITY} frames={1}>
        <Lightformer
          form="rect"
          intensity={4}
          color="#fff0dc"
          position={[0, 5, 0]}
          rotation-x={Math.PI / 2}
          scale={[8, 8, 1]}
        />
        <Lightformer
          form="rect"
          intensity={2}
          color="#a8b2ff"
          position={[-5, 2, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={1.5}
          color="#fff0dc"
          position={[5, 2, 2]}
          rotation-y={-Math.PI / 2}
          scale={[4, 3, 1]}
        />
      </Environment>
    </>
  );
}
