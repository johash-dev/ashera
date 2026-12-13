import { expect, test, type Page } from '@playwright/test';

async function openView(page: Page, view: string): Promise<string[]> {
  const errors: string[] = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));
  await page.goto(`/?view=${view}`);
  await page.waitForFunction(() => window.__ASHERA__?.ready === true);
  return errors;
}

test('app boots with the room loaded and no console errors', async ({ page }) => {
  const errors = await openView(page, 'overview');
  await expect(page.getByTestId('scene-canvas').locator('canvas')).toBeVisible();
  const state = await page.evaluate(() => window.__ASHERA__);
  expect(state?.room).toEqual({ width: 10, depth: 9, ceilingHeight: 9.5 });
  expect(errors).toEqual([]);
});

test('?view= selects a camera preset', async ({ page }) => {
  await openView(page, 'top');
  await expect(page.getByTestId('view-label')).toHaveText('Top-down plan');
  expect(await page.evaluate(() => window.__ASHERA__?.view)).toBe('top');
});

test('walls are built around their openings, with beams', async ({ page }) => {
  await openView(page, 'overview');
  const state = await page.evaluate(() => window.__ASHERA__);
  expect(state?.pieces).toEqual({ north: 1, east: 1, south: 2, west: 4 });
  expect(state?.beams).toEqual(['west', 'south', 'east']);
});

test('the door is fixed open at 90 degrees', async ({ page }) => {
  await openView(page, 'overview');
  expect(await page.evaluate(() => window.__ASHERA__?.door)).toEqual({ openAngleDeg: 90 });
});

test('all five fittings are drawn', async ({ page }) => {
  await openView(page, 'overview');
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.fittings)).toBe(5);
});

test('the TV stand is drawn at its real size, hung on the TV wall, the 55″ TV and soundbar at its west end, the PS5 in its shelf', async ({
  page,
}) => {
  await openView(page, 'overview');
  const items = await page.evaluate(() => window.__ASHERA__?.items);
  expect(items?.map((item) => item.type)).toEqual([
    'tv-stand',
    'tv-55',
    'ps5',
    'soundbar',
    'desk',
    'monitor',
    'pc-tower',
    'keyboard',
    'mouse',
    'gaming-chair',
    'sofa',
    'rug',
    'pegboard',
    'headphones',
    'shelf',
    'frame',
    'frame',
    'frame',
  ]);
  expect(items?.[0]).toEqual({
    type: 'tv-stand',
    size: [8, 1.5, 1],
    position: [0, 1.25, -3.9375], // back on the ¾ in Slat panel face
    facing: 'south',
  });
  const [, tv, ps5, soundbar] = items ?? [];
  expect(tv?.size[0]).toBeCloseTo(48.4 / 12);
  expect((tv?.position[0] ?? 0) - (tv?.size[0] ?? 0) / 2).toBeCloseTo(-4 + 3 / 12); // 3 in from the stand's west end
  expect(soundbar?.size[0]).toBe(2.5);
  expect(soundbar?.position[0]).toBeCloseTo(tv?.position[0] ?? NaN); // centred in front of the TV
  expect(ps5?.size[1]).toBeCloseTo(14.1 / 12); // PS5 upright
  // In the open shelf: between the cabinet (5.8 ft from the west end) and the 1 in end panel, on the bottom slab.
  expect(ps5?.position[0]).toBeCloseTo((-4 + 5.8 + 4 - 1 / 12) / 2);
  expect((ps5?.position[1] ?? 0) - (ps5?.size[1] ?? 0) / 2).toBeCloseTo(0.5 + 1 / 12);
  expect(await page.evaluate(() => window.__ASHERA__?.tvSize)).toBe(55);
});

test('the desk stands against the east wall, facing west, between the TV stand and the Door', async ({
  page,
}) => {
  await openView(page, 'right');
  const desk = await page.evaluate(() => window.__ASHERA__?.items.find((item) => item.type === 'desk'));
  // 2 ft deep off the east wall (x = 5), its 4 ft run starting at the TV stand's front (z = -3.4375).
  expect(desk).toEqual({ type: 'desk', size: [4, 2.5, 2], position: [4, 1.25, -1.4375], facing: 'west' });
});

test('the sofa stands on the south wall from the window corner, facing north', async ({ page }) => {
  await openView(page, 'left');
  const sofa = await page.evaluate(() => window.__ASHERA__?.items.find((item) => item.type === 'sofa'));
  // Three 1.9 ft seats: 5.7 ft from the window wall (x = -5), 3 ft deep off the south wall (z = 4.5).
  expect(sofa?.facing).toBe('north');
  expect(sofa?.size[0]).toBeCloseTo(5.7);
  expect(sofa?.size.slice(1)).toEqual([2.5, 3]);
  expect(sofa?.position[0]).toBeCloseTo(-5 + 5.7 / 2);
  expect(sofa?.position.slice(1)).toEqual([1.25, 3]);
});

test('the pegboard hangs on the east wall above the desk, facing west', async ({ page }) => {
  await openView(page, 'right');
  const board = await page.evaluate(() => window.__ASHERA__?.items.find((item) => item.type === 'pegboard'));
  // 4 × 2 ft, 1 in deep off the east wall (x = 5), centred on the desk (z = -1.4375), bottom edge 4½ ft up.
  expect(board?.size).toEqual([4, 2, 1 / 12]);
  expect(board?.position[0]).toBeCloseTo(5 - 1 / 24);
  expect(board?.position[1]).toBeCloseTo(5.5);
  expect(board?.position[2]).toBeCloseTo(-1.4375);
  expect(board?.facing).toBe('west');
});

test('the headphones and shelf hang on the pegboard’s front face, headphones north, shelf south', async ({
  page,
}) => {
  await openView(page, 'right');
  const items = await page.evaluate(() => window.__ASHERA__?.items);
  const headphones = items?.find((item) => item.type === 'headphones');
  const shelf = items?.find((item) => item.type === 'shelf');
  expect(headphones?.size).toEqual([7 / 12, 8 / 12, 3.5 / 12]);
  expect(shelf?.size).toEqual([1, 1 / 12, 4 / 12]);
  // Their backs touch the board's front face (x = 5 - 1/12).
  expect((headphones?.position[0] ?? 0) + 3.5 / 24).toBeCloseTo(5 - 1 / 12);
  expect((shelf?.position[0] ?? 0) + 4 / 24).toBeCloseTo(5 - 1 / 12);
  expect(headphones?.position[2]).toBeCloseTo(-1.4375 - 4 / 3); // north third
  expect(shelf?.position[2]).toBeCloseTo(-1.4375 + 4 / 3); // south third
  expect(shelf?.position[1]).toBeCloseTo(5.5);
  expect([headphones?.facing, shelf?.facing]).toEqual(['west', 'west']);
});

const framesOnPage = (page: Page) =>
  page.evaluate(() =>
    window.__ASHERA__?.items
      .filter((item) => item.type === 'frame')
      .map(({ size, position, facing }) => ({ size, position, facing })),
  );

test('three frames hang on the south wall', async ({ page }) => {
  await openView(page, 'overview');
  const frames = await framesOnPage(page);
  // 1 × 1½ ft × 1 in, bottom edge 4 ft up, backs on the south wall (z = 4.5), centred 2¾ ft east of the window wall (x = -2.25).
  expect(frames).toHaveLength(3);
  expect(frames?.[1]?.position[0]).toBeCloseTo(-2.25);
  expect(frames?.[1]?.position[1]).toBeCloseTo(4.75);
  expect(frames?.[1]?.position[2]).toBeCloseTo(4.5 - 1 / 24);
  expect(frames?.[0]?.facing).toBe('north');
});

const tvWidth = (page: Page) =>
  page.evaluate(
    () => window.__ASHERA__?.items.find((item) => item.type === 'tv-55' || item.type === 'tv-65')?.size[0],
  );

test('the Header TV button switches the TV between 55″ and 65″', async ({ page }) => {
  const errors = await openView(page, 'overview');
  const button = page.getByTestId('tv-size');
  await expect(button).toHaveText('TV 55″');
  await button.click();
  await expect(button).toHaveText('TV 65″');
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.tvSize)).toBe(65);
  expect(await tvWidth(page)).toBeCloseTo(57 / 12);
  await button.click();
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.tvSize)).toBe(55);
  expect(await tvWidth(page)).toBeCloseTo(48.4 / 12);
  expect(errors).toEqual([]);
});

test('?tv=65 loads the 65″ TV', async ({ page }) => {
  await page.goto('/?view=overview&tv=65');
  await page.waitForFunction(() => window.__ASHERA__?.ready === true);
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.tvSize)).toBe(65);
  await expect(page.getByTestId('tv-size')).toHaveText('TV 65″');
  expect(await tvWidth(page)).toBeCloseTo(57 / 12);
});

const VIEWS = [
  { id: 'overview', label: 'Overview' },
  { id: 'top', label: 'Top-down plan' },
  { id: 'entrance', label: 'Entrance' },
  { id: 'window', label: 'Window' },
  { id: 'left', label: 'Left' },
  { id: 'right', label: 'Right' },
];

for (const { id, label } of VIEWS) {
  test(`?view=${id} loads the ${label} View with no console errors`, async ({ page }) => {
    const errors = await openView(page, id);
    await expect(page.getByTestId('view-label')).toHaveText(label);
    expect(await page.evaluate(() => window.__ASHERA__?.view)).toBe(id);
    await expect.poll(() => page.evaluate(() => window.__ASHERA__?.drawCalls)).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });
}

test('each View button switches the View and the Header label', async ({ page }) => {
  const errors = await openView(page, 'overview');
  for (const { id, label } of [...VIEWS].reverse()) {
    await page.getByRole('button', { name: label, exact: true }).click();
    await expect(page.getByTestId('view-label')).toHaveText(label);
    expect(await page.evaluate(() => window.__ASHERA__?.view)).toBe(id);
    await expect(page.getByRole('button', { name: label, exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  }
  expect(errors).toEqual([]);
});

test('switching View keeps the room facts, such as the drawn fittings', async ({ page }) => {
  await openView(page, 'overview');
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.fittings)).toBe(5);
  await page.getByRole('button', { name: 'Window', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.view)).toBe('window');
  expect(await page.evaluate(() => window.__ASHERA__?.fittings)).toBe(5);
});

test('the photo Views stand inside the Room, so Cutaway hides nothing', async ({ page }) => {
  await openView(page, 'overview');
  await page.getByRole('button', { name: 'Window', exact: true }).click();
  await expect
    .poll(() => page.evaluate(() => window.__ASHERA__?.hidden))
    .toEqual({ walls: [], ceiling: false });
});

test('the scene stays within the draw-call budget', async ({ page }) => {
  const errors = await openView(page, 'overview');
  await expect.poll(() => page.evaluate(() => window.__ASHERA__?.drawCalls)).toBeGreaterThan(0);
  expect(await page.evaluate(() => window.__ASHERA__?.drawCalls)).toBeLessThan(100);
  expect(errors).toEqual([]);
});

test('cutaway hides the surfaces facing an outside camera', async ({ page }) => {
  await openView(page, 'overview');
  await page.waitForFunction(() => window.__ASHERA__?.hidden?.ceiling === true);
  expect(await page.evaluate(() => window.__ASHERA__?.hidden)).toEqual({
    walls: ['south', 'west'],
    ceiling: true,
  });

  await openView(page, 'top');
  await page.waitForFunction(() => window.__ASHERA__?.hidden?.ceiling === true);
  expect(await page.evaluate(() => window.__ASHERA__?.hidden?.walls)).toEqual([]);
});

test('cutaway follows the camera while orbiting', async ({ page }) => {
  await openView(page, 'overview');
  await page.waitForFunction(() => window.__ASHERA__?.hidden?.ceiling === true);
  const canvas = page.getByTestId('scene-canvas').locator('canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('canvas has no bounding box');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 400, box.y + box.height / 2, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(() => page.evaluate(() => window.__ASHERA__?.hidden?.walls))
    .not.toEqual(['south', 'west']);
});

for (const view of ['overview', 'top', 'entrance', 'window', 'left', 'right']) {
  test(`${view} view matches baseline @visual`, async ({ page }) => {
    await openView(page, view);
    await page.waitForTimeout(500); // let the first frames settle
    await expect(page).toHaveScreenshot(`${view}.png`);
  });
}

test('overview with the 65″ TV matches baseline @visual', async ({ page }) => {
  await page.goto('/?view=overview&tv=65');
  await page.waitForFunction(() => window.__ASHERA__?.ready === true);
  await page.waitForTimeout(500); // let the first frames settle
  await expect(page).toHaveScreenshot('overview-tv65.png');
});

test('switching the ceiling light off and on changes the picture', async ({ page }) => {
  const errors = await openView(page, 'overview');
  const canvas = page.getByTestId('scene-canvas');
  const setCeilingLight = (on: boolean) =>
    page.evaluate((value) => window.__ASHERA__?.setLight?.('ceiling-light', { on: value }), on);
  // Frames are drawn on demand, so wait for the new frame by polling the picture until it differs.
  const lit = await canvas.screenshot();
  await setCeilingLight(false);
  await expect.poll(async () => (await canvas.screenshot()).equals(lit)).toBe(false);
  await setCeilingLight(true);
  await expect.poll(async () => (await canvas.screenshot()).equals(lit)).toBe(true);
  expect(errors).toEqual([]);
});
