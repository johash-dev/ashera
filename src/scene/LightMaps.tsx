import { addAfterEffect, useThree } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  Color,
  MeshStandardMaterial,
  ShaderChunk,
  type Texture,
  Vector3,
  type WebGLProgramParametersWithUniforms,
} from 'three';
import { type Item } from '../editor';
import { type Room } from '../room';
import { BAKE_RECORD, BAKED_LIGHT_IDS, bakedLightWeights, bakeInputs, type BakeRecord } from './bakedLight';
import { bakeMeshes, exportBakeScene, layOutLightMaps } from './bakeMeshes';
import { LIGHTMAP_PADDING, LIGHTMAP_SIZE } from './lightmapAtlas';
import { type LightRig } from './lightRig';
import { type Models } from './models';
import { BAKED_LIGHT_EXPOSURE } from './look';
import { type BakeExport, reportBake, reportReady } from './testHandle';

/** GLSL that sums every baked light's map into the light map's irradiance, each weighted by `bakedLight[i]`. */
function irradianceCode(bake: BakeRecord): string {
  const reads = bake.images.map((_, i) => `vec4 baked${i} = texture2D( bakedMap${i}, vLightMapUv );`);
  const sums = bake.lights.map(
    ({ image, channel }, i) =>
      `lightMapIrradiance += baked${image}.${'rgb'[channel]} * baked${image}.${'rgb'[channel]} * bakedLight[ ${i} ];`,
  );
  return ['vec3 lightMapIrradiance = vec3( 0.0 );', ...reads, ...sums].join('\n');
}

/**
 * Baked light (ADR 0007): lays out the light-map atlas over every lit mesh, makes each lit material add up the baked
 * lights' maps by the rig's dimmers, and keeps the weights in step with the rig. Rendered after the Room and Items,
 * so they are all there when it lays out the atlas.
 */
export function LightMaps({
  maps,
  rig,
  room,
  items,
  models,
}: {
  maps: readonly Texture[];
  rig: LightRig;
  /** The Room, Items and models build the lit meshes: the atlas is laid out again when one changes. */
  room: Room;
  items: readonly Item[];
  models: Models;
}) {
  const scene = useThree((state) => state.scene);
  const invalidate = useThree((state) => state.invalidate);
  const bakedLight = useMemo(() => BAKE_RECORD.lights.map(() => new Vector3()), []);
  // The dev export reads the rig as it is when asked; switching a light must not lay out the atlas again.
  const rigNow = useRef(rig);
  useEffect(() => {
    rigNow.current = rig;
  }, [rig]);

  // The scene is ready once a frame has been drawn after the baked light was applied (shaders compiled, maps uploaded).
  const applied = useRef(false);
  useEffect(
    () =>
      addAfterEffect(() => {
        if (applied.current) reportReady();
      }),
    [],
  );

  useLayoutEffect(() => {
    const meshes = bakeMeshes(scene);
    const { atlas, copies } = layOutLightMaps(meshes.lit, LIGHTMAP_SIZE);
    const stale = atlas.fingerprint !== BAKE_RECORD.atlas.fingerprint;
    if (stale) console.warn('The baked light is out of date: run `npm run bake-light`.');
    const exportBake = async (): Promise<BakeExport> => ({
      glb: await exportBakeScene(meshes),
      inputs: bakeInputs(room, items, rigNow.current, BAKED_LIGHT_IDS),
      atlas: {
        size: LIGHTMAP_SIZE,
        padding: LIGHTMAP_PADDING,
        chartCount: atlas.chartCount,
        texelFeet: atlas.texelFeet,
        fingerprint: atlas.fingerprint,
      },
      lights: rigNow.current.filter((light) => BAKED_LIGHT_IDS.includes(light.id)),
    });
    reportBake({ stale, chartCount: atlas.chartCount, fingerprint: atlas.fingerprint }, exportBake);
    const disposeCopies = () => {
      for (const copy of copies) copy.dispose();
    };

    const first = maps[0];
    if (!first) {
      applied.current = true;
      invalidate();
      return disposeCopies; // nothing baked yet: the export above is how the first bake starts
    }
    const mapsChunk = ShaderChunk.lights_fragment_maps.replace(
      'vec3 lightMapIrradiance = lightMapTexel.rgb * lightMapIntensity;',
      irradianceCode(BAKE_RECORD),
    );
    if (mapsChunk === ShaderChunk.lights_fragment_maps)
      throw new Error('three changed its light-map shader: update LightMaps');
    const materials = new Set(
      meshes.lit.flatMap((mesh) => (mesh.material instanceof MeshStandardMaterial ? [mesh.material] : [])),
    );
    for (const material of materials) {
      material.lightMap = first;
      material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
        maps.forEach((map, i) => {
          shader.uniforms[`bakedMap${i}`] = { value: map };
        });
        shader.uniforms.bakedLight = { value: bakedLight };
        const declarations = [
          ...maps.map((_, i) => `uniform sampler2D bakedMap${i};`),
          `uniform vec3 bakedLight[ ${bakedLight.length} ];`,
        ].join('\n');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <lightmap_pars_fragment>', `#include <lightmap_pars_fragment>\n${declarations}`)
          .replace('#include <lights_fragment_maps>', mapsChunk);
      };
      material.customProgramCacheKey = () => 'baked-light';
      material.needsUpdate = true;
    }
    applied.current = true;
    invalidate();
    return disposeCopies;
  }, [scene, maps, bakedLight, room, items, models, invalidate]);

  useEffect(() => {
    const weights = bakedLightWeights(BAKE_RECORD, rig);
    BAKE_RECORD.lights.forEach(({ id, scale }, i) => {
      const colour = new Color(rig.find((light) => light.id === id)?.colour ?? '#ffffff');
      bakedLight[i]
        ?.set(colour.r, colour.g, colour.b)
        .multiplyScalar((weights[i] ?? 0) * scale * BAKED_LIGHT_EXPOSURE);
    });
    invalidate();
  }, [rig, bakedLight, invalidate]);

  return null;
}
