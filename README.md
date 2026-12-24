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

Each sailor and enemy moves at **125%** of their usual speed on tan trails, **100%** on open grass or sand and **70%** in dark green thickets. Click or tap each bend to follow a winding trail, or aim straight across the jungle for a shorter route. A single order goes directly toward the destination wherever the coastline allows. All three kinds of ground are walkable.

Fights pause when a new enemy band engages. White dashed circles show the selected crew’s weapon range and red circles show enemy range. A group can spread out as its members cross different terrain. Hold stops movement and keeps attacking enemies within range. Shield circles block alternate incoming pistol shots. Send a cutlass wielder to the opposite side of an enemy within another sailor’s reach to deal double damage.

Revisiting an island keeps decisions, cleared sites, explored ground and defeated enemies. Existing saves are upgraded when first visiting the expanded shore. A saved landing resumes paused.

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

Run `node tools/check.cjs` to check seed reproducibility, sailing, landing, terrain and movement speeds, navigation to treasure sites, port jobs, encounter outcomes, tactical orders, fighting and save migration. The tests use small stubs for display and storage and run independently of the browser.
