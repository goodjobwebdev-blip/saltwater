// Run from the repository root with node tools/island-scale/compare.cjs
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

const voyages = [
  ['Roseport'],
  ['Palm Bay'],
  ['Emerald Bay', 'Turtle Atoll'],
  ['Emerald Bay', 'Orchid Cay'],
  ['Cinder Cay']
];
const factors = [3, 6, 9];
const rows = [];

function measure(legs, factor) {
  const script = path.join(__dirname, 'probe.cjs');
  const times = [];
  let reference;
  for (let trial = 0; trial < 3; trial++) {
    const json = execFileSync(process.execPath, [script, factor, ...legs], { encoding: 'utf8' });
    const { landingMs, routeMs, worstMs, ...result } = JSON.parse(json);
    times.push({ landingMs, routeMs, worstMs });
    reference ??= result;
    assert.deepEqual(result, reference, 'Non-repeatable shore result');
  }
  const median = key => times.map(t => t[key]).sort((a, b) => a - b)[1];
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
table(['Span (E–W × N–S)', 'Spawn', 'Camp s', 'Chest s', 'Gap s', 'Longest gap', 'Sites / out / back'],
  r => [size(r.eastWest, r.northSouth), pos(r.home), fixed(r.walk.camp), fixed(r.walk.total),
    fixed(r.walk.gap), r.walk.stretch, [r.sites.length, r.outbound, r.returns].join(' / ')]);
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
  const mib = bytes => fixed(bytes / 2 ** 20);
  return [fixed(r.landing), fixed(r.batch), fixed(r.slowest), size(r.width, r.height),
    mib(cells), mib(4 * (2 * cells + 161 ** 2))];
});
