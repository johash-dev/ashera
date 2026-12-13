/**
 * The light-map atlas (ADR 0007): every lit surface of the Room gets its own patch of one square image, at one texel
 * size everywhere, so Blender can bake light into it and the app can read it back at the same place.
 *
 * Each mesh's triangles are grouped into charts (connected triangles facing nearly the same way), each chart is laid
 * flat along its first triangle's facing, and the charts are packed in rows. Pure and deterministic: the app and the
 * bake export lay out the same meshes the same way.
 */

/** The atlas image is this many texels square. */
export const LIGHTMAP_SIZE = 2048;

/** Texels of empty space round every chart, so light baked into one never bleeds into its neighbour. */
export const LIGHTMAP_PADDING = 4;

/** Triangles join a chart while they face within this angle of its first triangle. Chosen for the look. */
const CHART_ANGLE_RAD = (40 * Math.PI) / 180;
/** Corners closer than this (ft) count as the same point when finding a triangle's neighbours. */
const WELD = 1e-4;

export interface LightmapAtlas {
  /** Per mesh, two numbers (u, v, 0 to 1) per triangle corner, in the order the corners were given. */
  readonly uvs: readonly Float32Array[];
  /** Per mesh, the chart number of each triangle (numbered across all meshes). */
  readonly charts: readonly Int32Array[];
  /** How many feet one texel covers. */
  readonly texelFeet: number;
  /** How many charts were packed. */
  readonly chartCount: number;
  /** A fingerprint of every corner's place (to an eighth of a texel): equal layouts, equal fingerprints. */
  readonly fingerprint: string;
}

interface Chart {
  readonly mesh: number;
  readonly triangles: readonly number[];
  /** Flat (x, y) per corner of its triangles, in feet. */
  readonly flat: Float64Array;
  readonly width: number;
  readonly height: number;
}

type Vec = [number, number, number];

function corner(positions: Float32Array, index: number): Vec {
  return [positions[index * 3] ?? 0, positions[index * 3 + 1] ?? 0, positions[index * 3 + 2] ?? 0];
}

function sub(a: Vec, b: Vec): Vec {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function cross(a: Vec, b: Vec): Vec {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}

function dot(a: Vec, b: Vec): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function unit(a: Vec): Vec {
  const length = Math.hypot(...a);
  return length > 0 ? [a[0] / length, a[1] / length, a[2] / length] : [0, 0, 0];
}

function pointKey([x, y, z]: Vec): string {
  return `${Math.round(x / WELD)},${Math.round(y / WELD)},${Math.round(z / WELD)}`;
}

/** Groups one mesh's triangles into charts and lays each one flat. */
function meshCharts(positions: Float32Array, mesh: number): Chart[] {
  const triangleCount = Math.floor(positions.length / 9);
  const normals: Vec[] = [];
  const edges = new Map<string, number[]>();
  for (let t = 0; t < triangleCount; t++) {
    const [a, b, c] = [corner(positions, t * 3), corner(positions, t * 3 + 1), corner(positions, t * 3 + 2)];
    normals.push(unit(cross(sub(b, a), sub(c, a))));
    const keys = [pointKey(a), pointKey(b), pointKey(c)];
    for (let e = 0; e < 3; e++) {
      const [p, q] = [keys[e] ?? '', keys[(e + 1) % 3] ?? ''];
      const edge = p < q ? `${p}|${q}` : `${q}|${p}`;
      const list = edges.get(edge) ?? [];
      list.push(t);
      edges.set(edge, list);
    }
  }
  const neighbours: number[][] = Array.from({ length: triangleCount }, () => []);
  for (const list of edges.values()) {
    for (const t of list) for (const other of list) if (other !== t) neighbours[t]?.push(other);
  }

  const assigned = new Uint8Array(triangleCount);
  const cosLimit = Math.cos(CHART_ANGLE_RAD);
  const charts: Chart[] = [];
  for (let seed = 0; seed < triangleCount; seed++) {
    if (assigned[seed]) continue;
    const facing = normals[seed] ?? [0, 0, 1];
    const triangles = [seed];
    assigned[seed] = 1;
    for (let i = 0; i < triangles.length; i++) {
      for (const next of neighbours[triangles[i] ?? 0] ?? []) {
        if (assigned[next] || dot(normals[next] ?? facing, facing) < cosLimit) continue;
        assigned[next] = 1;
        triangles.push(next);
      }
    }
    // Lay the chart flat on the plane its first triangle faces.
    const across = unit(cross(Math.abs(facing[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], facing));
    const along = cross(facing, across);
    const flat = new Float64Array(triangles.length * 6);
    let [minX, minY, maxX, maxY] = [Infinity, Infinity, -Infinity, -Infinity];
    triangles.forEach((t, i) => {
      for (let c = 0; c < 3; c++) {
        const point = corner(positions, t * 3 + c);
        const [x, y] = [dot(point, across), dot(point, along)];
        flat[i * 6 + c * 2] = x;
        flat[i * 6 + c * 2 + 1] = y;
        [minX, minY, maxX, maxY] = [
          Math.min(minX, x),
          Math.min(minY, y),
          Math.max(maxX, x),
          Math.max(maxY, y),
        ];
      }
    });
    for (let i = 0; i < flat.length; i += 2) {
      flat[i] = (flat[i] ?? 0) - minX;
      flat[i + 1] = (flat[i + 1] ?? 0) - minY;
    }
    charts.push({ mesh, triangles, flat, width: maxX - minX, height: maxY - minY });
  }
  return charts;
}

/** A chart's size in texels at `texelFeet`, padding included. */
function texels(feet: number, texelFeet: number): number {
  return Math.ceil(feet / texelFeet) + 2 * LIGHTMAP_PADDING;
}

/** Packs the charts in rows, tallest first; the corner of each, or null when they do not fit in the image. */
function pack(charts: readonly Chart[], texelFeet: number, size: number): [number, number][] | null {
  const places: [number, number][] = [];
  let [x, y, rowHeight] = [0, 0, 0];
  for (const chart of charts) {
    const [w, h] = [texels(chart.width, texelFeet), texels(chart.height, texelFeet)];
    if (w > size) return null;
    if (x + w > size) [x, y, rowHeight] = [0, y + rowHeight, 0];
    if (y + h > size) return null;
    places.push([x, y]);
    x += w;
    rowHeight = Math.max(rowHeight, h);
  }
  return places;
}

/** FNV-1a over every mesh's corner count and each corner's place, rounded to an eighth of a texel. */
function fingerprint(uvs: readonly Float32Array[], size: number): string {
  let hash = 0x811c9dc5;
  const mix = (value: number) => {
    hash ^= value & 0xffff;
    hash = Math.imul(hash, 0x01000193) >>> 0;
    hash ^= value >>> 16;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };
  for (const mesh of uvs) {
    mix(mesh.length);
    for (const value of mesh) mix(Math.round(value * size * 8));
  }
  return hash.toString(16).padStart(8, '0');
}

/**
 * Lays out the meshes' triangles in one square image `size` texels wide, as finely as fits. Each mesh is given as
 * its triangles' corners in feet (x, y, z per corner, three corners per triangle, no shared corners).
 */
export function lightmapAtlas(meshes: readonly Float32Array[], size: number): LightmapAtlas {
  const charts = meshes
    .flatMap((positions, mesh) => meshCharts(positions, mesh))
    .map((chart, order) => ({ chart, order }))
    .sort((a, b) => b.chart.height - a.chart.height || b.chart.width - a.chart.width || a.order - b.order)
    .map(({ chart }) => chart);

  // The finest texel that still fits: grow it until everything packs, then halve the gap 30 times.
  let [fits, tooFine] = [1 / 64, 0];
  while (!pack(charts, fits, size)) [tooFine, fits] = [fits, fits * 2];
  for (let i = 0; i < 30; i++) {
    const middle = (fits + tooFine) / 2;
    if (pack(charts, middle, size)) fits = middle;
    else tooFine = middle;
  }
  const places = pack(charts, fits, size) ?? [];

  const uvs = meshes.map((positions) => new Float32Array((positions.length / 3) * 2));
  const chartOf = meshes.map((positions) => new Int32Array(Math.floor(positions.length / 9)));
  charts.forEach((chart, number) => {
    const [x, y] = places[number] ?? [0, 0];
    const target = uvs[chart.mesh];
    const owner = chartOf[chart.mesh];
    if (!target || !owner) return;
    chart.triangles.forEach((t, i) => {
      owner[t] = number;
      for (let c = 0; c < 3; c++) {
        target[(t * 3 + c) * 2] = (x + LIGHTMAP_PADDING + (chart.flat[i * 6 + c * 2] ?? 0) / fits) / size;
        target[(t * 3 + c) * 2 + 1] =
          (y + LIGHTMAP_PADDING + (chart.flat[i * 6 + c * 2 + 1] ?? 0) / fits) / size;
      }
    });
  });
  return {
    uvs,
    charts: chartOf,
    texelFeet: fits,
    chartCount: charts.length,
    fingerprint: fingerprint(uvs, size),
  };
}
