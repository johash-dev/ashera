import {
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Scene,
} from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { lightmapAtlas, type LightmapAtlas } from './lightmapAtlas';

/**
 * Which meshes take baked light, and how they are prepared for it and sent to Blender (ADR 0007). A mesh is **lit**
 * (baked light lands on it) when it is solid and plainly lit: one opaque standard material that does not glow and is
 * not marked `userData.noBake` (screens: nothing lights a screen from the front). Other solid meshes still block light
 * in the bake (**occluders**). See-through meshes, lines and painted glows play no part.
 */

export interface BakeMeshes {
  readonly lit: readonly Mesh[];
  readonly occluders: readonly Mesh[];
}

function glows(material: MeshStandardMaterial): boolean {
  return material.emissiveIntensity > 0 && material.emissive.getHex() !== 0;
}

/** The lit meshes and occluders under `root`, in scene order (the atlas depends on it). */
export function bakeMeshes(root: Object3D): BakeMeshes {
  const lit: Mesh[] = [];
  const occluders: Mesh[] = [];
  root.traverse((node) => {
    if (!(node instanceof Mesh) || node instanceof InstancedMesh) return;
    const material: unknown = node.material;
    if (!(material instanceof MeshStandardMaterial) || material.transparent) return;
    if (material.userData.noBake === true || glows(material)) occluders.push(node);
    else lit.push(node);
  });
  return { lit, occluders };
}

/** The corners of a mesh's triangles in world space (feet), unshared: nine numbers per triangle. */
function worldCorners(mesh: Mesh): Float32Array {
  mesh.updateWorldMatrix(true, false);
  const geometry = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  geometry.applyMatrix4(mesh.matrixWorld);
  const corners = Float32Array.from(geometry.getAttribute('position').array);
  geometry.dispose();
  return corners;
}

/**
 * Gives every lit mesh its light-map coordinates (`uv1`) in one shared atlas. Indexed geometry is unshared first
 * (a corner may sit in two charts); a geometry used by two lit meshes is copied, so each has its own place. The
 * copies are returned: whoever lays out owns them and disposes them (React disposes only its own geometries).
 */
export function layOutLightMaps(
  lit: readonly Mesh[],
  size: number,
): { atlas: LightmapAtlas; copies: BufferGeometry[] } {
  const seen = new Set<BufferGeometry>();
  const copies: BufferGeometry[] = [];
  for (const mesh of lit) {
    if (seen.has(mesh.geometry)) {
      mesh.geometry = mesh.geometry.clone();
      copies.push(mesh.geometry);
    }
    seen.add(mesh.geometry);
    if (mesh.geometry.index) unshare(mesh.geometry);
  }
  const atlas = lightmapAtlas(lit.map(worldCorners), size);
  lit.forEach((mesh, i) =>
    mesh.geometry.setAttribute('uv1', new BufferAttribute(atlas.uvs[i] ?? new Float32Array(), 2)),
  );
  return { atlas, copies };
}

/**
 * Turns an indexed geometry into one where every triangle has its own corners, in place, so the mesh and whoever
 * owns the geometry keep the same object. `dispose()` only frees its GPU buffers; three uploads the new ones on the
 * next frame.
 */
function unshare(geometry: BufferGeometry): void {
  const flat = geometry.toNonIndexed();
  geometry.dispose();
  geometry.setIndex(null);
  for (const name of Object.keys(geometry.attributes)) geometry.deleteAttribute(name);
  for (const [name, attribute] of Object.entries(flat.attributes)) geometry.setAttribute(name, attribute);
  geometry.clearGroups();
  for (const group of flat.groups) geometry.addGroup(group.start, group.count, group.materialIndex);
}

/** A mesh as Blender gets it: world-space geometry whose only texture coordinates are its light-map place. */
function exportCopy(mesh: Mesh, bake: boolean): Mesh {
  const material: unknown = mesh.material;
  const source = material instanceof MeshStandardMaterial ? material : new MeshStandardMaterial();
  const geometry = new BufferGeometry();
  const world = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
  mesh.updateWorldMatrix(true, false);
  world.applyMatrix4(mesh.matrixWorld);
  geometry.setAttribute('position', world.getAttribute('position'));
  geometry.setAttribute('normal', world.getAttribute('normal'));
  const lightUv = world.getAttribute('uv1');
  if (bake && lightUv) geometry.setAttribute('uv', lightUv);
  const colours = world.getAttribute('color');
  if (source.vertexColors && colours) geometry.setAttribute('color', colours);
  const copy = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: new Color(source.color),
      vertexColors: source.vertexColors && Boolean(colours),
      roughness: 1,
      metalness: 0,
    }),
  );
  copy.userData = { bake };
  return copy;
}

/** The scene Blender bakes, as GLB bytes: the lit meshes (`extras.bake` true) and the occluders, all in world space. */
export async function exportBakeScene({ lit, occluders }: BakeMeshes): Promise<ArrayBuffer> {
  const scene = new Scene();
  for (const mesh of lit) scene.add(exportCopy(mesh, true));
  for (const mesh of occluders) scene.add(exportCopy(mesh, false));
  const result = await new GLTFExporter().parseAsync(scene, { binary: true });
  if (!(result instanceof ArrayBuffer)) throw new Error('the bake export did not come out as GLB');
  return result;
}
