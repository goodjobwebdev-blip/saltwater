const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');

// Load the same two classic scripts as the page, without canvas or storage.
const source = ['../../dist/world.js', '../../dist/town.js'].map(file =>
  readFileSync(join(__dirname, file), 'utf8')).join('\n');
const {world, makeTown, townRoute, walkTown} = new Function(source + '\nreturn {world, makeTown, townRoute, walkTown}')();

// A 100 ms frame must cover the same distance around a corner as six
// 60 Hz frames. A longer stall must not teleport the captain to the door.
for (const frames of [[.1], Array(6).fill(1/60), [2]]) {
  const captain = {x:0, y:0, route:[{x:2, y:0}, {x:2, y:10}]};
  for (const elapsed of frames) walkTown(captain, elapsed);
  assert.deepEqual(captain, {x:2, y:4, route:[{x:2, y:10}]});
}

const worlds = [941768, 374994, 52690, 1, 21, 100, 314159, 999999];
let ports = 0, visits = 0;
for (const seed of worlds) {
  const towns = world(seed).filter(i => i.town).map(makeTown);
  assert(towns.length >= 2);
  assert.deepEqual(towns, world(seed).filter(i => i.town).reverse().map(makeTown).reverse());
  if (seed === 941768) {
    const [rose, brine] = towns;
    assert.deepEqual([rose.name, rose.seed, brine.name, brine.seed],
      ['Roseport', 997223133, 'Brinebay', 563200551]);
    assert.notDeepEqual(rose.streets, brine.streets);
    assert(rose.buildings.some(b => b.label === 'Shipyard'));
    assert(brine.buildings.some(b => b.label === 'Church'));
  }
  for (const town of towns) {
    ports++;
    const labels = new Set(town.buildings.map(b => b.label));
    for (const name of ['Tavern','Shop','Port master']) assert(labels.has(name));
    assert.equal(labels.size, 4);
    for (const start of [town.gate, town.quay]) {
      trace(town, start, start === town.gate ? town.quay : town.gate);
      for (const {door} of town.buildings) {
        trace(town, start, door);
        trace(town, door, start);
        visits++;
      }
    }
    const [a,b] = town.streets[0];
    const mid = {x:(a.x+b.x)/2, y:(a.y+b.y)/2};
    assert.deepEqual(townRoute(town, mid, a), [a]);
    trace(town, mid, town.buildings[1].door);
    assert.deepEqual(townRoute(town, mid, {x:500,y:500}), []);
  }
}
console.log(worlds.length, 'worlds,', ports, 'repeatable ports,', visits, 'entrance-to-door round trips passed.');

// Independently sample each leg, including the last step. Reject partial
// paths, shortcuts through grass and movement inside the house footprints.
function trace(town, from, to) {
  const path = townRoute(town, from, to);
  assert.deepEqual(path.at(-1), to);
  for (const end of path) {
    const n = Math.max(1, Math.ceil(Math.hypot(end.x-from.x, end.y-from.y)*2));
    for (let i=0; i<=n; i++) {
      const x = from.x+(end.x-from.x)*i/n, y = from.y+(end.y-from.y)*i/n;
      const distance = p => Math.hypot(x-p.x,y-p.y);
      assert(town.streets.some(([a,b]) =>
        distance(a)+distance(b) <= Math.hypot(a.x-b.x,a.y-b.y)+1e-8), 'left street');
      for (const {door} of town.buildings) {
        assert(Math.abs(x-door.x)>21 || y>=door.y || y<door.y-30, 'entered building');
      }
    }
    from = end;
  }
}
