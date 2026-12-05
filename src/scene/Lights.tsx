import { Environment, Lightformer } from '@react-three/drei';
import { useEffect } from 'react';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import { ENVIRONMENT_INTENSITY } from './look';
import { type Light, lightIntensity } from './lightRig';

/** Soft area lights need their lookup tables loaded once. */
function useAreaLightTables() {
  useEffect(() => {
    RectAreaLightUniformsLib.init();
  }, []);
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
