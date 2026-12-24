"use strict";

// Uses the geometry and seeded random helpers in world.js. Coordinates are
// independent of both the arrival point and the viewport.
function makeTown(island) {
  const {name, seed} = island;
  const r = random(seed + 4000);
  const square = r() < .5;
  const side = r() < .5 ? -1 : 1;
  const offset = n => int(r, -n, n);
  const gate = {x: side * (square ? 5 : 22) + offset(4), y: -63};
  const quay = {x: -side * (square ? 4 : 19) + offset(4), y: 73};
  const north = {x: gate.x + offset(6), y: -21};
  const south = {x: quay.x + offset(6), y: 45};
  const streets = [];
  function road(...points) {
    for (let i = 1; i < points.length; i++) streets.push([points[i-1], points[i]]);
  }

  road(gate, {x: gate.x, y: -42}, north);
  road(south, {x: quay.x, y: 55}, quay);
  // Two ways around the fountain, or a single crooked high street.
  if (square) {
    for (const sign of [-1, 1]) {
      const x = sign * int(r, 23, 28);
      road(north, {x, y: 0}, {x, y: 23}, south);
    }
  } else {
    road(north, {x: north.x, y: 0}, {x: south.x, y: 20}, south);
  }

  const buildings = [];
  function lot(junction, sign, label, roof) {
    const x = sign * int(r, 66, 81);
    const y = junction.y + offset(4);
    const door = {x, y: y - 10};
    buildings.push({label, roof, door});
    road(junction, {x: sign * int(r, 37, 49), y: junction.y + offset(4)}, {x, y}, door);
  }
  lot(north, -side, 'Tavern', 'red');
  lot(north, side, square ? 'Shop' : 'Church', square ? 'amber' : 'violet');
  lot(south, -side, 'Port master', square ? 'blue' : 'teal');
  lot(south, side, square ? 'Shipyard' : 'Shop', square ? 'teal' : 'amber');
  return {name, seed, square, gate, quay, streets, buildings};
}

// Project onto a street centerline. Keep its endpoints so a new order can
// start or finish partway along an edge without snapping to a junction.
function nearestStreet(town, p, sx = 1, sy = 1) {
  let best;
  for (const edge of town.streets) {
    const [a, b] = edge;
    const dx = (b.x-a.x)*sx, dy = (b.y-a.y)*sy;
    const t = clamp(((p.x-a.x)*sx*dx + (p.y-a.y)*sy*dy) / (dx*dx + dy*dy), 0, 1);
    const point = {x: a.x + (b.x-a.x)*t, y: a.y + (b.y-a.y)*t};
    const distance = Math.hypot((p.x-point.x)*sx, (p.y-point.y)*sy);
    if (!best || distance < best.distance) best = {point, edge, distance};
  }
  return best;
}

function townRoute(town, from, to) {
  const start = nearestStreet(town, from), end = nearestStreet(town, to);
  if (start.distance > .001 || end.distance > .001) return [];
  if (start.edge === end.edge) return [end.point];

  // Dijkstra on the small undirected street graph. Both ends of the first
  // and last street are candidates, even when changing orders mid-stride.
  const edges = [...town.streets,
    ...start.edge.map(p => [start.point, p]), ...end.edge.map(p => [p, end.point])];
  const pending = new Set(edges.flat());
  const cost = new Map([[start.point, 0]]), previous = new Map();
  while (pending.size) {
    let next;
    for (const p of pending) {
      if (cost.has(p) && (!next || cost.get(p) < cost.get(next))) next = p;
    }
    if (!next) return [];
    if (next === end.point) break;
    pending.delete(next);
    for (const [a, b] of edges) {
      const p = a === next ? b : b === next ? a : null;
      if (!p || !pending.has(p)) continue;
      const d = cost.get(next) + dist(next, p);
      if (d < (cost.get(p) ?? Infinity)) {
        cost.set(p, d);
        previous.set(p, next);
      }
    }
  }
  const route = [];
  for (let p = end.point; p !== start.point; p = previous.get(p)) {
    if (dist(p, previous.get(p)) > 0) route.unshift(p);
  }
  return route.length ? route : [end.point];
}

// A slow frame can span a junction. Spend the remaining distance on the
// next street, limiting catch-up after a stall to six town units.
function walkTown(captain, elapsed) {
  let remaining = 60 * clamp(elapsed, 0, .1);
  while (remaining > 0 && captain.route.length) {
    const length = dist(captain, captain.route[0]);
    walk(captain, remaining);
    remaining -= length;
  }
}
