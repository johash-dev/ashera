import { BoxGeometry, Group, Mesh, MeshBasicMaterial, MeshStandardMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { bakeMeshes, layOutLightMaps } from './bakeMeshes';

function scene() {
  const box = new BoxGeometry(1, 1, 1);
  const plain = new Mesh(box, new MeshStandardMaterial());
  const twin = new Mesh(box, new MeshStandardMaterial());
  twin.position.x = 3;
  const glass = new Mesh(box, new MeshStandardMaterial({ transparent: true, opacity: 0.3 }));
  const card = new Mesh(box, new MeshBasicMaterial());
  const glowing = new Mesh(box, new MeshStandardMaterial({ emissive: '#ff8800', emissiveIntensity: 1 }));
  const screenMaterial = new MeshStandardMaterial();
  screenMaterial.userData.noBake = true;
  const screen = new Mesh(box, screenMaterial);
  const root = new Group();
  root.add(plain, twin, glass, card, glowing, screen);
  return { root, plain, twin, glowing, screen };
}

describe('bakeMeshes', () => {
  it('lights plain solid meshes; glowing ones and screens only block light; glass and painted cards play no part', () => {
    const { root, plain, twin, glowing, screen } = scene();
    const { lit, occluders } = bakeMeshes(root);
    expect(lit).toEqual([plain, twin]);
    expect(occluders).toEqual([glowing, screen]);
  });
});

describe('layOutLightMaps', () => {
  it('gives every corner of every lit mesh a light-map place, and each of two meshes sharing a geometry its own', () => {
    const { root, plain, twin } = scene();
    const { atlas, copies } = layOutLightMaps(bakeMeshes(root).lit, 64);
    expect(plain.geometry).not.toBe(twin.geometry);
    expect(copies).toEqual([twin.geometry]);
    for (const mesh of [plain, twin]) {
      expect(mesh.geometry.index).toBeNull();
      expect(mesh.geometry.getAttribute('uv1').count).toBe(mesh.geometry.getAttribute('position').count);
    }
    expect(atlas.chartCount).toBe(12);
  });
});
