#!/usr/bin/env node
/**
 * Checks a production build made for GitHub Pages (`vite build --base=/ashera/`) before it is published:
 * every script and style in index.html, and the models' base path in the bundle, sit under the base.
 * Served from the wrong path, the public site would be a blank page. See docs/adr/0006-public-site-and-phones.md.
 *
 *   node scripts/pages-check.mjs [distDir] [base]     defaults: dist /ashera/
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

/** The src/href URLs in an HTML page that are site-relative but not under `base`. */
export function urlsOutsideBase(html, base) {
  return [...html.matchAll(/\b(?:src|href)="([^"]*)"/g)]
    .map((match) => match[1])
    .filter((url) => url.startsWith('/') && !url.startsWith('//') && !url.startsWith(base));
}

function check(dist, base) {
  const problems = urlsOutsideBase(readFileSync(join(dist, 'index.html'), 'utf8'), base).map(
    (url) => `index.html: ${url} is not under ${base}`,
  );
  const assets = join(dist, 'assets');
  const bundles = readdirSync(assets).filter((name) => name.endsWith('.js'));
  if (!bundles.some((name) => readFileSync(join(assets, name), 'utf8').includes(`${base}models/`))) {
    problems.push(`assets: no script loads models from ${base}models/`);
  }
  for (const model of readdirSync('public/models')) {
    if (!existsSync(join(dist, 'models', model))) problems.push(`models: ${model} missing from the build`);
  }
  return problems;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [dist = 'dist', base = '/ashera/'] = process.argv.slice(2);
  const problems = check(dist, base);
  for (const problem of problems) console.error(`pages-check: ${problem}`);
  if (problems.length > 0) process.exit(1);
  console.log(`pages-check: build in ${dist} is served under ${base}`);
}
