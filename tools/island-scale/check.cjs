// Quick regression check without the full comparison.
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { gameScripts } = require('./scripts.cjs');

// Other scripts may be added anywhere around the P06 scripts.
const index = fs.readFileSync(path.join(__dirname, '../../dist/index.html'), 'utf8');
const order = ['combat.js', 'rescue.js', 'jungledraw.js'];
assert.deepEqual(gameScripts(index).filter(name => order.includes(name)), order);

// An unfamiliar script should follow the page, even between existing scripts.
const html = `
  <script defer src="jungle.js"></script>
  <!-- <script src="unused.js"></script> -->
  <script src="https://example.org/external.js"></script>
  <script src='./new.js?v=1' defer></script>
  <script defer src="combat.js"></script>`;
assert.deepEqual(gameScripts(html), ['jungle.js', 'new.js', 'combat.js']);
assert.throws(() => gameScripts(''), /Missing jungle\.js/);
assert.throws(() => gameScripts(html + html), /Duplicate script/);
assert.throws(() => gameScripts('<script src="../outside.js"></script>'), /under dist/);

// Exercise the real loader and setupRescue on the first landing that failed in P06.
const probe = path.join(__dirname, 'probe.cjs');
const row = JSON.parse(execFileSync(process.execPath, [probe, 3, 'Roseport'], { encoding: 'utf8' }));
assert.equal(row.name, 'Roseport');
assert.equal(row.factor, 3);
assert.equal(row.generation, 1);
assert.deepEqual([row.eastWest, row.northSouth], [414, 256]);
for (const name of ['Roseport', 'Pearl Cay', 'Brinebay', 'Palm Bay']) {
  const live = JSON.parse(execFileSync(process.execPath, [probe, 6, name], { encoding: 'utf8' }));
  assert.equal(live.generation, 2);
  assert(live.walk.camp < 3, name + ' camp');
  for (const route of ['walk', 'ridge', 'hollow']) assert(live[route].gap <= 15, name + ' ' + route);
  if (name === 'Roseport') {
    assert.deepEqual(live.course, row.course);
    assert.deepEqual(live.arrival, row.arrival);
    assert.deepEqual([live.eastWest, live.northSouth], [830, 514]);
  }
}
console.log('Script order, matched approaches, landmark gaps, routes and reloads passed.');
