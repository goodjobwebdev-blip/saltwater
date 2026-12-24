# Saltwind · Bigger islands and walkable towns

**Design proposal** · Companion to the [main roadmap](../ROADMAP.md). The existing P01–P16 numbers stay in place. The work below can start alongside them.

## A voyage worth making

You dock at Roseport and walk up the quay to a tavern with a red roof. A sailor says, “The bell in the hills still rings at dusk. Follow the old road past the burnt palms.” You leave through the inland gate. At the palms, a patrol is using the road. You can scout a longer ridge trail, sneak past the sentries or set up an ambush. The bell belongs to a ruined chapel. Inside is a register of missing sailors. The priest in town knows one of the names.

You could also have landed on the far beach, found the chapel first and walked into town with the register. Either route should work. This is one possible generated story. Only offer the rumor when its landmarks and payoff really exist.

## Decisions for the player

- **Most new shores double in width and height. Rare ones triple.** Measure against the current on-foot game. The sea chart, sailing distances and small sandbar searches stay the same.
- **Enter the same town by ship or on foot.** The ship brings you to the quay. A road in the jungle brings you to the inland gate. Both entrances lead to the same streets, people, offers and history.
- **Walk the streets. Tap a building once.** The gold captain walks to the door and opens a short service menu on arrival. Close it and continue from that doorstep. No interiors to load. Keep the colored dots, simple roofs, readable signs, click or tap orders and pause.

## Make the extra distance count

| Shore | Walking distance | Approximate area | Proposed first playtest |
| --- | --- | --- | --- |
| Previously generated in a save | 1× | 1× | Preserve original terrain and progress |
| Large | 2× | 4× | Most islands, 2–3 distinct regions |
| Vast | 3× | 9× | About one in eight, 4–5 distinct regions |

Choose the scale of each newly generated walkable shore from its seed, independent of visit order. These odds and region counts are tuning suggestions. A region can be a stretch of the same continuous map with its own terrain, landmark and encounter.

**Sense of scale.** In world `941768`, a straight east–west line through the middle of Roseport spans about 411 shore units today. At 19 units per second, the open-ground equivalent is roughly 22 seconds today, 43 seconds at double size and 65 seconds at triple size. These are estimates before detours, terrain or encounters.

1. **At the beach**, keep a nearby camp and a reason to stop within the first few seconds. A captain with little time can find something useful and leave.
2. **At the first fork**, show two readable leads. A broken cart suggests a merchant on the road. Boot prints lead toward a lookout. Leave the actual outcomes hidden. A scout can discover the danger before the full party commits.
3. **In the interior**, vary the rhythm. A quiet grove can hide a spring, a ruined lookout can expose a route, and a narrow pass can favor a small crew with pistols. Let players bypass a fight. Keep sight, gun range, cover, movement speed and crew size unchanged.
4. **On the way back**, remember cleared paths, found sites and resolved choices. Let a discovered shortcut close a loop back to camp or the town road. Keep the existing Board ship option for ordinary expeditions.

Playtest for empty stretches. On a main trail, aim for a new hint, decision or distinctive landmark every 10–15 seconds of walking. If a route feels empty, improve that route before adding extra enemies or gold.

## Towns you can recognize

Give every port a quay, a tavern, a shop, a port master's office and a signed road to the jungle. Vary the street plan, roof colors, local specialty and additional buildings. A compact fishing harbor might wrap around one crooked lane. A wealthy port might have a market square with a bank and a governor's residence uphill. Test that all specialties can be found somewhere in a world with enough ports.

| Door | First useful interaction | Later possibilities |
| --- | --- | --- |
| Tavern | Recruit, rest and hear a local lead | Specialists and returning sailors |
| Shop | Buy and sell cargo, equip pistols | Shortages and local requests |
| Port master | Take or deliver a parcel, work on the docks | Shipping records and sightings |
| Shipyard | Inspect the ship and take a timber order | Repairs, upgrades, buying and selling ships |
| Church | Consult a register or return a personal item | Help families of missing sailors |
| Bank | Deposit and withdraw gold with one persistent balance | Secure transfers between ports |
| Governor's residence | Choose a local commission | Permits and faction standing |
| Brothel | Meet an informant and bargain for a smuggler's route | Contacts and rival captains' secrets |
| Private homes | Return a lost keepsake to its owner | Households remembering previous favors |

Keep a quick way to trade and deliver from the ship. Use the same transactions in both places. The reasons to walk into town are the individual people, rumors, local work and roads out of town. Only mark a door as visitable once it has an interaction. Schedule the bank, governor, brothel and homes as separate follow-ups within T03. Leave ship repairs and ship sales until ships have individual stats and values.

### Arrival and departure rules

- **Ship → town → ship.** While moored at a port, offer Enter town alongside Go ashore. Arrive on the quay. Click the quay to board the ship moored there. A short port visit costs no extra day.
- **Jungle → town → jungle.** A visible road leads to a reachable gate anchored near the charted town, independent of the landing beach. Show Enter town when the captain reaches it. Require the active crew to regroup out of combat. Explain who is missing and offer a regroup order. Exit at the same gate, with the original beach, fog, sites, enemies and loot intact.
- **Ship → town → jungle → town → ship**, or the reverse starting from the beach, must also work. Generate an unvisited wilderness once when needed. Crossing a gate or opening a door never advances a day. Charge the ordinary shore day once when an expedition ends. Keep explicit time costs for rest or work.
- **Reload** in a street, at a door or outside the gate and stay in the same place. Restore a safe idle state after a completed transaction. Never replay a payment. Pause movement while a menu is open. An interrupted or replaced walking order cancels the pending visit.

## Delivery order

The first two tasks can start together on separate branches from `main`. Both are local experiments. Only the later integration phases change what players see on GitHub Pages.

| Phase | Deliverable | Depends on |
| --- | --- | --- |
| I00 | Compare current, double and triple shores with real generation and route tests | Independent |
| T00 | Walk a sample town, visit doors and find both exits in a separate preview | Independent |
| I01 | Introduce per-island sizes, an early fork and a deeper landmark with a return route | I00 and the river and ambush checks below |
| T01 | Enter from the ship, use the three core doors and return to the ship | T00 and the existing port and touch controls |
| T02 | Add the two-way road and gate, including saves on both sides | I01 and T01 |
| I02 | Give regions distinct landmarks, choices, patrols and shortcuts | I01 |
| T03 | Add specialties in small releases, beginning with a church and a shipyard | T01 |
| X01 | Complete the chapel story in either order with one reward | T02, I02 and the church |

Review I00 and T00 separately. Recheck open PRs before integrating. Merge changes to the main game loop, saves and controls one at a time, updating each branch from the latest `main` and rerunning tests. Run the [browser tests](browser-testing.md) alongside the gameplay and river checks when integrating. Once both previews are reviewed, agree where the first playable change fits into [the checklist](../ROADMAP.md).

### Engineering checks before shipping

- The existing shore multiplier in `dist/jungle.js` is 3 relative to the chart. The proposed new values are 6 and 9. Store a generation version and scale for each new shore. Keep the original factor of 3 for existing generated shores and the older coordinate migration. Changing the global constant alone would move saved locations.
- Use separate deterministic random streams for shore size and town planning. Preserve the chart, names, port locations and initial sailing routes for each world number. Revisit and reload without rerolling anything. Leave generated canvases and terrain grids out of saves.
- Check landings from different directions, old and new saves, gate access, a mid-ford reload, a fight in progress and routes to every objective. Ensure bigger coordinates do not accidentally turn every island into a river or patrol island. Keep legacy test cases meaningful.
- **River discovery ([#7](https://github.com/goodjobwebdev-blip/saltwater/pull/7)).** Use the same island scale for chart eligibility, shore generation and the river mouths in `dist/art.js`. Keep undiscovered coasts hidden. After landing, the chart should confirm a real river or clear the hint. Verify that both mouths line up with the saved channel after reloading. Keep the chart free of expensive route searches.
- **Ambushes ([#8](https://github.com/goodjobwebdev-blip/saltwater/pull/8)).** Reload while paused with one group holding fire and a second group about to shoot. Keep targets and orders intact. A town visit must never trigger a shot or transfer a stale combat target to a townsperson.
- **Browser coverage ([#6](https://github.com/goodjobwebdev-blip/saltwater/pull/6)).** Keep the existing desktop and touch scenarios passing. Add a door visit and a gate round trip to the relevant integration PRs. Run `node tools/check.cjs`, `node tools/check-river-chart.cjs` and `npm run test:browser` before shipping.
- Check generation time, render cost, pathfinding and memory on the largest shore. Full terrain and fog buffers can grow ninefold. Draw only the visible area or use tiles if needed. Keep the inset map usable, fog intact and individual units easy to select on a phone.
- A town is identified by its world and island. The entry point changes where the captain stands. It cannot change prices, refresh jobs or create a second balance. Test equivalent purchases and deliveries through the door and through quick port actions, including double taps and reloads.

## First two agent prompts

### I00

```text
Work in goodjobwebdev-blip/saltwater on a fresh branch from current main.
Implement I00 only. Add files only under tools/island-scale/.
Read README.md, ROADMAP.md, dist/jungle.js, dist/jungledraw.js,
dist/rivers.js, dist/art.js and tools/check-river-chart.cjs. Leave the live
game untouched.

Build a repeatable local comparison using the actual shore generator at
today's size, twice today's walking distances and three times today's
walking distances (chart factors 3, 6, 9). Use isolated fresh runs.
Compare the same world, island and arrival direction at each size.
Include world 941768 Roseport, Turtle Atoll and a large wilderness island.
For a baseline, sail from Emerald Bay directly to Turtle Atoll (confirmed
river) and separately to Orchid Cay (hint clears after landing). Compare
eligibility, actual crossings and chart mouth alignment at all three
scales. Report any changed outcomes. Don't hardcode rivers in the game.

Report dimensions, time to first camp, longest empty stretch on a sample
route, reachable sites and return paths, landing time, route calculation
time, and estimated terrain and canvas memory. Separate measurements
from estimates and mark any checks you cannot run. Explain what should
change before shipping and how to preserve old saves. Include one command
to reproduce the comparison. Don't change dist, CI or shared tests.

Run node tools/check.cjs and node tools/check-river-chart.cjs, then
syntax-check added scripts. Open a PR to main, leave it unmerged and
return the link, results and recommendations.
```

### T00

```text
Work in goodjobwebdev-blip/saltwater on a fresh branch from current main.
Implement T00 only. Add files only under tools/town-preview/.
Read README.md and docs/browser-testing.md. Match the game's colors and
controls. You can use the repo's existing Playwright installation.
Build a small standalone HTML/CSS/JS preview with reusable town generation
and drawing code. No new dependencies, no production wiring or save writes.

Use the actual port names and seeds from the existing world generator.
Start with world 941768 and let me switch between Roseport and Brinebay.
Generate distinct, repeatable streets, simple colored roofs and readable
signs. Start the gold captain at either the quay or the jungle gate.
Tap a road to walk. Tap a building once to follow a walkable route to its
door and open a quick menu only on arrival. Close at the doorway. Support
pause, changing destination, and touch. No walkable interiors.

Give both towns a tavern, shop and port master plus different specialty
doors such as a shipyard or a church. Use clearly labeled sample services.
Show where each exit leads.
Verify determinism and route access from both entrances to every door
across multiple seeds. Try desktop, touch portrait and touch landscape.
Serve the preview separately because the game's browser test server only
serves dist/. Include local instructions, a test command and screenshots
if available.

Run node tools/check.cjs and syntax-check added scripts. Leave dist, CI,
shared tests and the main roadmap unchanged. Open a PR to main, leave it
unmerged and return the link, test results and a short walking tour.
```

## First combined playtest

Use a fresh browser profile so the test cannot replace a real voyage. World `941768` has eight towns. Start with Roseport and Brinebay. Use a reported vast-island seed as a second test if needed.

1. Dock at Roseport. Walk to the tavern, pause halfway, change destination to the shop and resume. Only the shop should open. Buy one item and reload. Check the gold and cargo once.
2. Walk out of the gate. Split the crew at a fork, scout a danger, regroup and return through the gate. Rest at the tavern and board. Check that the town and expedition charged only the expected days.
3. Approach the same island from another beach. Find the road through the jungle. Enter on foot and confirm the same shop, town layout and completed transactions. Sail to Brinebay and identify a different street plan and specialty.
4. On a vast wilderness island, choose a short trip and return later for the deeper one. Check whether each branch offered a reason to take it. Record the world, beach, route and any long stretch where the only action was waiting.
