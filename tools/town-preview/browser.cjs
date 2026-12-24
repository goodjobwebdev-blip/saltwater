const {join} = require('node:path');
const {chromium, webkit, expect} = require('@playwright/test');
const server = require('./serve.cjs');
const sizes = [['desktop',1280,800], ['portrait',390,844], ['landscape',844,390]];

async function tour(browser, size, width, height) {
  const touch = size !== 'desktop';
  const page = await browser.newPage({viewport:{width,height}, hasTouch:touch, isMobile:touch});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('requestfailed', req => errors.push(req.url()));
  page.setDefaultTimeout(8000);
  const button = name => page.getByRole('button', {name, exact:true});
  const tap = (target, options) => touch ? target.tap(options) : target.click(options);
  const captain = () => page.locator('#gold').boundingBox();
  const menu = page.getByRole('dialog');
  async function capture(name) {
    if (browser.browserType() === chromium && process.argv.includes('--screenshots')) {
      await page.screenshot({path:join(__dirname, 'screenshots', name+'.png')});
    }
  }
  async function checkSigns(names) {
    for (const name of [...names, 'To jungle', 'To ship']) {
      const sign = button(name).locator('span');
      await expect(sign).toBeInViewport({ratio:1});
      await tap(sign, {trial:true});
    }
  }

  await page.goto('http://127.0.0.1:' + server.address().port + '/');
  await page.evaluate(() => document.fonts.ready);
  await expect(button('Roseport')).toHaveAttribute('aria-pressed','true');
  await checkSigns(['Tavern','Shop','Port master','Shipyard']);
  if (size === 'desktop') await capture('roseport');

  const quay = await captain();
  await tap(button('Tavern'));
  await expect(page.locator('#status')).toContainText('Walking');
  await expect.poll(async () => (await captain()).y).toBeLessThan(quay.y - 10);
  if (touch) await tap(button('Pause'));
  else await page.keyboard.press('Space');
  const stopped = await captain();
  await tap(button('Shop').locator('span'));
  await expect(page.locator('#status')).toContainText('Shop queued');
  await expect(menu).toBeHidden();
  if (size === 'portrait') await capture('shop-route');
  expect(await captain()).toEqual(stopped);
  await tap(button('Resume'));
  await expect(menu).toHaveAccessibleName('Shop', {timeout:8000});
  await expect(menu).toContainText('Sample services');
  const door = await captain(), shop = await button('Shop').boundingBox();
  expect(Math.abs(door.x+door.width/2 - shop.x-shop.width/2)).toBeLessThan(2);
  expect(Math.abs(door.y+door.height/2 - shop.y-shop.height)).toBeLessThan(2);
  await tap(button('Browse cargo'));
  await expect(menu).toContainText('cloth');
  if (touch) await tap(button('Back to street'));
  else await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  expect(await captain()).toEqual(door);

  // The north fork in Roseport (world 941768) is due south of the gate.
  await tap(button('Tavern'));
  const position = await page.evaluate(() => ({x:view.x(0), y:view.y(-21)}));
  await tap(page.locator('#town'), {position});
  await expect(page.locator('#status')).toContainText('Walking · Road');
  await expect(button('Hold')).toBeHidden();
  await expect(menu).toBeHidden();
  expect(Math.abs((await captain()).x + door.width/2 - position.x)).toBeLessThan(3);

  await tap(button('Brinebay'));
  await tap(button('Jungle gate'));
  await checkSigns(['Tavern','Shop','Port master','Church']);
  expect((await captain()).y).toBeLessThan(height/2);
  if (size === 'landscape') await capture('brinebay');
  await tap(button('Church'));
  await expect(menu).toBeHidden();
  await expect(menu).toHaveAccessibleName('Church', {timeout:8000});
  await tap(button('Close'));
  await tap(button('To jungle'));
  await expect(page.locator('#status')).toContainText('The road leads into the jungle');
  await tap(button('Quay'));
  await tap(button('To ship'));
  await expect(page.locator('#status')).toContainText('Board your ship');
  if (size === 'portrait') {
    await page.setViewportSize({width:370, height});
    await expect(button('Port master').locator('span')).toBeInViewport({ratio:1});
  }
  expect(await page.evaluate(() => [localStorage.length, sessionStorage.length])).toEqual([0,0]);
  expect(errors).toEqual([]);
  await page.close();
  console.log(browser.browserType().name(), size, 'passed');
}

server.listen(0, '127.0.0.1', async () => {
  try {
    for (const engine of [chromium, webkit]) {
      const browser = await engine.launch();
      try {
        for (const size of sizes) await tour(browser, ...size);
      } finally { await browser.close(); }
    }
  } finally { server.close(); }
});
