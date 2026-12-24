import { test, expect, activate, button, capture, newVoyage } from './fixtures.mjs';

const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem('saltwind-v1')));
const captain = page => page.locator('#gold').boundingBox();
const click = (page, name) => activate(button(page, name));

async function dock(page, name) {
  // World 941768, the two charted anchor icons northwest and southeast of spawn.
  const [x,y] = name === 'Roseport' ? [.399,.446] : [.620,.586];
  await click(page, 'Sea chart');
  const chart = page.getByLabel('World chart');
  const box = await chart.boundingBox();
  await activate(chart, { x: box.width*x, y: box.height*y });
  await expect(page.locator('#chartInfo')).toContainText(name);
  await click(page, 'Set course');
  await expect(button(page, 'Enter town')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('#action')).toContainText(name);
}

async function enter(page, specialty) {
  const before = await saved(page);
  await click(page, 'Enter town');
  await expect(page.locator('#gold')).toBeVisible();
  for (const label of ['Tavern', 'Shop', 'Port master', specialty, 'Board ship']) {
    await expect(button(page, label).locator('span')).toBeInViewport({ ratio: 1 });
  }
  expect(await saved(page)).toMatchObject({ day: before.day, clock: before.clock, ship: before.ship });
}

async function visit(page, name) {
  await click(page, name);
  await expect(page.getByRole('dialog')).toHaveAccessibleName(name);
}

async function board(page) {
  const { day, clock, moor, ship } = await saved(page);
  await click(page, 'Board ship');
  await expect(button(page, 'Enter town')).toBeVisible();
  const after = await saved(page);
  expect(after).toMatchObject({ day, clock, moor, ship });
  expect(after.town).toBeUndefined();
}

async function reloadIdle(page) {
  const before = await saved(page);
  const position = await captain(page);
  await page.reload();
  await expect(page.locator('#gold')).toBeVisible();
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(button(page, 'Hold position (H)')).toBeDisabled();
  await expect(page.locator('#course')).toBeHidden();
  expect(await captain(page)).toEqual(position);
  expect(await saved(page)).toEqual(before);
}

test('Roseport redirects a paused visit, trades, equips and hires once across reloads', async ({ page }) => {
  test.setTimeout(75_000);
  await newVoyage(page, 941768);
  await dock(page, 'Roseport');
  await click(page, 'Visit port');
  const dialog = page.getByRole('dialog');
  const buy = dialog.getByRole('button', { name: /^Buy Timber for / });
  const price = await buy.getAttribute('aria-label');
  await click(page, 'Close');
  await enter(page, 'Shipyard');
  expect((await saved(page)).town).toEqual({ x: -6, y: 73 });
  await capture(page, 'roseport');

  const quay = await captain(page);
  await click(page, 'Tavern');
  await expect.poll(async () => (await captain(page)).y).toBeLessThan(quay.y - 10);
  if (test.info().project.use.hasTouch) await click(page, 'Pause');
  else await page.keyboard.press('Space');
  const stopped = await captain(page);
  await activate(button(page, 'Shop').locator('span'));
  await expect(page.locator('#town-status')).toContainText('Shop queued');
  await expect(dialog).toBeHidden();
  await capture(page, 'shop-route');
  expect(await captain(page)).toEqual(stopped);
  await click(page, 'Resume');
  await expect(dialog).toHaveAccessibleName('Shop');
  expect((await saved(page)).town).toEqual({ x: 71, y: -30 });
  await expect(buy).toHaveAttribute('aria-label', price);
  await activate(buy);
  await expect(dialog).toContainText('Timber × 1');
  const gold = 120 - Number(price.split(' ').at(-1));
  expect((await saved(page)).gold).toBe(gold);
  await capture(page, 'shop');
  await reloadIdle(page);
  await visit(page, 'Shop');
  await click(page, 'Equipment');
  await activate(button(page, 'Pistol 40').first());
  await expect(dialog.getByRole('status')).toContainText('Kit now carries a pistol');
  expect((await saved(page)).gold).toBe(gold - 40);
  await reloadIdle(page);

  await visit(page, 'Tavern');
  await expect(button(page, 'Rest 10')).toBeDisabled();
  await expect(button(page, 'Hire sailor for 35 gold')).toBeEnabled();
  await expect(button(page, 'Hire scout for 50 gold')).toBeEnabled();
  await click(page, 'Hire medic for 60 gold');
  await expect(dialog.getByRole('status')).toContainText('joined your crew as a medic');
  const hired = await saved(page);
  expect(hired.party).toHaveLength(6);
  expect(hired.party[5]).toMatchObject({ role: 'medic', dressing: true });
  expect(hired.gold).toBe(gold - 40 - 60);
  await reloadIdle(page);
  await visit(page, 'Shipyard');
  const door = await captain(page);
  await click(page, 'Close');
  expect(await captain(page)).toEqual(door);
  await board(page);
  await page.reload();
  await click(page, 'Visit port');
  await expect(dialog).toContainText('Timber × 1');
  await click(page, 'Crew');
  await expect(dialog).toContainText('6 of 8 berths filled');
  await expect(dialog).toContainText('Mar • Medic • 1 dressing');
  expect((await saved(page)).party[1].gun).toBe(true);
});

test('street orders cancel visits and the port masters share a single delivery', async ({ page }) => {
  test.setTimeout(90_000);
  await newVoyage(page, 941768);
  await dock(page, 'Roseport');
  // One ordinary landing and one shift put Roseport on day 3, offering Brinebay.
  await click(page, 'Go ashore');
  await click(page, 'Board ship');
  await enter(page, 'Shipyard');
  const quay = await captain(page);
  await click(page, 'Shop');
  await expect.poll(async () => (await captain(page)).y).toBeLessThan(quay.y - 10);
  await click(page, 'Pause');
  await reloadIdle(page);
  await click(page, 'Tavern');
  await click(page, 'Hold position (H)');
  await expect(page.locator('#course')).toBeHidden();

  // Roseport's north junction (0, -21) lies 6% of the way from the
  // tavern doorstep (-69, -27) to the quay (-6, 73) in screen height.
  const tavern = await button(page, 'Tavern').boundingBox();
  const doorY = tavern.y + tavern.height;
  await click(page, 'Shipyard');
  await activate(page.locator('#town'), {
    x: page.viewportSize().width / 2, y: doorY + .06 * (quay.y + quay.height / 2 - doorY),
  });
  await expect(page.locator('#town-status')).toContainText('Walking · Road');
  await expect(button(page, 'Hold position (H)')).toBeDisabled();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect(Math.abs((await saved(page)).town.x)).toBeLessThan(2);

  await visit(page, 'Port master');
  await click(page, 'Work');
  await expect(button(page, 'Work')).toBeDisabled();
  expect(await saved(page)).toMatchObject({ day: 3, gold: 134 });
  await expect(page.getByRole('dialog')).toContainText('To Brinebay');
  await click(page, 'Accept');
  const job = (await saved(page)).job;
  expect(job.id).toBe(3);
  await click(page, 'Show chart');
  await expect(page.locator('#chartInfo')).toContainText('Board ship first');
  await expect(button(page, 'Set course')).toHaveCount(0);
  await click(page, 'Close');
  await reloadIdle(page);
  await board(page);
  await click(page, 'Visit port');
  await click(page, 'Jobs');
  await expect(button(page, 'Work')).toBeDisabled();
  await expect(page.getByRole('dialog')).toContainText('To Brinebay');
  await click(page, 'Close');

  await dock(page, 'Brinebay');
  await expect(button(page, 'Deliver parcel')).toBeVisible();
  await enter(page, 'Church');
  expect((await saved(page)).town).toEqual({ x: -22, y: 73 });
  await capture(page, 'brinebay');
  await visit(page, 'Church');
  await click(page, 'Close');
  await visit(page, 'Port master');
  await click(page, 'Deliver');
  await expect(page.getByRole('status')).toContainText('Delivered');
  expect(await saved(page)).toMatchObject({ job: null, gold: 134 + job.reward });
  await capture(page, 'delivery');
  await reloadIdle(page);
  await board(page);
  await expect(button(page, 'Visit port')).toBeVisible();
  await expect(button(page, 'Deliver parcel')).toHaveCount(0);
});

async function leaveTown(page) {
  await visit(page, 'Jungle gate');
  await click(page, 'Leave town');
  await expect(page.locator('#inset')).toBeVisible();
  await expect(button(page, 'Enter town')).toBeVisible();
}

async function boardExpedition(page, before) {
  await click(page, 'Board ship');
  await expect(button(page, 'Go ashore')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Visit port')).toBeVisible();
  const after = await saved(page);
  expect(after).toMatchObject({
    day: before.day + 1, ship: before.ship, clock: before.clock, moor: before.moor, ashore: false,
  });
  expect(after.town).toBeUndefined();
  return after;
}

test('Roseport gate suspends one expedition across reloads, a purchase and quay boarding', async ({ page }) => {
  test.setTimeout(100_000);
  await newVoyage(page, 941768);
  await dock(page, 'Roseport');
  await click(page, 'Visit port');
  await click(page, 'Jobs');
  await click(page, 'Accept');
  await click(page, 'Close');
  const before = await saved(page);
  await enter(page, 'Shipyard');
  await visit(page, 'Jungle gate');
  await click(page, 'Stay in town');
  await capture(page, 'roseport-inland-gate');
  const gate = (await saved(page)).town;
  expect((await saved(page)).land).toEqual({});
  await leaveTown(page);
  const shore = await saved(page);
  expect(shore).toMatchObject({ day: before.day, job: before.job, ashore: true });
  expect(shore.land[shore.moor].beach).toEqual(shore.start);
  expect(shore.party[0]).not.toMatchObject(shore.start);
  await capture(page, 'roseport-road');
  await page.reload();
  await expect(button(page, 'Resume')).toBeVisible();
  await expect(button(page, 'Enter town')).toBeVisible();
  expect((await saved(page)).start).toEqual(shore.start);
  await click(page, 'Enter town');
  await expect(button(page, 'Shipyard')).toBeVisible();
  expect((await saved(page)).town).toMatchObject(gate);
  await reloadIdle(page);
  await visit(page, 'Shop');
  const buy = page.getByRole('button', { name: /^Buy Timber for / });
  const price = Number((await buy.getAttribute('aria-label')).split(' ').at(-1));
  await activate(buy);
  await reloadIdle(page);
  const after = await boardExpedition(page, before);
  expect(after).toMatchObject({ start: shore.start, gold: before.gold - price, cargo: [1,0,0,0], job: before.job });
  expect(after.land).toEqual(shore.land);
});

for (const viaQuay of [true, false]) {
  const exit = viaQuay ? 'quay' : 'jungle';
  test('Brinebay beach to gate and back to the ship via the ' + exit, async ({ page }) => {
    test.setTimeout(150_000);
    await newVoyage(page, 941768);
    await dock(page, 'Brinebay');
    const before = await saved(page);
    await click(page, 'Go ashore');
    const landing = await saved(page);
    if (!viaQuay) await activate(page.getByRole('button', { name: /^Captain Sol •/ }));
    await activate(page.locator('#inset'));
    await expect(button(page, 'To gate')).toBeEnabled();
    await capture(page, 'brinebay-map');
    await click(page, 'To gate');
    if (!viaQuay) {
      await expect(button(page, 'Regroup')).toBeVisible({ timeout: 55_000 });
      await expect(page.locator('.objective')).toContainText('Kit, Bo, Nell, Pip');
      await expect(button(page, 'Enter town')).toHaveCount(0);
      await capture(page, 'brinebay-regroup');
      await click(page, 'Regroup');
    }
    await expect(button(page, 'Enter town')).toBeVisible({ timeout: 55_000 });
    await click(page, 'Enter town');
    await expect(button(page, 'Church')).toBeVisible();
    const inside = await saved(page);
    expect(inside).toMatchObject({ start: landing.start, day: before.day });
    if (!viaQuay) {
      await reloadIdle(page);
      await leaveTown(page);
      await capture(page, 'brinebay-road');
      const outside = await saved(page);
      expect(outside).toMatchObject({ start: landing.start, day: before.day });
      expect(outside.land[before.moor].beach).toEqual(landing.land[before.moor].beach);
      expect(outside.land[before.moor].explored).toEqual(expect.arrayContaining(inside.land[before.moor].explored));
      expect(outside.land[before.moor].loot).toEqual(inside.land[before.moor].loot);
    }
    const after = await boardExpedition(page, before);
    expect(after.start).toEqual(landing.start);
  });
}
