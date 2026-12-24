# Saltwind

A single-player, open-ended captain's game for the browser. The aim is to build a fortune at your own pace. The player chooses when to trade, take work, go treasure hunting or risk a fight.

## Play locally

Use a static file server to serve the `dist` folder. There is no build step. For example, from the repository root with Python 3 installed, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [Saltwind on localhost](http://127.0.0.1:8000/). Use the same address and browser profile between sessions to resume the same voyage. A local copy starts with its own save, separate from the hosted game.

## First playable version

- A world number determines a finite archipelago, including coastlines, town locations, island names, hidden finds and defenders. Four nearby islands are charted at the start. A new world number gives a fresh voyage.
- Click a destination to set sail. The ship navigates around the main islands. Drag to explore the map, use the compass to recenter or pick a long route on the sea chart.
- Ports support four commodities, regional prices, jobs, crew recruitment, healing and pistol purchases. A port with a cheap local specialty can be a good starting point for trade.
- On shore, issue individual or group orders in real time or while paused. A gold dot represents the captain, blue dots are sailors and red dots are hostile. Click a marked site to search. Pistols fire at range. Select a red dot to order pursuit.
- Discoveries, treasure, health, cargo, coins and the current job persist in the active browser. One local save slot holds a single voyage. A new voyage replaces that save. Reusing the number restores the initial world layout.

This prototype abstracts port life into menus. Rival captains lead shore encounters. There are no naval battles or independent ship economies yet. Small palm sandbars offer a single search from the ship.

## Source and controls

The static game is in `dist`. It uses ordinary JavaScript, an HTML canvas and one small custom display font. There are no game-engine or network dependencies. The optional font generator in `tools/lettering.py` requires fontTools.

| Control | Action |
| --- | --- |
| Click or tap | Sail, select a crew member, move or attack |
| Drag | Look around |
| Space | Pause or resume |
| M / L | Sea chart or log |
| 1 through 8 | Select one crew member |
| Shift + selection | Add or remove a crew member |
| A | Select all healthy crew |
| Plus / minus | Zoom |
| Esc | Close a panel or pause |

Run `node tools/check.cjs` to check seed reproducibility, sailing, landing, navigation to treasure sites, port jobs, orders, fighting and persistence. The tests use small stubs for display and storage and run independently of the browser.
