import { test, expect, activate, button, capture, newVoyage } from './fixtures.mjs';

async function chartOrder(page, x, y) {
  await activate(page.locator('#controls [data-do=chart]'));
  const chart = page.locator('#chart');
  await chart.scrollIntoViewIfNeeded();
  const bounds = await chart.evaluate(c => ({ width: c.clientWidth, height: c.clientHeight }));
  await activate(chart, { x: bounds.width * x, y: bounds.height * y });
}

test('Bo ransoms and escorts the Turtle Atoll prisoner across the ford', async ({ page }) => {
  // Two real-time crossings plus the promotion and reboarding checks can
  // exceed five minutes on desktop WebKit. Each walk has its own deadline.
  test.setTimeout(420_000);
  await newVoyage(page, 941768);
  // Sail directly to Emerald Bay and then the uncharted coast south of Brinebay.
  for (const [x, y, name] of [[.587, .418, 'Emerald Bay'], [.666, .755, 'Turtle Atoll']]) {
    await chartOrder(page, x, y);
    await activate(button(page, 'Set course'));
    await expect(button(page, 'Go ashore')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('#action')).toContainText(name);
  }
  await activate(button(page, 'Go ashore'));
  await activate(page.getByRole('button', { name: /^Bo •/ }));
  // Skirt the ridge patrol to the south. Pass the guarded bridge by
  // crossing at the ford (56, 152) between these two clearings.
  async function walkToBank(x) {
    await chartOrder(page, .5 + x / 1246, .69);
    await expect.poll(() => page.evaluate(x => {
      const bo = JSON.parse(localStorage.getItem('saltwind-v1')).party[2];
      return !bo.route.length && Math.hypot(bo.x - x, bo.y - 152) < 12;
    }, x), { timeout: 80_000 }).toBe(true);
  }
  await walkToBank(-114);
  await walkToBank(108);
  await capture(page, 'ford');
  // Approach the outpost at (295, -37) from the south. First sight pauses.
  await chartOrder(page, .736, .454);
  await expect(button(page, 'Pay 25 gold')).toBeEnabled({ timeout: 45_000 });
  await capture(page, 'rescue-discovery');
  await activate(button(page, 'Pay 25 gold'));
  await expect(button(page, '95 gold')).toBeVisible();
  // The initial tap was on uncharted ground. Aim at the now visible pink
  // dot to finish the approach, including on narrow, rounded touch screens.
  await chartOrder(page, .736, .454);
  await activate(button(page, 'Resume'));
  await expect(page.locator('.objective')).toContainText('Escort with Bo');
  await capture(page, 'rescue-escort');
  const beach = button(page, 'Send selected crew to the landing beach');
  await activate(button(page, 'Resume'));
  await walkToBank(108);
  await walkToBank(-114);
  await activate(beach);
  // Check that cancelling departure and reloading preserve Bo's walking order.
  await activate(button(page, 'Board ship'));
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Leave the prisoner?');
  await activate(button(page, 'Continue escort'));
  await page.reload();
  await expect(page.locator('.objective')).toContainText('Escort with Bo');
  await expect(button(page, '95 gold')).toBeVisible();
  await activate(button(page, 'Resume'));
  await expect(button(page, '170 gold')).toBeVisible({ timeout: 85_000 });
  await expect(beach).toBeHidden();

  // Bo did the escort. The crew who waited at the beach earn nothing.
  const promote = page.getByRole('button', { name: /Promote Bo/ });
  await expect(promote).toBeVisible();
  await page.reload();
  await activate(promote);
  const crew = page.getByRole('dialog', { name: 'Your crew' });
  await expect(crew.getByText('0/3 XP', { exact: false })).toHaveCount(4);
  await expect(crew).toContainText('3 XP • Promotion ready');
  await expect(crew.getByRole('button', { name: /^Teach Bo / })).toHaveCount(2);
  await expect(crew.getByRole('button', { name: /^Teach Bo Marksman/ })).toBeInViewport();
  await capture(page, 'promotion');
  await activate(crew.getByRole('button', { name: /^Teach Bo Marksman/ }));
  await expect(crew).toContainText('3 XP • Marksman');
  await expect(crew.getByRole('button', { name: /^Teach / })).toHaveCount(0);
  await activate(button(page, 'Close'));
  await expect(promote).toHaveCount(0);
  await activate(button(page, 'Board ship'));
  await activate(button(page, 'Go ashore'));
  await expect(button(page, '170 gold')).toBeVisible();
  await expect(page.locator('.objective')).toHaveCount(0);
  await page.reload();
  await activate(button(page, 'Captain and crew'));
  await expect(crew).toContainText('3 XP • Marksman');
  await expect(crew).not.toContainText('Promotion ready');
});
