// One child process per landing. Load the same scripts in the same order as index.html.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { gameScripts } = require('./scripts.cjs');

const factor = Number(process.argv[2]);
const voyage = process.argv.slice(3);
assert([3, 6].includes(factor) && voyage.length);
const dist = path.resolve(__dirname, '../../dist');
const scripts = gameScripts(fs.readFileSync(path.join(dist, 'index.html'), 'utf8'));
const game = scripts.map(name => fs.readFileSync(path.join(dist, name), 'utf8')).join('\n');

// As in check-river-chart.cjs, keep saves in memory and disable drawing and timers.
const noop = () => {};
const controls = new Map(), storage = new Map();
function querySelector(key) {
  if (!controls.has(key)) controls.set(key, element());
  return controls.get(key);
}
function element() {
  const ctx = { setTransform: noop, fillRect: noop, translate: noop, rotate: noop, save: noop, restore: noop };
  return {
    classList: { toggle: noop }, append: noop, addEventListener: noop, setAttribute: noop,
    querySelector, querySelectorAll: () => [], getContext: () => ctx
  };
}
const run = new Function('document', 'window', 'localStorage', 'devicePixelRatio',
  'setInterval', 'requestAnimationFrame', 'assert', 'voyage', 'factor',
  game + '\nreturn (' + probe.toString() + ')(voyage);');
const result = run(
  { body: element(), querySelector, createElement: element, addEventListener: noop },
  { addEventListener: noop, innerWidth: 810, innerHeight: 520 },
  { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
  1, noop, noop, assert, voyage, factor);
console.log(JSON.stringify(result));

function probe(legs) {
  assert.equal(typeof setupRescue, 'function', 'Missing setupRescue. Check rescue.js in dist/index.html');
  // The control replays the original generator. Factor 6 uses the live default.
  if (factor === 3) newShoreSpec = () => ({ generation: 1, shoreScale: 3 });
  start(941768);
  const target = isles.find(i => i.name === legs.at(-1));
  assert(target);
  if (!S.seen.includes(target.id)) assert.equal(riverDiscovery(target), null);
  const course = [];
  for (const name of legs) {
    const i = isles.find(i => i.name === name);
    assert(i, name);
    sail(null, i);
    course.push({ name, seed: i.seed, x: i.x, y: i.y, route: S.ship.route.slice() });
    for (let k = 0; k < 2000 && S.ship.route.length; k++) sailTick(1 / 30);
    assert.equal(here(), i, 'Failed to arrive at ' + name);
    assert(!S.ship.route.length && seaFree(S.ship.x, S.ship.y));
  }
  assert.deepEqual(S.land, {});
  const arrival = copyPos(S.ship);
  const eligible = riverEligible(target), roll = riverRoll(target);
  const before = riverDiscovery(target);
  assert.equal(before, eligible && roll ? 'possible' : null);

  // Observe the real sprite path, including the preview cache and its invalidation.
  const paint = riverMouths;
  let pixels = [];
  riverMouths = (ctx, i, attempt) => paint({
    fillRect(x, y) { pixels.push({ x, y }); }
  }, i, attempt);
  seaIslandArt(target);
  assert.equal(pixels.length, 0);

  const startTime = performance.now();
  land();
  const landingMs = performance.now() - startTime;
  const e = currentLand(), river = active.river;
  assert(S.ashore && saveOK);
  assert.equal(e.shoreScale, factor);
  assert.equal(e.generation, factor === 3 ? 1 : 2);
  assert.equal(active.rx, target.rx * factor);
  assert.equal(active.ry, target.ry * factor);
  assert.equal(riverEligible(active), eligible);
  assert.equal(Boolean(river), Boolean(e.river));
  const after = riverDiscovery(target);
  assert.equal(after, river ? 'confirmed' : null);
  assert(!river || before === 'possible');

  // Use the actual spawn, which land() may move away from an unsafe beach.
  const home = S.start;
  assert.equal(dist(home, lead()), 0);
  function routeTo(a, b, closed, expected) {
    const t = performance.now();
    const waypoints = landRoute(a, b, closed);
    const ms = performance.now() - t;
    assert(waypoints.length && dist(waypoints.at(-1), b) === 0, 'Missing or partial route');
    const crossed = new Set();
    for (const end of waypoints) {
      assert(shoreClear(active, a, end, closed), 'Obstructed segment');
      const n = Math.max(1, Math.ceil(dist(a, end) * 5));
      for (let j = 0; j <= n; j++) {
        const x = a.x + (end.x - a.x) * j / n, y = a.y + (end.y - a.y) * j / n;
        const k = active.terrain(x, y);
        assert(active.z(x, y) >= 0 && k !== DEEP, 'Left land or cut through deep water');
        if (k === BRIDGE || k === FORD) crossed.add(k);
      }
      a = end;
    }
    if (closed) assert.deepEqual([...crossed], [expected]);
    return { waypoints, ms };
  }
  const outbound = [], returns = [];
  for (const site of e.loot) {
    outbound.push(routeTo(home, site).ms);
    returns.push(routeTo(site, home).ms);
  }
  const routes = [...outbound, ...returns];
  const routeMs = routes.reduce((sum, ms) => sum + ms, 0);
  const worstMs = Math.max(...routes);
  if (river) {
    for (const [crossing, kind, closed] of [[river.bridge, BRIDGE, FORD], [river.ford, FORD, BRIDGE]]) {
      assert.equal(active.terrain(crossing.x, crossing.y), kind);
      routeTo(home, river.goal, closed, kind);
      routeTo(river.goal, home, closed, kind);
    }
  }

  // Two single-sailor orders. Walk a copy without fights, pauses or party separation.
  function sample(branch) {
    const unit = copyPos(home), sites = e.loot;
    const unseen = new Set([...sites, ...e.cover].filter(p => !p.seen));
    const unvisited = new Set(sites), crossings = new Set();
    const camp = sites.find(p => p.kind === 'camp'), chest = sites.find(p => p.kind === 'chest');
    let ticks = 0, campTick, last = 0, previous = 'spawn', gap = 0, stretch;
    function event(label) {
      if (ticks - last > gap) {
        gap = ticks - last;
        stretch = previous + ' → ' + label;
      }
      previous = label;
      last = ticks;
    }
    const goals = branch ? branch.map(index => sites[index]) : [camp, chest];
    for (const goal of goals) {
      unit.route = routeTo(unit, goal).waypoints;
      while (unit.route.length) {
        assert(++ticks < 30000 && shorePace(unit) > 0, 'Walk stalled');
        walkShore(unit, 19 / 30 * shorePace(unit));
        for (const p of unseen) if (dist(unit, p) < LANDMARK_SIGHT) {
          unseen.delete(p);
          event('see ' + (p.kind || 'cover'));
        }
        const k = active.terrain(unit.x, unit.y);
        if ((k === BRIDGE || k === FORD) && !crossings.has(k)) {
          crossings.add(k);
          event(k === BRIDGE ? 'bridge' : 'ford');
        }
        for (const p of unvisited) if (dist(unit, p) <= 6) {
          unvisited.delete(p);
          event(p.kind);
          if (p === camp) campTick = ticks;
        }
        if (dist(unit, goal) <= 6) break;
      }
      assert(dist(unit, goal) <= 6);
    }
    return { camp: campTick / 30, total: ticks / 30, gap: gap / 30, stretch };
  }
  const walk = sample();
  const ridge = e.trails && sample(e.trails.ridge);
  const hollow = e.trails && sample([...e.trails.hollow, 0]);

  function checkArt() {
    pixels = [];
    seaIslandArt(here());
    if (!active.river) {
      assert.equal(pixels.length, 0);
      return;
    }
    const ends = new Set();
    for (const { x, y } of pixels) {
      const d = here().z(x, y);
      assert(d >= -2.5 && d <= 7 && active.river.tile(x * active.shoreScale, y * active.shoreScale), 'Misaligned mouth');
      if (Math.abs(d) < 1) ends.add(Math.sign(active.river.vertical ? y : x));
    }
    assert.deepEqual(ends, new Set([-1, 1]), 'Missing river mouth');
  }
  checkArt();
  const firstPaint = pixels;
  save();
  restore();
  assert(saveOK && paused && S.ashore && here().seed === target.seed);
  assert.deepEqual(currentLand(), e);
  assert.deepEqual(active.river?.bridge, river?.bridge);
  assert.deepEqual(active.river?.ford, river?.ford);
  assert.equal(riverDiscovery(here()), after);
  checkArt();
  assert.deepEqual(pixels, firstPaint);
  embark();
  assert.equal(riverDiscovery(here()), after);

  function span(radius, z) {
    let lo = -radius, hi = radius;
    while (lo < 0 && z(lo) < 0) lo++;
    while (hi > 0 && z(hi) < 0) hi--;
    return hi - lo;
  }
  const i = shoreIsland(target);
  const wilderness = isles.filter(base => !base.town);
  return {
    name: target.name, course, arrival, factor: e.shoreScale, generation: e.generation, home, walk, ridge, hollow, landingMs, routeMs, worstMs,
    width: 2 * i.w + 1, height: 2 * i.h + 1, fogScale: FOG_SCALE,
    eastWest: span(i.w, x => i.z(x, 0)), northSouth: span(i.h, y => i.z(0, y)),
    sites: e.loot.map(p => p.kind), outbound: outbound.length, returns: returns.length,
    eligible, roll, before, after, attempt: e.river,
    bridge: river && copyPos(river.bridge), ford: river && copyPos(river.ford),
    guarded: e.bands.some(b => b.name === 'Bridge watch'),
    vertical: river?.vertical, pixels: pixels.length,
    wilderness: wilderness.length,
    eligibleCount: wilderness.filter(base => riverEligible(base)).length,
    hintCount: wilderness.filter(base => riverEligible(base) && riverRoll(base)).length
  };
}
