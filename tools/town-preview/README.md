# T00 · Walkable town preview

Run from the repository root with Node.js 24.

```sh
node tools/town-preview/serve.cjs
```

Open [the town preview](http://127.0.0.1:4180/). The server binds to loopback and leaves the game's browser test server on port 4173 alone. The preview loads the existing world generator, art helpers, stylesheet and font. It never loads the game loop or reads or writes voyage saves.

## A short walk in world 941768

1. Start on **Roseport**'s quay. Tap the red-roofed **Tavern**. Pause while the gold captain is walking, tap the **Shop** and resume. Only the shop should open. Try **Browse cargo** and close the menu. The captain stays on the doorstep.
2. Tap a tan road, then the **Shipyard**. The white dashes show the route. Tap **To jungle** to walk to the gate.
3. Switch to **Brinebay** and choose **Jungle gate** under **Start at**. Visit the **Church**, then head down the crooked street to the **Port master**. **To ship** leads to the quay.

Click or tap a roof or its sign once to visit. A new order replaces the pending visit. **Space** pauses or resumes, **H** holds position and **Esc** closes a menu or toggles pause. Selecting an entrance restarts the walk there. Switching ports keeps the selected entrance. Services are samples. Exits describe where you would go and leave you in town.

## Checks

```sh
node tools/town-preview/check.cjs
node tools/town-preview/browser.cjs
```

The first command needs only Node. It regenerates every port in eight worlds in reverse order, checks both reference ports and traces both directions between each entrance and each door, plus the route between exits. The second command uses the [existing Playwright setup](../../docs/browser-testing.md) and starts a private server on a free port. It runs a mouse and two touch tours in both Chromium and WebKit. Append `--screenshots` to that command to refresh the three Chromium captures.

[Roseport on desktop](screenshots/roseport.png) · [Paused route in portrait](screenshots/shop-route.png) · [Brinebay in landscape](screenshots/brinebay.png)

## Reuse

`makeTown(island)` in [dist/town.js](../../dist/town.js) takes a port from `world(seed)`. In world 941768, Roseport uses island seed `997223133` and Brinebay uses `563200551`. Street planning and decoration use separate random streams. The street segments share junction objects. `nearestStreet` projects a tap onto those segments and `townRoute` returns waypoints for the game's `walk` helper. [dist/towndraw.js](../../dist/towndraw.js) renders the static town on entry or resize. The game and preview share [the map controls and signs](../../dist/townmap.js) and [their styles](../../dist/town.css). Sample menus and entrance selection stay in the preview.
