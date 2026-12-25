# I01 · Measuring the larger shores

In world **941768**, the longest gap exceeded 15 seconds on **12 of 22** direct orders with a plain doubling. The new shores had **0 of 22** over that threshold on direct orders, **0 of 22** following the ridge and **0 of 22** following the hollow. The longest gaps were 11.17, 5.53 and 7.30 seconds respectively. Camp took 1.33–2.00 seconds.

## Reproduce the comparison

Run from the root with Node 24. The headless tools need no packages.

```sh
node tools/island-scale/check.cjs
node tools/island-scale/compare.cjs
```

The quick check verifies script loading, replays a generation 1 Roseport landing and checks all three routes on four generation 2 shores. The comparison prints Markdown tables and sends progress to stderr. It uses the scripts listed in `dist/index.html`, a stub display and private in-memory storage. Each landing starts a fresh process. To inspect one approach, run e.g. `node tools/island-scale/probe.cjs 6 "Emerald Bay" "Turtle Atoll"`.

- **Generation 1, factor 3** replays the original shore generator by selecting the old specification in the isolated probe. Its site roll, trail geometry, crossing attempts and path grid remain available for old saves and coordinate-specific regression tests.
- **Generation 2, factor 6** runs the live default. The probe checks the saved generator and factor, chart discovery, routes to every site and back, both crossings independently with the other closed, mouth alignment and a paused reload. No source substitution is needed.
- **Matched voyages** compare seven arrivals at both factors. Each runs three times with identical non-timing results, seeds, chart positions, sailing waypoints and final ship coordinates. Turtle Atoll and Orchid Cay start from Emerald Bay in separate voyages.
- **Direct voyages** sail from spawn in a fresh voyage to each of the 22 islands, including Turtle and Orchid. This reuses the five matched direct arrivals and runs the other 17 once. To reproduce the plain doubling control, use the [I00 probe at cb1102d](https://github.com/goodjobwebdev-blip/saltwater/tree/cb1102d2defed34845b8286ada55a65694f60b56/tools/island-scale) with factor 6 and one island name per invocation. That historical comparison also records the earlier size experiments.

## Walking and discovery

The measurements below include the town gate roads from T02. The original timing proxy sends one sailor from the actual spawn to camp, then directly to the main chest. The other routes issue an order at each generated stop on the named branch, including camp, tower and chest. They follow `landRoute` between stops. They do not steer along every curve of the painted trail.

The simulation uses 30 Hz movement, 19 units per second and the live terrain modifiers. Events are first sight of a site or cover within 63 units, first approach within six units of a site and first steps on a bridge or ford. The start and end count as boundaries. Initial discoveries are inherited from the landing party. This measures physical discoveries with no extra events for clues, scenery or enemies. It excludes fights, choice dialogs, time spent reading, formation separation and optional scouting.

| Direct arrival | Plain doubling gap | I01 gap | Ridge gap | Hollow gap | Camp | Chest | I01 span E–W × N–S |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Pearl Cay | 47.13 s | 11.17 s | 5.40 s | 7.00 s | 1.77 s | 62.60 s | 895 × 648 |
| Roseport | 43.33 s | 10.53 s | 4.30 s | 4.87 s | 1.77 s | 47.40 s | 830 × 514 |
| Brinebay | 32.70 s | 10.30 s | 4.63 s | 6.17 s | 1.53 s | 36.17 s | 748 × 464 |
| Palm Bay | 24.23 s | 8.73 s | 4.73 s | 4.30 s | 1.90 s | 43.37 s | 837 × 707 |

Spans use the outermost nonnegative integer height samples on each axis through the origin. Roseport's original span was 414 × 256. The full comparison includes timings to each camp and chest, sites, crossings and both directions of travel. These results describe the sampled routes in one world.

<details>
<summary>All 22 direct arrivals in world 941768, sorted by the original gap</summary>

| Island | Plain doubling gap | I01 gap | Ridge gap | Hollow gap |
| --- | ---: | ---: | ---: | ---: |
| Pearl Cay | 47.13 s | 11.17 s | 5.40 s | 7.00 s |
| Roseport | 43.33 s | 10.53 s | 4.30 s | 4.87 s |
| Brinebay | 32.70 s | 10.30 s | 4.63 s | 6.17 s |
| Moon Key | 27.63 s | 9.30 s | 3.90 s | 6.37 s |
| Cutlass Key | 25.93 s | 7.20 s | 3.13 s | 6.43 s |
| Palm Bay | 24.23 s | 8.73 s | 4.73 s | 4.30 s |
| Hook Key | 21.87 s | 8.97 s | 3.73 s | 6.43 s |
| Port Azure | 20.73 s | 8.03 s | 3.80 s | 4.10 s |
| Heron Atoll | 19.90 s | 9.47 s | 5.10 s | 7.30 s |
| Tidehaven | 16.47 s | 6.10 s | 3.23 s | 2.93 s |
| Caldera | 16.03 s | 5.40 s | 4.43 s | 4.47 s |
| Marble Cay | 15.43 s | 9.73 s | 4.07 s | 3.60 s |
| Starfish Atoll | 14.53 s | 7.73 s | 5.53 s | 5.03 s |
| Emerald Bay | 14.37 s | 7.50 s | 3.97 s | 5.13 s |
| Orchid Cay | 14.30 s | 8.17 s | 4.27 s | 3.77 s |
| Westmere | 14.27 s | 8.90 s | 3.90 s | 3.73 s |
| Cinder Cay | 13.87 s | 7.53 s | 3.83 s | 2.77 s |
| Amber Isle | 13.03 s | 6.67 s | 3.73 s | 4.80 s |
| Turtle Atoll | 13.03 s | 7.07 s | 4.30 s | 5.27 s |
| Saltmarsh | 12.43 s | 8.17 s | 4.03 s | 4.43 s |
| Fairwind | 11.60 s | 5.30 s | 3.77 s | 4.33 s |
| Dagger Atoll | 5.90 s | 5.50 s | 3.97 s | 3.53 s |

</details>

## River and save checks

The chart-relative gates keep 10 of 14 wilderness islands eligible and two passing the roll at both sizes. Cinder Cay stays dry and has no patrol. From Emerald Bay, Turtle Atoll confirms attempt 18 at factor 3 and attempt 5 at factor 6. Orchid Cay clears its old hint and confirms attempt 2 on a new shore. Larger interiors make successful channels easier to place. Generation 2 limits a fresh survey to six attempts. A failed survey leaves that landing dry on every revisit. Older saves can still replay attempts up to 96.

```sh
node tools/check.cjs
node tools/check-river-chart.cjs
```

The 12-world gameplay survey visits 299 islands. It found 113 eligible wilderness shores, 54 rivers, 28 watched bridges and seven failed surveys. The coordinate-specific tactical drills continue to exercise generation 1, including a save without generation metadata mid-escort. Fresh tests walk both branches, check the return trail after reload, and escort the Turtle prisoner through the new ford. The chart check covers both river orientations, mixed generations and pre-river coasts. The [browser suite](../../docs/browser-testing.md) exercises the actual controls.

## Generation, routing and rendering

The timing tables in this section record the initial I01 build before the town gate integration. The comparison reports wall-clock medians of three independent trials per matched arrival. Landing covers `land()` through the in-memory save. Batch routing sums all site round trips, excluding forced crossing checks, validation and walking. The slowest column is the median of each trial's slowest single site search. Timings depend on the host.

Node v24.24.0 on Linux x64, with Turtle Atoll and Orchid Cay approached from Emerald Bay.

| Island | Factor | Land ms | All site routes ms | Slowest route ms | Grid px | Terrain est. MiB | Canvases est. MiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Roseport | 3 | 14.26 | 2.85 | 0.73 | 859 × 619 | 0.51 | 2.46 |
| Roseport | 6 | 53.13 | 3.48 | 1.00 | 1717 × 1237 | 2.03 | 8.92 |
| Palm Bay | 3 | 40.88 | 3.25 | 1.01 | 847 × 673 | 0.54 | 2.62 |
| Palm Bay | 6 | 48.73 | 2.56 | 0.43 | 1693 × 1345 | 2.17 | 9.54 |
| Pearl Cay | 3 | 11.81 | 1.39 | 0.23 | 883 × 607 | 0.51 | 2.48 |
| Pearl Cay | 6 | 16.90 | 7.21 | 3.13 | 1765 × 1213 | 2.04 | 8.98 |
| Brinebay | 3 | 10.00 | 15.71 | 8.21 | 727 × 517 | 0.36 | 1.83 |
| Brinebay | 6 | 43.82 | 2.04 | 0.43 | 1453 × 1033 | 1.43 | 6.39 |
| Turtle Atoll | 3 | 99.85 | 9.24 | 4.29 | 811 × 589 | 0.46 | 2.24 |
| Turtle Atoll | 6 | 49.29 | 6.83 | 2.44 | 1621 × 1177 | 1.82 | 8.04 |
| Orchid Cay | 3 | 25.85 | 2.32 | 0.95 | 763 × 541 | 0.39 | 1.98 |
| Orchid Cay | 6 | 64.44 | 2.98 | 0.96 | 1525 × 1081 | 1.57 | 6.99 |
| Cinder Cay | 3 | 7.93 | 1.04 | 0.31 | 589 × 409 | 0.23 | 1.28 |
| Cinder Cay | 6 | 11.12 | 1.52 | 0.49 | 1177 × 817 | 0.92 | 4.20 |

For N padded grid cells, terrain costs N bytes. The canvas estimate uses four bytes per pixel for the full art surface, fog at one quarter width and height rounded up, a 161 × 161 brush and the 300 × 180 inset cache. Palm Bay uses about **2.17 MiB** of terrain and **9.54 MiB** of canvases, compared with **17.47 MiB** of canvases for the original full-resolution pair at factor 6. These are storage estimates. They exclude the screen, chart, pathfinder, temporary allocations and browser or GPU copies.

After installing Playwright as described in the browser testing guide, run the optional Chromium check. Use `--screenshots` to replace the three local reference views.

```sh
node tools/island-scale/render.cjs --screenshots
```

The browser benchmark loads a local copy in a temporary profile, sails each approach and times landing, the first draw call and completion of the initial exploration tiles. It then samples 60 animation frame intervals with the party stationary. First draw measures JavaScript submission. It excludes display latency. These are desktop measurements. Touch tests emulate phones.

Headless Chromium 158.0.8127.0 at 1280 × 800. Each value is the median of three trials in milliseconds. Both first draw and tile completion are measured from the end of landing.

| Island | Land | First draw | Initial tiles ready | Median frame | p95 frame |
| --- | ---: | ---: | ---: | ---: | ---: |
| Palm Bay | 16.1 | 41.9 | 138.3 | 16.7 | 16.8 |
| Turtle Atoll | 42.6 | 80.7 | 216.3 | 16.7 | 16.7 |
| Roseport | 11.1 | 60.9 | 157.0 | 16.7 | 16.8 |

## Try it

Follow the [Roseport walking tour](../../README.md#try-the-fork-at-roseport) to compare the fork, the tower and the return order.

[First fork](screenshots/roseport-fork.png) · [Watchtower](screenshots/watchtower.png) · [Return chart](screenshots/return-trail.png)
