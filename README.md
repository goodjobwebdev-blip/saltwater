# Saltwind

A single-player, open-ended captain's game for the browser. The aim is to build a fortune at your own pace. The player chooses when to trade, take work, go treasure hunting or risk a fight.

## Play locally

Use a static file server to serve the `dist` folder. There is no build step. For example, from the repository root with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [Saltwind on localhost](http://127.0.0.1:8000/). Use the same address and browser profile between sessions to resume the same voyage. A local copy starts with its own save, separate from the hosted game.

## The voyage

- A world number determines a finite archipelago, including coastlines, town locations, island names, hidden finds and defenders. Four nearby islands are charted at the start. A new world number gives a fresh voyage.
- Click a destination to set sail. The ship navigates around the main islands. Drag to explore the map, use the compass to recenter or pick a long route on the sea chart.
- Ports support four commodities, regional prices, jobs, crew recruitment, healing and pistol purchases. A port with a cheap local specialty can be a good starting point for trade.
- On shore, issue individual or group orders in real time or while paused. A gold dot represents the captain, blue dots are sailors and red dots are enemies. Click a marked site to search. Tap a red dot to pursue, or use **Hold Fire** first to prepare an ambush.
- Discoveries, treasure, health, cargo, coins and the current job persist in the active browser. One local save slot holds a single voyage. A new voyage replaces that save. Reusing the number restores the initial world layout.

Rival captains lead shore encounters. There are no naval battles or independent ship economies yet. Small palm sandbars offer a single search from the ship.

## Walk into town

Moor at an anchor and choose **Enter town**. Your gold captain starts on the quay. Tap a road to walk, or tap a roof or sign to walk to its door. The menu opens when you arrive. Close it to stay at the door. **Space** pauses walking and lets you change your destination. **Hold** or **H** cancels the visit. Reloading leaves you standing at your last position with no order or menu open.

- At the **Tavern**, hire sailors, scouts or medics from the Crew panel. Rest to heal everyone and refill dressings.
- At the **Shop**, trade cargo or choose **Equipment** to buy pistols.
- At the **Port master**, take or deliver a parcel or work on the docks. The **Shipyard** and **Church** offer local information.

Tap **Board ship** or the wooden pier to walk back and board. A town visit alone costs no time. A night at the inn or a shift on the docks still takes one day. **Visit port** and **Deliver parcel** give you the same prices, crew and jobs directly from the ship.

### Walk between town and jungle

Tap **Jungle gate** at the inland end of town. When the captain arrives, choose **Leave town**. The crew gathers outside the red flags on a wide tan road. You can also choose **Go ashore** from the ship to start on the beach.

Open the island map and tap the anchor or **To gate** to send the selected sailors there. After stopping at a site, give the order again to continue. Bring the gold captain to the gate. If any healthy sailors are missing, **Regroup** calls them by the usual walking routes. Finish any fight, then choose **Enter town**.

Crossing the gate keeps the same beach, discoveries and expedition. Reloading in town cancels the current walk. Reloading in the jungle pauses the crew. **Board ship** from the jungle or the quay ends the expedition and costs one day, however often you crossed the gate.

### Try a delivery in world 941768

1. In a fresh browser profile, open **Captain's log → New voyage**, enter **941768** and sail northwest to **Roseport**. Choose **Go ashore** and board immediately. This brings you to day 2.
2. Enter town, tap the tavern, pause halfway, tap the shop and resume. Buy one timber and reload. Check the cargo and gold at the shop door. Try hiring a sailor at the tavern.
3. At the port master, work one shift. The day 3 courier job goes to **Brinebay**. Accept it, close the panel and tap **Board ship**.
4. Use the sea chart to set a course for Brinebay. Enter town, follow the crooked street to the port master and deliver. Reload to check your reward, then board. The ship should offer **Visit port** again.

## Jungle expeditions

New shores expand the same coastline to **six times** its chart width and height. Sailing distances and sandbar searches stay the same. A shore already generated in your save keeps its original size, terrain and progress. Your first approach determines the beach.

Follow the short trail to camp. Two leads appear on the island chart where the terrain allows a fork. Follow **R** along the ridge past stone markers, or **H** into the hollow past abandoned camps. Look for hidden supplies (**+**) to heal wounded sailors and a sacred grove where you can choose between healing and directions. A clue points to the next stop without showing the surrounding terrain or enemies.

Both paths lead to a ruined watchtower (**T**). Reach its foot to open a direct trail back to camp. Tap **Back to camp** on the island chart to send the selection on foot. Crossings, patrols and combat still matter. Ordinary expeditions can also **Board ship** at any time.

Tap the inset map or press M to send the selection across the island. Question marks signal choices. X marks a find. Walk away from an encounter to leave it for another visit.

### Try the fork at Roseport

1. In a fresh profile, start world **941768** and sail directly northwest to **Roseport**. Choose **Go ashore**, select **Bo** with **3** and tap the camp near **75% across, 64% down** the island chart.
2. Ask the trail guide **about the ruins**. Open the map and compare the two mint markers. The ridge starts northwest of camp, the hollow southwest. Try the hollow first if you need supplies.
3. For the direct ridge tour, follow **R** at roughly **64%, 59%**, then **53%, 59%** and **42%, 58%**. Each stone leads to the next. Reach **T** near **31%, 57%**.
4. Open the island chart and choose **Back to camp**. Pause on the way, reload and resume. Try the hollow or board and revisit. The shortcut stays open.

By default, each sailor and enemy moves at **125%** of their usual speed on tan trails, **100%** on open grass or sand and **70%** in dark green thickets. Click or tap each bend to follow a winding trail, or aim straight across the jungle for a shorter route. A single order goes directly toward the destination wherever the coastline and rivers allow.

Some medium and large wilderness islands have a river. **Deep blue water blocks movement.** A wooden bridge carries both sides at normal speed and may have guards. Follow the bank to pale shallows with stepping stones for a quieter approach. This **ford** halves movement speed for sailors and enemies. Both crossings leave you exposed.

Click across the river to let the crew find a route. To choose a crossing yourself, gather on the near bank, tap the planks or stones, then tap the far bank. The shore view, inset and island chart share the same explored terrain. You can board the ship from either bank.

Select one healthy sailor and send them ahead. A **green leaf** marks a sailor in dense jungle. Use **Hold** to stop and watch a patrol, then withdraw or bring the crew forward. Everyone shares sightings. Explored ground and discovered sites stay on your map, but an enemy disappears as soon as the last sailor loses sight of them.

The ground under the person being spotted determines how far away they can be seen, in shore units.

| Who is being spotted | Open ground or trail | Dense jungle |
| --- | ---: | ---: |
| Enemy seen by a sailor, medic or captain | 63 | 42 |
| Enemy seen by a scout | 84 | 63 |
| Sailor seen by an unalerted guard | 41 | 20 |

Pause to see the reach of visible guards. **Gold dots** show where they can spot exposed sailors. Inside the **green dots** they can spot even a concealed sailor. Overlapping patrol boundaries join together. White dashes show your selected crew’s weapon range and red dashes show enemy weapon range.

Seeing an enemy alone starts no fight. Being spotted, ordering a direct attack or choosing to fight in an encounter alerts the band and pauses the game once. **Hold** stops movement. Sailors normally defend against alerted enemies in range. Send a cutlass wielder to the opposite side of an enemy within another sailor’s reach to deal double damage.

Revisiting an island keeps decisions, cleared sites, explored ground and defeated enemies. Each generated shore saves its generator version and scale. A saved landing resumes paused. Coasts visited before river crossings were introduced keep their original geography. New river islands save a single generation attempt number alongside their sites. The game rebuilds the channel and crossings on landing or reload.

### Specialists

Choose **Visit port → Crew** or walk to the **Tavern**. The captain and crew share eight berths. Each recruit starts with 3 HP and a cutlass. You can buy them a pistol, give individual orders and include them in an ambush.

| Hire | Gold | What to look for |
| --- | ---: | --- |
| Sailor | 35 | A blue dot with the usual sight and weapon ranges. |
| Scout | 50 | A diamond. Spots enemies farther away and reveals sites and cover within 84 units instead of 63. |
| Medic | 60 | A cross. Carries one dressing to get a fallen crew member back on their feet with 1 HP. |

All conscious crew share sightings. If a scout falls, enemies outside the remaining crew’s sight disappear. Sites stay marked. The extra sight lets you spot a prisoner earlier, but you still have to get close to pay the guards or cut the ropes. Pistol range stays at 34 and cutlass reach at 6.

Select **one medic** and tap the fallen sailor’s gray dot or their highlighted crew button. The medic takes a walkable route, including a bridge or ford if needed. Watch the mint ring fill around the patient during **three seconds** of treatment, or **two** with Field surgeon. Tactical pause and reloading the page freeze progress.

Giving the medic a move, attack or **Hold** order cancels treatment. An alerted enemy within striking distance or with a clear pistol shot can interrupt it, even while reloading. Clear the danger and give the order again. Only a completed treatment uses the dressing. Rest at an inn to refill it. Boarding, revisiting and reloading keep each specialist’s role and supplies.

### Try the specialists at Briar Cay

1. In a fresh profile, start world **374994**. Sail northwest to **Fairwind**. Hire the scout first, then the medic. You should have **10 gold** left.
2. Sail directly east to **Briar Cay** and go ashore. Select **Mar** (**6**). On the island chart, tap about **31% across and 35% down** near (−220, −107). Watch for a newly marked patrol to the northeast before the guards spot Mar.
3. To try treatment, select **Kit** (**2**), choose **Hold Fire** and send Kit alone to that patrol at **36% across and 29% down**. Resume after the alert. Once Kit falls, **Board ship** and go ashore again to regroup on the beach.
4. Select **Juno** (**7**) and tap Kit’s crew button. Try **Hold** to interrupt the ring, then tap Kit again. Pause mid-treatment, reload and resume. Kit should return with **1 HP** and Juno should have **no dressing** until the next inn rest.

### Veterans

Tap the captain or the crew count to see each sailor’s health, role, weapon, XP and skill. At **3 XP**, a gold **Promote** prompt appears on the crew count. Tap it to choose a permanent skill, or decide later in **Visit port → Crew** or at the **Tavern**. The captain can earn a promotion too.

| Expedition event | Who earns XP | XP |
| --- | --- | ---: |
| Search a find or resolve a site encounter | The closest conscious sailor at the site | 1 |
| Spot an unknown site beyond ordinary sight | The scout who reveals it | 1 |
| Defeat an enemy | Each sailor who damaged that enemy, once per enemy | 1 |
| Finish stabilizing a fallen sailor | The medic who used a dressing | 2 |
| Bring a prisoner safely to the beach | The prisoner’s guide at extraction | 3 |

Walking, boarding, marking sites from a chart and walking away from a choice give no XP. A scout can earn separate credit for spotting a distant site and later searching it. Repeated hits on the same enemy, interrupted treatment and revisiting completed sites give no extra credit.

Everyone can choose **Tough** for +1 maximum HP. A healthy sailor gains the extra heart immediately. Wounded or fallen sailors keep their current HP. The second choice depends on the sailor’s role and current weapon.

| Crew member | Second choice | Effect |
| --- | --- | --- |
| Scout or ordinary cutlass wielder | Pathfinder | Walk at 90% speed in dense jungle instead of 70%. |
| Medic | Field surgeon | Stabilize in 2 seconds instead of 3. Each treatment still costs one dressing. |
| Captain or ordinary sailor with a pistol | Marksman | Reload in 1.25 seconds instead of 1.55. |

Each sailor gets **one promotion** and keeps earning lifetime XP. Boarding, town visits and reloads preserve injuries, XP, pending choices and learned skills. Existing crews start at 0 XP with their names, roles, equipment, health and dressings intact.

### Try promoting Bo at Turtle Atoll

1. In a fresh browser profile, follow the [Turtle Atoll rescue](#try-the-turtle-atoll-rescue) in world **941768**. Send only Bo, pay the guards and bring the prisoner back to the beach.
2. At **170 gold**, look for **Promote Bo**. Reload before choosing. Open the crew panel and check that Bo has **3 XP** and the four who stayed behind have **0 XP**.
3. Pick **Marksman** or **Tough**, board, go ashore again and reload. Bo should still have **3 XP** and the chosen skill. The rescue should stay complete and the promotion prompt should be gone.

### Clear shots

Pause and select **one sailor with a pistol**. The white dashed circle reaches **34 shore units**. The number in range includes blocked opponents. Lines highlight up to three visible enemies inside the circle, starting with your target and the nearest others. A solid green line means a clear angle. An interrupted orange line marks a blocked shot, with a cross on the first obstacle. These previews work by tap, even before a patrol spots you. They never start a fight.

- **Dark-edged rock formations and walls of cut stone on ruins** stop pistol fire in either direction. A blocked pistol stays ready and leaves shield protection untouched. Both sides can climb over low stone. Anyone standing on top can shoot and be shot over that piece of stone. Scatterings of small rocks, foliage, river water, bridges and fords do not stop bullets.
- **Mint shield circles** still stop every other incoming pistol shot that gets through. Watch the line as you move from behind a rock to the edge of a shield. A pistol user must have a clear angle to help a cutlass attack flank an enemy.
- **A gold ring** beside a pistol fills during reload. A **solid mint dot** means ready. Pistols take **1.55 seconds** to reload for your crew, **1.25 seconds** with Marksman and **2.45 seconds** for enemies. Unalerted guards keep their initial delay until the band engages. Pause or reload the page to freeze the action. Resume to continue from the same point.
- Tap a visible enemy to pursue. If the shot is blocked, the shooter looks for a short walk to a clear angle. Enemies can do the same. Tap open ground for a specific move or **Hold** to stay put. Both orders leave fire orders unchanged.

### Ambushes

1. **Pause** and select a sailor. Shift-click more sailors or tap **+**, tap the sailors to add or remove, then tap **+** again. **All** selects the healthy crew.
2. Choose **Hold Fire**. Two bars mark each sailor on the shore and crew bar. They can still scout, walk and reload. They won’t fire, swing a cutlass or help a flanking attack. Guards can still spot them.
3. Give each group its own destination. Tap a visible enemy to aim quietly while holding fire. Aiming leaves a move or **Hold** in place. If anyone in the selection has weapons free, they’ll take the tap as a direct attack. Pause to check one pistol’s firing lines, or select several to see their assigned shots in range.
4. Select the sailors to release and choose **Open Fire**. On the next running tick, ready shooters with clear shots fire together. A prepared volley alerts the band without another pause. A sailor on **Hold** stays put. Others finish any ordered move, then pursue if needed. Targets lost from sight before release are dropped. Sailors without a target resume normal defense.

**F** orders a mixed selection to hold fire. Press it again to release everyone selected. Reloading the page ashore restores the orders and pauses the game. A fresh landing starts with weapons free.

An enemy with a pistol may duck behind nearby stone while reloading after firing at one of your shooters. Watch for the orange cross and move a second shooter around the obstacle. Each defender can make one such retreat per landing.

### Rescue at the outpost

Some new wilderness outposts hold a prisoner. Others still charge a toll. When a sailor spots a captive, the game pauses. Look for a **pink dot** on the ground and island map. The objective above your crew bar shows your options.

- **Sneak.** Use Hold Fire, scout from the leaves and watch the moving lookout. Send one sailor to the pink dot while the guards are unaware. Hold Fire alone cannot hide you.
- **Pay.** With a sailor near the outpost, choose **Pay 25 gold**. The guards leave. Walk to the prisoner to cut the ropes.
- **Fight.** Defeat the outpost guards, then reach the prisoner. The guards carry no separate bounty.

Release pauses the action. The prisoner has **3 HP** and follows the sailor named above the crew bar. If that sailor falls, the closest survivor takes over. Select the escort and use **To beach** to send them to the white landing. You can also tap the landing on the chart. Both commands move only the selected crew. Pause to give the others separate orders to cover the retreat.

The prisoner walks at 17 units per second on open ground, slows to half speed in a ford and can take fire. Watch the pink dot catch up. The rescue pays **75 gold once**, when the prisoner and a living sailor are inside the white circle at the landing. The log records the outcome.

You can leave before cutting the ropes and come back. A paid ransom or defeated guards stay resolved. After release, confirming **Board ship**, losing the prisoner or losing the whole crew ends the mission permanently without a reward. Reloading ashore resumes paused with the escort and orders intact.

### Try the Turtle Atoll rescue

1. Use a fresh browser profile. Open the log, choose **New voyage**, enter **941768** and sail northeast to **Emerald Bay**. From there, sail directly to **Turtle Atoll**. On the sea chart it’s the question mark southeast of Brinebay, about two thirds across and three quarters down.
2. Go ashore at **(−228, −257)**. Select **Bo** with **3**. The bridge has guards. On the island chart, first tap **41% across, 69% down** to pass west of the ridge patrol. Wait for Bo to stop. Tap **59%, 69%** to cross the ford near **(56, 152)**.
3. Approach the outpost at **74%, 45%** from the south. The first sighting pauses the game. Choose **Pay 25 gold**, tap the pink dot on the chart and resume.
4. When the prisoner follows Bo, retrace **59%, 69%** and then **41%, 69%**. Pause in the ford and reload. Resume and wait for Bo to reach the west bank waypoint before choosing **To beach**. With no other purchases or finds, the balance goes from 120 to 95 and finally **170 gold**. Board and revisit to check that the reward stays paid.

### Earlier shore layouts

The following three drills use the original factor 3 coordinates retained by older saves. The gameplay suite replays these exact layouts. A fresh voyage at the same seed now generates a different wilderness.

#### Try an ambush at Briar Cay

Use an original **374994** landing at **Briar Cay**, approached directly from the starting ship.

1. Choose **All** and **Hold Fire**. Follow the trail to camp and take the chart maker’s survey. Gather in the leaves west of the lower shield circle near **(−10, 67)**.
2. Pause. Send **Sol** (**1**) just north of the large rock at **(9, 46)** and **Bo** (**3**) just southeast of it at **(24, 66)**. Resume so they approach together. Pause when both arrive. The moving lookout can spot a late arrival.
3. Select **1** and **Shift+3**, choose **Hold**, then tap the pistol captain just west of the treasure. Look for two green lines and two mint ready dots. Choose **Open Fire**, then resume. At the exact test positions a fresh captain drops from **4 HP to 2** in one tick. The rest of the crew still holds fire.

#### Try a firefight at Briar Cay

Use an original **374994** landing at **Briar Cay**, approached directly from the starting ship. Positions below are approximate local shore coordinates for reproducing the test. East increases x and south increases y.

1. Bring **All** to the trail camp. Take the chart maker’s survey. Gather in the dark leaves west of the lower shield circle, southwest of the marked ruins, near **(−10, 67)**.
2. Select **Bo** with the third crew button or **3**. Move just south of the rock inside that circle, slightly right of center at **(17, 66)**. Use **Hold** and pause. The pistol captain at the foot of the stairs should be in range. The orange cross shows where the rock stops fire in both directions.
3. Tap the captain to alert the band, then **Hold** again to cancel pursuit. Resume briefly. The captain should move for an angle. Bo may already fire at an exposed cutlass wielder.
4. Move Bo east to the shield’s right edge near **(25, 66)**. Pause to check the green line. Resume and watch for the captain’s shot and the new gold reload ring.
5. While the captain reloads, send **Kit** (second button) to attack. Pause to save, then refresh. Check that the reload rings and Kit’s order are intact. The crew starts paused with everyone selected.
6. Send **All** against the captain, then focus on the nearest surviving raider until the band falls. Search the marked treasure. Timing and the moving patrol can affect who survives.

For a separate river check, world **52690**, **Driftwood Atoll**, has a clear 28-unit shot between **(−97, 0)** and **(−69, 0)** across unwalkable water. At Briar Cay the rock between **(14, 74)** and **(14, 44)** blocks both directions. The headless tests place shooters at these exact points.

#### Try a guarded bridge

Use an original **52690** landing at **Driftwood Atoll**, approached directly from the starting ship.

1. Go ashore, select Bo with **3** and follow the trail to the chart maker’s camp. Take the coins.
2. Scout east through the dark leaves just above the trail. Stop on the west bank just northwest of the bridge and use **Hold**. Pause to inspect the guards’ detection ranges.
3. Follow the west bank north to the stones near the river mouth. Select **All** and gather just west of the ford. Cross to the east bank and head southeast to the outpost. Buy safe passage.
4. Reload the page. Resume, return northwest to the same ford and cross back. You can also reload halfway across to check that each sailor keeps their order.

## Source and controls

The static game is in `dist`. It uses ordinary JavaScript, an HTML canvas and one small custom display font. There are no game-engine or network dependencies. The optional font generator in `tools/lettering.py` requires fontTools.

| Control | Action |
| --- | --- |
| Click or tap | Sail, select a crew member, move or attack |
| Drag | Look around |
| Space | Pause or resume |
| M / L | Sea or island chart, or log |
| 1 through 8 | Select one crew member |
| Shift + selection | Add or remove a crew member |
| + on the crew bar | Toggle group selection on touchscreens |
| A | Select all healthy crew |
| H | Hold the selected sailors in place or stop walking in town |
| F | Hold fire, or open fire if everyone selected is holding fire |
| Plus / minus | Zoom |
| Esc | Close a panel or pause |

See the [shore benchmark](tools/island-scale/README.md) for matched voyages, walking gaps, routing, rendering and memory estimates. Run `node tools/check.cjs` to check seed reproducibility, sailing, landing, terrain and movement speeds, scouting and alerts, travel to every site and back, bridge and ford routes, pursuit, town visits, port jobs, encounter outcomes, tactical orders, physical cover, firing angles, reload timing, coordinated ambushes, enemy retreats and save migration. The tests use small stubs for display and storage and run independently of the browser.

The same suite checks all three rescue approaches at Turtle Atoll, a mid-ford reload, a bridge detour, covering fire, defeat, abandonment and repeat visits. It also checks recruitment, scout vision, treatment across a river, interruptions, incapacitation, older rosters, individual XP, combat assists, promotion choices and all four field skills. Run `node tools/check-river-chart.cjs` for chart hints and river mouths. The [browser tests](docs/browser-testing.md) include a ransom, extraction, promotion and specialist playthrough on desktop and touch screens.
