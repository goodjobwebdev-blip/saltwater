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
- On shore, issue individual or group orders in real time or while paused. A gold dot represents the captain, blue dots are sailors and red dots are hostile. Click a marked site to search. Pistols fire at range. Select a red dot to order pursuit.
- Discoveries, treasure, health, cargo, coins and the current job persist in the active browser. One local save slot holds a single voyage. A new voyage replaces that save. Reusing the number restores the initial world layout.

This prototype abstracts port life into menus. Rival captains lead shore encounters. There are no naval battles or independent ship economies yet. Small palm sandbars offer a single search from the ship.

## Jungle expeditions

Going ashore expands the same coastline to three times its chart width and height. A trail from the beach leads to a camp. Each island has its own mix of traders, hidden cargo, guarded ruins, castaways and other discoveries. The crew uncovers ground as it travels. Tap the inset map or press M to send the selection across the island. Question marks signal choices. X marks a find. Walk away from an encounter to leave it for another visit.

Each sailor and enemy moves at **125%** of their usual speed on tan trails, **100%** on open grass or sand and **70%** in dark green thickets. Click or tap each bend to follow a winding trail, or aim straight across the jungle for a shorter route. A single order goes directly toward the destination wherever the coastline and rivers allow.

Some medium and large wilderness islands have a river. **Deep blue water blocks movement.** A wooden bridge carries both sides at normal speed and may have guards. Follow the bank to pale shallows with stepping stones for a quieter approach. This **ford** halves movement speed for sailors and enemies. Both crossings leave you exposed.

Click across the river to let the crew find a route. To choose a crossing yourself, gather on the near bank, tap the planks or stones, then tap the far bank. The shore view, inset and island chart share the same explored terrain. You can board the ship from either bank.

Select one healthy sailor and send them ahead. A **green leaf** marks a sailor in dense jungle. Use **Hold** to stop and watch a patrol, then withdraw or bring the crew forward. Everyone shares sightings. Explored ground and discovered sites stay on your map, but an enemy disappears as soon as the last sailor loses sight of them.

The ground under the person being spotted determines how far away they can be seen, in shore units.

| Who is being spotted | Open ground or trail | Dense jungle |
| --- | ---: | ---: |
| Enemy seen by your crew | 63 | 42 |
| Sailor seen by an unalerted guard | 41 | 20 |

Pause to see the reach of visible guards. **Gold dots** show where they can spot exposed sailors. Inside the **green dots** they can spot even a concealed sailor. Overlapping patrol boundaries join together. White dashes show your selected crew’s weapon range and red dashes show enemy weapon range.

Seeing an enemy alone starts no fight. A band engages when it spots a sailor, you tap a visible enemy to attack, or you choose to fight in an encounter. Each new band pauses the game once. After engagement, Hold stops movement and sailors attack alerted enemies in range. Shield circles block alternate incoming pistol shots. Send a cutlass wielder to the opposite side of an enemy within another sailor’s reach to deal double damage.

Revisiting an island keeps decisions, cleared sites, explored ground and defeated enemies. Existing saves are upgraded when first visiting the expanded shore. A saved landing resumes paused. Coasts visited before river crossings were introduced keep their original geography. New river islands save a single generation attempt number alongside their sites. The game rebuilds the channel and crossings on landing or reload.

### Try a guarded bridge

Use a fresh browser profile to protect your current save. Open the log, choose **New voyage**, enter world **52690** and sail directly northeast to **Driftwood Atoll**.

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
| A | Select all healthy crew |
| H | Hold the selected sailors in place |
| Plus / minus | Zoom |
| Esc | Close a panel or pause |

Run `node tools/check.cjs` to check seed reproducibility, sailing, landing, terrain and movement speeds, scouting and alerts, travel to every site and back, bridge and ford routes, pursuit, port jobs, encounter outcomes, tactical orders, fighting and save migration. The tests use small stubs for display and storage and run independently of the browser.
