import { type BufferGeometry, Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Facing } from '../editor';

/** Models are built in Blender in metres; the scene is in feet (ADR 0005). */
export const FEET_PER_METRE = 1 / 0.3048;

/**
 * The Items drawn from a model made in Blender, one geometry each (docs/adr/0005-blender-models.md). A model
 * stands on the floor in the middle of its footprint, facing north (-z), in metres.
 */
export interface Models {
  readonly sofa: BufferGeometry;
  readonly tv: BufferGeometry;
  /** Coloured by vertex colours (white covers, black core, violet glow): its material needs `vertexColors`. */
  readonly ps5: BufferGeometry;
  readonly gamingChair: BufferGeometry;
}

/** The yaw that turns a north-facing model to face the given way (positive turns north towards west). */
export function facingYaw(facing: Facing): number {
  switch (facing) {
    case 'north':
      return 0;
    case 'west':
      return Math.PI / 2;
    case 'south':
      return Math.PI;
    case 'east':
      return -Math.PI / 2;
  }
}

export const SOFA_MODEL_URL = `${import.meta.env.BASE_URL}models/sofa.glb`;
export const TV_MODEL_URL = `${import.meta.env.BASE_URL}models/tv.glb`;
export const PS5_MODEL_URL = `${import.meta.env.BASE_URL}models/ps5.glb`;
export const GAMING_CHAIR_MODEL_URL = `${import.meta.env.BASE_URL}models/gaming-chair.glb`;

/** The single mesh's geometry inside a GLB file's bytes. */
async function parseGeometry(buffer: ArrayBuffer): Promise<BufferGeometry> {
  const gltf = await new GLTFLoader().parseAsync(buffer, '');
  const meshes: Mesh[] = [];
  gltf.scene.traverse((node) => {
    if (node instanceof Mesh) meshes.push(node);
  });
  const [only] = meshes;
  if (!only || meshes.length !== 1) throw new Error(`expected one mesh in the model, found ${meshes.length}`);
  only.updateWorldMatrix(true, false);
  return only.geometry.clone().applyMatrix4(only.matrixWorld);
}

/** Parses the model files' bytes. */
export async function parseModels(files: Record<keyof Models, ArrayBuffer>): Promise<Models> {
  const [sofa, tv, ps5, gamingChair] = await Promise.all([
    parseGeometry(files.sofa),
    parseGeometry(files.tv),
    parseGeometry(files.ps5),
    parseGeometry(files.gamingChair),
  ]);
  return { sofa, tv, ps5, gamingChair };
}

async function fetchBytes(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`could not load ${url}: ${response.status}`);
  return response.arrayBuffer();
}

/** Fetches and parses every model. Fails loudly: a missing file is a broken build, not an empty room. */
export async function loadModels(): Promise<Models> {
  const [sofa, tv, ps5, gamingChair] = await Promise.all([
    fetchBytes(SOFA_MODEL_URL),
    fetchBytes(TV_MODEL_URL),
    fetchBytes(PS5_MODEL_URL),
    fetchBytes(GAMING_CHAIR_MODEL_URL),
  ]);
  return parseModels({ sofa, tv, ps5, gamingChair });
}
