#!/usr/bin/env node
/**
 * Bakes the Room's light in Blender (docs/adr/0007-baked-light.md) and writes the light maps and their record.
 * Usage: npm run bake-light [-- http://localhost:5173]
 * Needs the dev server running and Blender 5.x (set BLENDER to its path if it is not the default install).
 *
 * 1. Opens the app and asks it for the scene to bake (`window.__ASHERA__.exportBake`).
 * 2. Runs scripts/blender/bake_light.py in Blender, which writes the light maps; only when it succeeds do they
 *    replace public/light/light-map-*.png.
 * 3. Writes src/scene/bakeRecord.json: what the bake was made from, the atlas and where each light's map is.
 */
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';

const [baseUrl = 'http://localhost:5173'] = process.argv.slice(2);
const BLENDER = process.env.BLENDER ?? 'C:/Program Files/Blender Foundation/Blender 5.3/blender.exe';
const WORK = resolve('.scratch/bake');
const OUT = resolve('public/light');
const RECORD = resolve('src/scene/bakeRecord.json');
/** Bake quality and the lamp power Blender bakes with (the app rescales it): chosen for the look. */
const SAMPLES = 256;
const WATTS = 400;

const MAPS = `${WORK}/maps`;
rmSync(WORK, { recursive: true, force: true });
mkdirSync(MAPS, { recursive: true });

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
await page.goto(`${baseUrl}/?view=overview`);
await page.waitForFunction(() => globalThis.__ASHERA__?.ready === true && globalThis.__ASHERA__?.exportBake);
const exported = await page.evaluate(async () => {
  const { glb, ...rest } = await globalThis.__ASHERA__.exportBake();
  let binary = '';
  for (const byte of new Uint8Array(glb)) binary += String.fromCharCode(byte);
  return { glb: btoa(binary), ...rest };
});
await browser.close();

const scene = `${WORK}/scene.glb`;
const result = `${WORK}/result.json`;
const job = `${WORK}/job.json`;
writeFileSync(scene, Buffer.from(exported.glb, 'base64'));
writeFileSync(
  job,
  JSON.stringify({
    scene,
    result,
    outDir: MAPS,
    size: exported.atlas.size,
    samples: SAMPLES,
    watts: WATTS,
    padding: exported.atlas.padding,
    lights: exported.lights,
  }),
);
console.log(`Baking ${exported.lights.length} light(s) into a ${exported.atlas.size}² atlas…`);
const started = Date.now();
const run = spawnSync(
  BLENDER,
  ['-b', '--factory-startup', '--python', 'scripts/blender/bake_light.py', '--', job],
  { stdio: ['ignore', 'pipe', 'inherit'], encoding: 'utf8' },
);
if (run.status !== 0) {
  console.error(run.stdout);
  throw new Error(`Blender failed (exit ${run.status})`);
}
const baked = JSON.parse(readFileSync(result, 'utf8'));
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
for (const file of baked.images) copyFileSync(`${MAPS}/${file}`, `${OUT}/${file}`);
writeFileSync(
  RECORD,
  `${JSON.stringify({ inputs: exported.inputs, atlas: exported.atlas, images: baked.images, lights: baked.lights }, null, 2)}\n`,
);
spawnSync(`npx prettier --write "${RECORD}"`, { stdio: 'ignore', shell: true }); // the repo's JSON style
console.log(
  `Done in ${Math.round((Date.now() - started) / 1000)} s: ${baked.images.join(', ')} and ${RECORD}`,
);
