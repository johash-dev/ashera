import { BoxGeometry, SphereGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { LIGHTMAP_PADDING, lightmapAtlas } from './lightmapAtlas';

/** A geometry's triangles as one flat list of corner positions (non-indexed), as the atlas takes them. */
function corners(
  geometry: BoxGeometry | SphereGeometry,
  offset: readonly [number, number, number] = [0, 0, 0],
) {
  const flat = geometry.toNonIndexed().getAttribute('position');
  const out = new Float32Array(flat.count * 3);
  for (let i = 0; i < flat.count; i++) {
    out[i * 3] = flat.getX(i) + offset[0];
    out[i * 3 + 1] = flat.getY(i) + offset[1];
    out[i * 3 + 2] = flat.getZ(i) + offset[2];
  }
  return out;
}

/** Each chart's rectangle in texels, from the uvs of the triangles it holds. */
function chartRects(uvs: Float32Array, chartOfTriangle: Int32Array, size: number) {
  const rects = new Map<number, [number, number, number, number]>();
  for (let t = 0; t < chartOfTriangle.length; t++) {
    const chart = chartOfTriangle[t] ?? -1;
    const rect = rects.get(chart) ?? [Infinity, Infinity, -Infinity, -Infinity];
    for (let c = 0; c < 3; c++) {
      const u = (uvs[(t * 3 + c) * 2] ?? 0) * size;
      const v = (uvs[(t * 3 + c) * 2 + 1] ?? 0) * size;
      rect[0] = Math.min(rect[0], u);
      rect[1] = Math.min(rect[1], v);
      rect[2] = Math.max(rect[2], u);
      rect[3] = Math.max(rect[3], v);
    }
    rects.set(chart, rect);
  }
  return [...rects.values()];
}

describe('lightmapAtlas', () => {
  const size = 256;
  const box = corners(new BoxGeometry(2, 1, 3));
  const ball = corners(new SphereGeometry(1, 16, 12), [5, 0, 0]);
  const atlas = lightmapAtlas([box, ball], size);

  it('gives every corner of every mesh a place inside the image', () => {
    expect(atlas.uvs).toHaveLength(2);
    expect(atlas.uvs[0]).toHaveLength((box.length / 3) * 2);
    for (const uvs of atlas.uvs) for (const value of uvs) expect(value).toBeGreaterThanOrEqual(0);
    for (const uvs of atlas.uvs) for (const value of uvs) expect(value).toBeLessThanOrEqual(1);
  });

  it('gives each flat side of a box its own chart', () => {
    expect(new Set(atlas.charts[0]).size).toBe(6);
  });

  it('never lets two charts overlap, padding included', () => {
    const rects = atlas.uvs.flatMap((uvs, mesh) =>
      chartRects(uvs, atlas.charts[mesh] ?? new Int32Array(), size).map((rect) => ({ mesh, rect })),
    );
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const [a, b] = [rects[i]?.rect, rects[j]?.rect];
        if (!a || !b) continue;
        const apart =
          a[2] + LIGHTMAP_PADDING <= b[0] ||
          b[2] + LIGHTMAP_PADDING <= a[0] ||
          a[3] + LIGHTMAP_PADDING <= b[1] ||
          b[3] + LIGHTMAP_PADDING <= a[1];
        expect(apart).toBe(true);
      }
    }
  });

  it('keeps one texel size everywhere: a side twice as long takes twice the texels', () => {
    const rects = chartRects(atlas.uvs[0] ?? new Float32Array(), atlas.charts[0] ?? new Int32Array(), size);
    const spans = rects.map(([u0, v0, u1, v1]) => Math.max(u1 - u0, v1 - v0)).sort((a, b) => a - b);
    // A 2 × 1 × 3 ft box: its sides' longer edges are 2, 2, 3, 3, 3 and 3 ft.
    const perFoot = (spans[5] ?? 0) / 3;
    expect(spans.map((span) => span / perFoot)).toEqual(
      [2, 2, 3, 3, 3, 3].map((ft) => expect.closeTo(ft, 4)),
    );
    expect(atlas.texelFeet).toBeCloseTo(3 / (spans[5] ?? 1), 6);
  });

  it('lays out the same meshes the same way every time, with the same fingerprint', () => {
    const again = lightmapAtlas([box, ball], size);
    expect(again.uvs).toEqual(atlas.uvs);
    expect(again.texelFeet).toBe(atlas.texelFeet);
    expect(again.fingerprint).toBe(atlas.fingerprint);
  });

  it('changes its fingerprint when one shape changes, even with the same number of charts', () => {
    const longer = corners(new BoxGeometry(2, 1.1, 3));
    const changed = lightmapAtlas([longer, ball], size);
    expect(changed.chartCount).toBe(atlas.chartCount);
    expect(changed.fingerprint).not.toBe(atlas.fingerprint);
  });
});
