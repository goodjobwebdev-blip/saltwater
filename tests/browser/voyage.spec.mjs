import { test, expect, activate, button, capture, newVoyage } from './fixtures.mjs';

// Canvas positions are fractions of the visible map, in CSS pixels.
async function pointAt(canvas, x, y) {
  const { width, height } = await canvas.evaluate(c => ({ width: c.clientWidth, height: c.clientHeight }));
  await activate(canvas, { x: width * x, y: height * y });
}

async function sail(page, island) {
  // Both worlds start with Fairwind to the northwest and wilderness to the northeast.
  const { width, height } = page.viewportSize();
  const portrait = height > width;
  const west = portrait ? 0.15 : 0.26;
  await pointAt(page.locator('#ocean'), island === 'Fairwind' ? west : 1 - west, portrait ? 0.4 : 0.28);
  await expect(page.locator('#action')).toContainText(island);
  await expect(button(page, 'Stop')).toBeVisible();
  await expect(button(page, 'Go ashore')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#action')).toContainText(island);
}

async function land(page, island) {
  await sail(page, island);
  await activate(button(page, 'Go ashore'));
  await expect(button(page, 'Board ship')).toBeVisible();
  await expect(page.locator('#inset')).toBeVisible();
}

async function openMap(page, island) {
  await activate(page.locator('#inset'));
  await expect(page.getByRole('dialog')).toHaveAccessibleName(island);
  const chart = page.getByLabel('Island chart');
  await expect(chart).toBeVisible();
  await chart.scrollIntoViewIfNeeded();
  return chart;
}

test('loads the sea and HUD, pauses, resumes and records the world', async ({ page }) => {
  const assets = new Set();
  page.on('response', response => {
    if (response.ok()) assets.add(new URL(response.url()).pathname);
  });
  await newVoyage(page, 374994);
  const fonts = await page.evaluate(async () => (await document.fonts.load('16px Salt')).length);
  expect(fonts).toBeGreaterThan(0);
  for (const file of [
    'style.css', 'saltwind.woff', 'world.js', 'art.js', 'game.js', 'jungle.js', 'trails.js',
    'rivers.js', 'combat.js', 'specialists.js', 'veterans.js', 'rescue.js', 'jungledraw.js', 'view.js',
    'town.css', 'town.js', 'towndraw.js', 'townmap.js', 'townvisit.js',
  ]) {
    expect(assets).toContain('/saltwater/' + file);
  }

  const ocean = page.locator('#ocean');
  await expect(ocean).toBeVisible();
  // Sample a scaled frame to reject blank or solid canvases without a golden image.
  await expect.poll(() => ocean.evaluate(canvas => {
    const sample = document.createElement('canvas').getContext('2d');
    sample.drawImage(canvas, 0, 0, 32, 24);
    return new Set(new Uint32Array(sample.getImageData(0, 0, 32, 24).data.buffer)).size;
  })).toBeGreaterThan(10);
  for (const name of ['Captain and crew', 'Sea chart', "Captain's log", 'Pause', 'Center view']) {
    await expect(button(page, name)).toBeVisible();
    await expect(button(page, name)).toBeInViewport();
  }
  await capture(page, 'sea');

  const dialog = page.getByRole('dialog');
  await activate(button(page, 'Pause'));
  await expect(dialog).toHaveAccessibleName('Voyage paused');
  await expect(dialog).toContainText('World 374994');
  await activate(button(page, 'Resume'));
  await expect(dialog).toBeHidden();
  await activate(button(page, "Captain's log"));
  await expect(dialog).toContainText('World 374994');
  await activate(button(page, 'Close'));
  await expect(dialog).toBeHidden();
});

test('sails to Fairwind and buys timber at the market', async ({ page }) => {
  await newVoyage(page, 374994);
  await sail(page, 'Fairwind');
  await activate(button(page, 'Visit port'));
  const market = page.getByRole('dialog', { name: 'Fairwind' });
  await expect(market).toBeVisible();
  await activate(market.getByRole('button', { name: /^Buy Timber for / }));
  await expect(market.getByRole('status')).toContainText('Bought timber');
  await expect(market).toContainText('Timber × 1');
  await capture(page, 'port');
  await activate(button(page, 'Close'));
  await expect(button(page, '1 of 24 cargo spaces used')).toBeVisible();
});

test('Bo follows a paused order to the Briar Cay camp after reload', async ({ page }) => {
  await newVoyage(page, 374994);
  await land(page, 'Briar Cay');
  await capture(page, 'shore');
  await activate(button(page, 'Pause'));
  await expect(page.locator('#notices')).toContainText('Paused');
  await activate(page.getByRole('button', { name: /^Bo •/ }));
  const selected = page.locator('#orders .unit.selected');
  await expect(selected).toHaveCount(1);
  await expect(selected).toHaveAccessibleName(/^Bo •/);

  const chart = await openMap(page, 'Briar Cay');
  await capture(page, 'island-chart');
  // The visible question mark at the chart maker's camp, near (-326, 167).
  await pointAt(chart, 0.215, 0.727);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button(page, 'Resume')).toBeVisible();
  await capture(page, 'tactical-pause');

  // The save exposes individual orders that the HUD only draws on the canvas.
  const orders = () => page.evaluate(() => JSON.parse(localStorage.getItem('saltwind-v1'))
    .party.filter(m => m.route.length).map(({ name, x, y, route }) => ({ name, x, y, route })));
  const queued = await orders();
  expect(queued.map(m => m.name)).toEqual(['Bo']);

  await page.reload();
  await expect(button(page, 'Resume')).toBeVisible();
  expect(await orders()).toEqual(queued);
  await openMap(page, 'Briar Cay');
  await activate(button(page, 'Close'));
  await expect(page.getByRole('dialog')).toBeHidden();
  await activate(button(page, 'Resume'));
  await expect(page.getByRole('dialog', { name: 'The stranded chart maker' }))
    .toBeVisible({ timeout: 20_000 });
  await expect(page.getByRole('dialog')).toContainText('Two trails');
  await activate(page.getByRole('button', { name: /Take his survey/ }));
  await openMap(page, 'Briar Cay');
  await expect(page.locator('#chartInfo')).toContainText('Watchtower');
  await capture(page, 'trail-fork');
});

test('Driftwood Atoll rejects a move into deep river water', async ({ page }) => {
  await newVoyage(page, 52690);
  await land(page, 'Driftwood Atoll');
  await activate(button(page, 'Pause'));
  const chart = await openMap(page, 'Driftwood Atoll');
  // Mid-channel at approximately (43, 0), between the bridge and ford.
  await pointAt(chart, 0.534, 0.5);
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(page.locator('#notices')).toContainText('Deep water');
  await expect(page.locator('#notices')).toContainText('bridge or ford');
});

test('Fairwind specialists scout Briar Cay and stabilize Kit after boarding', async ({ page }) => {
  test.setTimeout(130_000);
  await newVoyage(page, 374994);
  await sail(page, 'Fairwind');
  await activate(button(page, 'Visit port'));
  await activate(button(page, 'Crew'));
  const port = page.getByRole('dialog');
  await expect(port).toContainText('Normal weapon range');
  await expect(port).toContainText('One dressing per inn rest');
  await expect(button(page, 'Hire sailor for 35 gold')).toBeEnabled();
  await capture(page, 'recruits');
  await activate(button(page, 'Hire scout for 50 gold'));
  await activate(button(page, 'Hire medic for 60 gold'));
  await expect(button(page, 'Hire sailor for 35 gold')).toBeDisabled();
  await activate(button(page, 'Close'));
  await expect(button(page, '10 gold')).toBeVisible();

  await activate(button(page, 'Sea chart'));
  const chart = page.locator('#chart');
  await chart.scrollIntoViewIfNeeded();
  await pointAt(chart, .594, .415); // Briar Cay from Fairwind, landing at (-300, -6).
  await activate(button(page, 'Set course'));
  await activate(button(page, 'Go ashore'));
  const scout = page.getByRole('button', { name: /^Mar • Scout/ });
  const medic = page.getByRole('button', { name: /^Juno • Medic • 1 dressing/ });
  await activate(scout);
  await activate(button(page, 'Hold Fire (F)'));
  await expect(scout).toHaveAccessibleName(/Holding fire/);
  await expect(scout.locator('.badge.scout')).toHaveCSS('position', 'absolute');
  await expect(medic.locator('.badge.medic')).toBeVisible();
  await pointAt(await openMap(page, 'Briar Cay'), .308, .354); // (-220, -107)
  // The patrol site (-159, -155) is beyond ordinary sight.
  await expect.poll(() => page.evaluate(() => {
    const save = JSON.parse(localStorage.getItem('saltwind-v1'));
    return save.land[save.moor].loot.find(l => l.kind === 'patrol').seen;
  }), { timeout: 25_000 }).toBe(true);
  await capture(page, 'scouting');

  await activate(page.getByRole('button', { name: /^Kit •/ }));
  await activate(button(page, 'Hold Fire (F)'));
  await pointAt(await openMap(page, 'Briar Cay'), .361, .289);
  await activate(button(page, 'Resume')); // Guard spotted Kit.
  await expect(page.getByRole('button', { name: /^Kit • 0 HP/ })).toBeDisabled({ timeout: 20_000 });
  await activate(button(page, 'Board ship'));
  await activate(button(page, 'Go ashore'));
  await activate(medic);
  await activate(button(page, 'Treat Kit • 0 HP • Cutlass'));
  await expect(page.locator('#orders')).toContainText('Juno treating Kit');
  await activate(button(page, 'Pause'));
  const progress = () => page.evaluate(() => JSON.parse(localStorage.getItem('saltwind-v1'))
    .party[6].treatment.elapsed);
  const elapsed = await progress();
  expect(elapsed).toBeGreaterThan(0);
  await page.reload();
  expect(await progress()).toBe(elapsed);
  await expect(scout).toBeVisible();
  await expect(medic).toBeVisible();
  await expect(page.locator('#orders')).toContainText('Juno treating Kit');
  await activate(button(page, 'Resume'));
  await capture(page, 'treatment');
  await expect(button(page, 'Kit • 1 HP • Cutlass')).toBeEnabled();
  await expect(page.getByRole('button', { name: /^Juno • Medic • No dressing/ })).toBeVisible();
  await expect(page.locator('#orders')).not.toContainText('Juno treating Kit');
});
