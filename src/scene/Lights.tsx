import { Environment, Lightformer } from '@react-three/drei';
import { useEffect } from 'react';
import { Color, Matrix4, Quaternion, Vector3 } from 'three';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ENVIRONMENT_INTENSITY } from './look';
import { type Light, lightIntensity, dimLevel } from './lightRig';

/** Soft area lights need their lookup tables loaded once. */
function useAreaLightTables() {
  useEffect(() => {
    RectAreaLightUniformsLib.init();
  }, []);
}

/**
 * Width and thickness (ft) of a strip's glowing bar, and the width of the soft light it casts: chosen for
 * the look, not measured from any real strip.
 */
const STRIP_BAR_WIDTH = 0.08;
const STRIP_BAR_THICKNESS = 0.04;
const STRIP_LIGHT_WIDTH = 0.3;

/**
 * A strip: one soft area light facing the way its glow points, and the glowing bar itself, which the stand
 * hides. The bar's colour dims with the light, so a dimmed strip also looks dimmer.
 */
function StripFor({ light }: { light: Extract<Light, { kind: 'strip' }> }) {
  const intensity = lightIntensity(light);
  // Turn the strip so its local x runs along it and its local -z, the way an area light shines, is its facing.
  const x = new Vector3(...light.along);
  const z = new Vector3(...light.facing).negate();
  const y = new Vector3().crossVectors(z, x);
  const aim = new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
  const barColour = new Color(light.colour).multiplyScalar(light.on ? dimLevel(light) : 0);
  return (
    <group position={[...light.position]} quaternion={aim}>
      <rectAreaLight
        width={light.length}
        height={light.spread ?? STRIP_LIGHT_WIDTH}
        color={light.colour}
        intensity={intensity}
      />
      <mesh>
        <boxGeometry args={[light.length, STRIP_BAR_WIDTH, STRIP_BAR_THICKNESS]} />
        <meshBasicMaterial color={barColour} toneMapped={false} />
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
