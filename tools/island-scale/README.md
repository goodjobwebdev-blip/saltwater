# I00 · How far can a shore grow?

**Keep factor 3 for now.** Test factor 6 next with more reasons to stop. Reserve 9 for a later trial after fixing long gaps, landing stalls and memory use. Camp stays within two seconds of landing, but four of five triple-size routes go more than 15 seconds without a new sight or interaction. Orchid Cay also gains a river at both larger sizes.

Run from the repository root with Node 24, without installing packages. This quick check verifies script order, lands at Roseport at factor 3, tests the site routes and reloads the save.

```sh
node tools/island-scale/check.cjs
```

The full comparison covers all five approaches at factors 3, 6 and 9.

```sh
node tools/island-scale/compare.cjs
```

This prints Markdown tables to stdout and progress to stderr. Allow a few minutes. The runner starts 45 independent Node processes (5 approaches × 3 sizes × 3 trials). Each child loads local scripts in [page order](../../dist/index.html), checks for one `const SHORE=3` declaration in `jungle.js` and substitutes the factor in memory. All consumers, including the chart and art, see the same factor. Each voyage starts with `start(941768)`, stubbed display and private in-memory storage. No files or browser saves are written.

**I00.1 rerun after P06.** All 45 trials passed on [975c143](https://github.com/goodjobwebdev-blip/saltwater/commit/975c143165baa1064711bf0ddf1b0c473b671f65) with the updated probe. Approaches, geography, simulated walking times, site counts, river results and memory estimates matched I00. Only wall-clock timings varied. The tables retain the original I00 medians.

## Matched approaches

Measured on [main at 8635344](https://github.com/goodjobwebdev-blip/saltwater/commit/8635344fa49c566d6bb106be82119ae53cb2257f). The runner uses `sail` and `sailTick` from the starting ship. The two Emerald Bay legs are **separate voyages** with no intermediate landing. It checks island seeds, chart positions, sailing waypoints and final ship coordinates across sizes. The ship approaches from the same direction even when the game's fixed safety margins shift the spawn point.

| Sail to | Island seed | Ship x, y on arrival |
| --- | ---: | ---: |
| Roseport | 997223133 | −66, −21 |
| Palm Bay | 347400832 | −325, −299 |
| Emerald Bay → Turtle Atoll | 837063337 | 212, 200 |
| Emerald Bay → Orchid Cay | 350210328 | −59, −262 |
| Cinder Cay | 575223305 | 526, −382 |

Palm Bay has the largest padded wilderness grid here. Cinder Cay is a small wilderness control that passes the river roll. Factors **3, 6, 9** mean **1×, 2×, 3×** today's linear scale. The generator can move or replace sites, so a particular trip needn't double or triple exactly.

## Measured geography and simulated walking

Spans are shore units between the outermost land samples (height ≥ 0) along the east–west and north–south axes through the origin, sampled at one-unit intervals. Spawn is the rounded local `S.start`. A solo scout takes two direct orders, **spawn → camp → main chest**, stopping within the game's six-unit interaction radius each time. Seconds count 30 Hz movement ticks using `landRoute`, `walkShore`, and 19 units/s adjusted by `shorePace`. Chest time includes camp. The simulation skips combat, decisions, group separation and pauses.

The gap measures the longest time between events, including the start and end. Events are first sight of an unseen site or cover within 63 units, first approach within six units of a site, or first step onto a bridge or ford. The scout inherits the party's discoveries at landing. This is a pacing proxy for one route. It doesn't count scenery, enemies or clues revealed by choices.

| Island | Factor | Span (E–W × N–S) | Spawn | Camp s | Chest s | Gap s | Longest gap | Sites / out / back |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roseport | 3 | 414 × 256 | 177, 62 | 1.50 | 21.00 | 7.70 | see trap → see cache | 7 / 7 / 7 |
| Roseport | 6 | 830 × 514 | 372, 138 | 1.77 | 47.83 | 43.33 | camp → see chest | 7 / 7 / 7 |
| Roseport | 9 | 1245 × 772 | 585, 216 | 1.87 | 76.47 | 72.10 | camp → see chest | 7 / 7 / 7 |
| Palm Bay | 3 | 418 × 353 | 138, 96 | 1.80 | 16.10 | 8.43 | camp → see cover | 8 / 8 / 8 |
| Palm Bay | 6 | 837 × 707 | 292, 203 | 1.90 | 44.43 | 24.23 | camp → see cover | 8 / 8 / 8 |
| Palm Bay | 9 | 1256 × 1061 | 441, 306 | 1.77 | 64.07 | 40.73 | camp → see cover | 8 / 8 / 8 |
| Turtle Atoll | 3 | 423 × 287 | -108, -123 | 1.83 | 17.53 | 5.83 | camp → see shrine | 8 / 8 / 8 |
| Turtle Atoll | 6 | 847 × 576 | -228, -257 | 1.93 | 36.57 | 8.83 | camp → see cover | 8 / 8 / 8 |
| Turtle Atoll | 9 | 1270 × 865 | -342, -396 | 1.90 | 57.70 | 28.10 | bridge → see shrine | 8 / 8 / 8 |
| Orchid Cay | 3 | 394 × 236 | 145, 83 | 1.97 | 20.97 | 4.13 | see chest → chest | 8 / 8 / 8 |
| Orchid Cay | 6 | 790 × 474 | 300, 174 | 1.93 | 44.97 | 14.73 | see wreck → see cover | 8 / 8 / 8 |
| Orchid Cay | 9 | 1186 × 712 | 450, 261 | 1.70 | 60.03 | 38.57 | camp → bridge | 8 / 8 / 8 |
| Cinder Cay | 3 | 260 × 180 | -118, 38 | 1.50 | 12.43 | 3.57 | see healer → chest | 7 / 7 / 7 |
| Cinder Cay | 6 | 522 × 362 | -246, 78 | 1.53 | 28.33 | 13.87 | bridge → see cover | 8 / 8 / 8 |
| Cinder Cay | 9 | 783 × 542 | -378, 117 | 1.73 | 39.07 | 11.13 | bridge → see cover | 8 / 8 / 8 |

All **116 sites across the 15 cases** had complete routes in both directions. Each site was tested independently from spawn and back with a fresh `landRoute` in each direction. The probe checks the endpoint, sweeps every segment with `shoreClear` and samples at most 0.2 units apart to catch water or coastline cuts. Arrival tests cover navigation, without requiring the scout to win a fight or claim the treasure.

Camp was always **1.50–1.97 s** away. Against the [design's 10–15 s target](../../docs/islands-and-towns.md#make-the-extra-distance-count), gaps exceeded 15 s on **0/5, 2/5, 4/5** routes respectively. Roseport's 72.10 s stretch at factor 9 runs from camp until the chest comes into view. The mix of sites changed too. Palm Bay replaced a castaway and trap with a spring and healer at both larger sizes. At 9 Roseport traded a wreck and castaway for a shrine and spring, and Cinder Cay replaced its healer with a shrine.

## Measured rivers

Eligibility requires wilderness and shore radii of at least 165 and 90. The probe checks that the chart and shore agree. Roll shows whether the island passes the independent seeded 46% test, even when ineligible. The chart column compares `riverDiscovery` after sailing and after first landing. Attempt is the saved channel number. Bridge and ford are local centers. Watch means a bridge guard band, distinct from a patrol site.

| Island | Factor | Eligible | Roll | Chart before → after | Attempt | Bridge | Ford | Watch | Mouths on landing & reload | Patrol |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roseport | 3 | no | no | none → none | — | — | — | — | none | no |
| Roseport | 6 | no | no | none → none | — | — | — | — | none | no |
| Roseport | 9 | no | no | none → none | — | — | — | — | none | no |
| Palm Bay | 3 | yes | no | none → none | — | — | — | — | none | yes |
| Palm Bay | 6 | yes | no | none → none | — | — | — | — | none | yes |
| Palm Bay | 9 | yes | no | none → none | — | — | — | — | none | yes |
| Turtle Atoll | 3 | yes | yes | possible → confirmed | 18 | 59, 41 | 89, -57 | no | both (99 pixels) | yes |
| Turtle Atoll | 6 | yes | yes | possible → confirmed | 5 | 9, -23 | 56, 152 | yes | both (45 pixels) | yes |
| Turtle Atoll | 9 | yes | yes | possible → confirmed | 1 | -183, -240 | -149, 103 | yes | both (44 pixels) | yes |
| Orchid Cay | 3 | yes | yes | possible → none | — | — | — | — | none | yes |
| Orchid Cay | 6 | yes | yes | possible → confirmed | 2 | -53, -41 | -26, -160 | no | both (35 pixels) | yes |
| Orchid Cay | 9 | yes | yes | possible → confirmed | 2 | -77, -57 | -61, -218 | no | both (22 pixels) | yes |
| Cinder Cay | 3 | no | yes | none → none | — | — | — | — | none | no |
| Cinder Cay | 6 | yes | yes | possible → confirmed | 3 | -80, 62 | -133, -71 | yes | both (54 pixels) | yes |
| Cinder Cay | 9 | yes | yes | possible → confirmed | 5 | -49, -62 | -30, 57 | yes | both (42 pixels) | yes |

- **Turtle Atoll** confirmed at every size. The successful attempt changed **18 → 5 → 1**. The bridge acquired a watch at 6 and 9.
- **Orchid Cay** passed both gates at every size. At 3 no valid course survived and the hint cleared. At 6 and 9 attempt 2 worked, with different crossing coordinates.
- **Cinder Cay** gained eligibility, a confirmed river and a patrol at both larger sizes. **Roseport** stayed excluded as a port. **Palm Bay** stayed eligible and failed its roll each time.
- Across all 14 wilderness islands, **10 → 14 → 14** passed eligibility and **2 → 6 → 6** passed both gates. These counts predict possible hints only. The probe landed on the five named islands.

On all seven river shores the probe closed the ford, routed from spawn to the generator's far-bank goal and back over the bridge, then reversed the closures to force the ford. All 28 paths used the required crossing. The probe captures `riverMouths` paint calls through `seaIslandArt`. Every painted chart pixel projected into the generated channel at the tested factor and stayed within the surf strip (chart height −2.5 to 7). Both ends met the coastline (absolute height under 1 on opposite ends of the flow axis). The number in parentheses counts paint calls across both mouths on one rendering.

No preview or dry coast painted mouths. After a save and paused shore reload the sites, crossings, discovery and mouth pixels matched. All seven generated channels here ran north–south. The shared river check also tests east–west at factor 3.

## Measured timings and estimated memory

Node v24.24.0 on Linux x64, AMD EPYC 9V74. Each timing column is the median of three fresh trials, measured with `performance.now()`. The runner requires the non-timing results to repeat. Timings depend on the host.

- **Land** covers the first `land()` call, including site placement, channel attempts, route validation, terrain generation, crew setup and in-memory save. Sailing, process startup, reload and first drawing are outside this timer.
- **All site routes** sums just the 14 or 16 outbound and return searches per landing. **Slowest** is the most expensive single search in that batch. Validation, forced crossings and simulated walking are excluded.
- **Memory estimates** use the padded grid from `footpaths` and `rainforest`. For `N = (2w + 1)(2h + 1)` cells, the terrain array uses N bytes. Two full RGBA canvases (art and fog) and a 161 × 161 brush cost about `4 × (2N + 161²)` bytes at four bytes per pixel. Divide by 1,048,576 for MiB. This excludes the sea chart, viewport, pathfinder, JS objects, extra browser copies and GPU overhead.

| Island | Factor | Land ms | All site routes ms | Slowest route ms | Grid px | Terrain est. MiB | Canvases est. MiB |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Roseport | 3 | 42.18 | 1.70 | 0.34 | 859 × 619 | 0.51 | 4.16 |
| Roseport | 6 | 108.39 | 3.93 | 1.28 | 1717 × 1237 | 2.03 | 16.30 |
| Roseport | 9 | 204.04 | 121.98 | 82.26 | 2575 × 1855 | 4.56 | 36.54 |
| Palm Bay | 3 | 32.49 | 1.33 | 0.21 | 847 × 673 | 0.54 | 4.45 |
| Palm Bay | 6 | 91.57 | 2.22 | 0.60 | 1693 × 1345 | 2.17 | 17.47 |
| Palm Bay | 9 | 201.72 | 2.66 | 0.72 | 2539 × 2017 | 4.88 | 39.17 |
| Turtle Atoll | 3 | 114.94 | 9.45 | 4.58 | 811 × 589 | 0.46 | 3.74 |
| Turtle Atoll | 6 | 521.82 | 86.90 | 21.50 | 1621 × 1177 | 1.82 | 14.66 |
| Turtle Atoll | 9 | 1335.30 | 437.58 | 161.14 | 2431 × 1765 | 4.09 | 32.83 |
| Orchid Cay | 3 | 76.63 | 1.03 | 0.22 | 763 × 541 | 0.39 | 3.25 |
| Orchid Cay | 6 | 1074.35 | 183.81 | 34.66 | 1525 × 1081 | 1.57 | 12.68 |
| Orchid Cay | 9 | 1320.85 | 301.22 | 90.72 | 2287 × 1621 | 3.54 | 28.38 |
| Cinder Cay | 3 | 40.83 | 0.85 | 0.22 | 589 × 409 | 0.23 | 1.94 |
| Cinder Cay | 6 | 263.70 | 72.01 | 15.97 | 1177 × 817 | 0.92 | 7.44 |
| Cinder Cay | 9 | 721.96 | 156.02 | 29.01 | 1765 × 1225 | 2.06 | 16.59 |

The largest grid, Palm Bay at 9, needs about **44.05 MiB** for those buffers alone. A smaller river shore can be costlier to generate and route across. Turtle Atoll at 9 took **1.34 s** to land before any rendering and **161 ms** for the slowest site search (medians).

## Before shipping

1. **Keep the short approach to camp.** Test an early fork, visible leads along the route, intermediate landmarks and a return shortcut at factor 6. Check actual trail-following and direct orders against the 10–15 s goal before considering 9. Keep speeds, sight and weapon ranges stable.
2. **Control generation separately from distance.** Use a dedicated seed stream for new shore sizes. Revisit the fixed river radii and `i.rx > 165` patrol threshold with chart-relative gates or calibrated probabilities. Keep one scale-aware eligibility rule for hints and generation. Hide unseen coasts, clear failed hints, rebuild mouths only from confirmed attempts, and keep pathfinding off the chart.
3. **Reduce landing and route costs.** Profile river validation and repeated path searches. Try reusing navigation data and narrowing searches to crossings while still testing both ways. Tile or lazily draw shore art and fog. Check first draw, frame times, memory, inset readability and touch targeting on real devices.
4. **Preserve voyages.** Persist a generator version and factor per new shore. Treat existing generated shores without that metadata as factor 3. Keep the older coordinate migration at 3 exactly once and respect `legacyCoasts` and saved no-river outcomes. Rebuild a saved attempt with its original generator and factor. Preserve the beach, site state, cover, enemies, explored brushes, crew, orders and waypoints. Keep grids and canvases out of saves. For new geography, derive the same factor for a chart preview and a later landing regardless of visit order.

**Coverage limits.** This is a headless, single-world comparison with one approach per island. No browser rendering, hardware memory, phone, combat pacing or alternate beach measurements were made. Both shared checks passed at today's size, including legacy save migration and river chart compatibility. Both new scripts passed Node's syntax check. Mixed-scale migration, mid-ford and paused ambush restores at new sizes still need integration tests before release.
