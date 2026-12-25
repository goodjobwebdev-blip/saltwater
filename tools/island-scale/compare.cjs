// Run from the repository root with node tools/island-scale/compare.cjs
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const voyages = [
  ['Roseport'],
  ['Palm Bay'],
  ['Pearl Cay'],
  ['Brinebay'],
  ['Emerald Bay', 'Turtle Atoll'],
  ['Emerald Bay', 'Orchid Cay'],
  ['Cinder Cay']
];
const factors = [3, 6];
const rows = [];

function measure(legs, factor, trials = 3) {
  const script = path.join(__dirname, 'probe.cjs');
  const times = [];
  let reference;
  for (let trial = 0; trial < trials; trial++) {
    const json = execFileSync(process.execPath, [script, factor, ...legs], { encoding: 'utf8' });
    const { landingMs, routeMs, worstMs, ...result } = JSON.parse(json);
    times.push({ landingMs, routeMs, worstMs });
    reference ??= result;
    assert.deepEqual(result, reference, 'Non-repeatable shore result');
  }
  const median = key => times.map(t => t[key]).sort((a, b) => a - b)[Math.floor(trials / 2)];
  return { ...reference, landing: median('landingMs'), batch: median('routeMs'), slowest: median('worstMs') };
}

for (const legs of voyages) {
  let baseline;
  for (const factor of factors) {
    console.error('World 941768 · ' + legs.join(' → ') + ' · factor ' + factor);
    const row = measure(legs, factor);
    baseline ??= row;
    assert.deepEqual(row.course, baseline.course, 'Different islands or sailing route');
    assert.deepEqual(row.arrival, baseline.arrival, 'Different approach');
    if (factor === 3 && legs[0] === 'Emerald Bay') {
      assert.equal(row.before, 'possible');
      assert.equal(row.after, row.name === 'Turtle Atoll' ? 'confirmed' : null);
    }
    rows.push(row);
  }
}

function table(headers, cells) {
  const line = items => console.log('| ' + items.join(' | ') + ' |');
  line(['Island', 'Factor', ...headers]);
  line(Array(headers.length + 2).fill('---'));
  for (const row of rows) line([row.name, row.factor, ...cells(row)]);
  console.log();
}
const pos = p => p ? Math.round(p.x) + ', ' + Math.round(p.y) : '—';
const size = (w, h) => w + ' × ' + h;
const fixed = n => n.toFixed(2);
const yes = b => b ? 'yes' : 'no';

console.log('World 941768 · Node ' + process.version + ' · ' + process.platform + ' ' + process.arch);
for (const row of rows.filter(r => r.factor === 3)) {
  console.log(row.course.map(i => i.name).join(' → '), '· seed', row.course.at(-1).seed,
    '· ship (' + pos(row.arrival) + ')');
}
console.log();
table(['Span (E–W × N–S)', 'Spawn', 'Camp s', 'Chest s', 'Gap s', 'Ridge gap s', 'Hollow gap s', 'Longest direct gap', 'Sites / out / back'],
  r => [size(r.eastWest, r.northSouth), pos(r.home), fixed(r.walk.camp), fixed(r.walk.total),
    fixed(r.walk.gap), r.ridge ? fixed(r.ridge.gap) : '—', r.hollow ? fixed(r.hollow.gap) : '—', r.walk.stretch, [r.sites.length, r.outbound, r.returns].join(' / ')]);
table(['Eligible', 'Roll', 'Chart before → after', 'Attempt', 'Bridge', 'Ford', 'Watch', 'Mouths on landing & reload', 'Patrol'],
  r => [yes(r.eligible), yes(r.roll), (r.before || 'none') + ' → ' + (r.after || 'none'),
    r.attempt || '—', pos(r.bridge), pos(r.ford), r.attempt ? yes(r.guarded) : '—',
    r.attempt ? 'both (' + r.pixels + ' pixels)' : 'none', yes(r.sites.includes('patrol'))]);
for (const r of rows.filter(r => r.name === 'Roseport')) {
  console.log('Factor', r.factor, '· wilderness eligible', r.eligibleCount + '/' + r.wilderness,
    '· pass size and roll', r.hintCount + '/' + r.wilderness);
}
console.log();
table(['Land ms', 'All site routes ms', 'Slowest route ms', 'Grid px', 'Terrain est. MiB', 'Canvases est. MiB'], r => {
  const cells = r.width * r.height;
  const fog = Math.ceil(r.width / r.fogScale) * Math.ceil(r.height / r.fogScale);
  const mib = bytes => fixed(bytes / 2 ** 20);
  return [fixed(r.landing), fixed(r.batch), fixed(r.slowest), size(r.width, r.height),
    mib(cells), mib(4 * (cells + fog + 161 ** 2 + 300 * 180))];
});

// Use direct approaches for the world sweep, including Turtle and Orchid.
// Reuse the matched measurements only when the voyage was also direct.
const fs = require('node:fs');
const world = new Function(fs.readFileSync(path.join(__dirname, '../../dist/world.js'), 'utf8') + '\nreturn world(941768);')();
const direct = world.map(({ name }) => rows.find(r => r.factor === 6 && r.course.length === 1 && r.name === name)
  || measure([name], 6, 1));
console.log('Direct voyages · world 941768 · generation 2');
console.log('| Island | Camp s | Direct gap s | Ridge gap s | Hollow gap s |');
console.log('| --- | --- | --- | --- | --- |');
for (const r of direct) {
  console.log('|', r.name, '|', fixed(r.walk.camp), '|', fixed(r.walk.gap), '|', fixed(r.ridge.gap), '|', fixed(r.hollow.gap), '|');
}
for (const route of ['walk', 'ridge', 'hollow']) {
  const long = direct.filter(r => r[route].gap > 15);
  console.log(route, 'over 15 s:', long.length + '/' + direct.length, long.map(r => r.name).join(', '));
}
