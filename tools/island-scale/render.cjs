// Optional browser measurements, using the existing Playwright installation.
// No real profile, server, network requests or changes to the game scripts.
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const path = require('node:path');
const assert = require('node:assert/strict');

async function measure(page, legs) {
  return page.evaluate(async legs => {
    start(941768);
    resetWorld();
    for (const name of legs) {
      sail(null, isles.find(i => i.name === name));
      for (let n = 0; S.ship.route.length && n < 2000; n++) sailTick(1 / 30);
      if (here()?.name !== name) throw new Error('Failed to arrive at ' + name);
    }
    const startTime = performance.now();
    land();
    const landed = performance.now();
    draw();
    const first = performance.now();
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    while (active.pending.length) await nextFrame();
    const ready = performance.now();
    const frames = [];
    let last = await nextFrame();
    for (let j = 0; j < 60; j++) {
      const now = await nextFrame();
      frames.push(now - last);
      last = now;
    }
    frames.sort((a, b) => a - b);
    return {
      land: landed - startTime, firstDraw: first - landed, tilesReady: ready - landed,
      frameMedian: frames[29], frameP95: frames[56],
    };
  }, legs);
}

async function run() {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(pathToFileURL(path.resolve(__dirname, '../../dist/index.html')).href);
    console.log('Chromium ' + browser.version() + ' · 1280 × 800 · medians of three trials (ms)');
    for (const legs of [['Palm Bay'], ['Emerald Bay', 'Turtle Atoll'], ['Roseport']]) {
      const trials = [];
      for (let j = 0; j < 3; j++) trials.push(await measure(page, legs));
      console.log(legs.at(-1), Object.fromEntries(Object.keys(trials[0]).map(key =>
        [key, trials.map(t => t[key]).sort((a, b) => a - b)[1].toFixed(1)])));
    }
    if (process.argv.includes('--screenshots')) {
      const capture = async name => {
        await page.waitForFunction(() => active.img && !active.pending.length);
        await page.screenshot({ path: path.join(__dirname, 'screenshots', name + '.png') });
      };
      // Keep navigation and interaction rules live, advancing movement at
      // 30 Hz between orders instead of waiting for each walk in real time.
      await page.evaluate(() => {
        selectUnit(2);
        const e = currentLand();
        order(e.loot[e.trails.ridge[0]]);
        for (let n = 0; n < 300 && !modal; n++) shoreTick(1 / 30);
        if (modal !== 'encounter') throw new Error('Missed the first camp');
        chooseEvent('map');
      });
      await page.waitForFunction(() => !active.pending.length);
      await page.evaluate(() => show('chart'));
      await capture('roseport-fork');
      await page.evaluate(() => {
        closeModal();
        const e = currentLand();
        for (const k of e.trails.ridge.slice(1, -1)) {
          order(e.loot[k]);
          for (let n = 0; n < 1500 && lead().route.length; n++) shoreTick(1 / 30);
          if (!e.loot[k].done) throw new Error('Missed ' + e.loot[k].kind);
        }
      });
      await capture('watchtower');
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => show('chart'));
      await capture('return-trail');
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
