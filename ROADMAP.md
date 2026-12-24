# Saltwind roadmap

[Play Saltwind](https://goodjobwebdev-blip.github.io/saltwater/) · [Controls and local setup](README.md) · [Test and deployment runs](https://github.com/goodjobwebdev-blip/saltwater/actions/workflows/saltwind.yml)

**The captain sets the goal.** Explore a different archipelago each voyage, trade for a fortune, or take a small crew into a fight you could have avoided. Keep the colorful map, simple crew markers, click or tap orders, individual control and pause. Let the player read a situation, make a choice and see the consequences later.

## How to continue in any chat

Use the checklist on `main` as the record of progress. The next phase is the first open box after the previous change has been reviewed. Each numbered phase is one playable change. Release numbers group related ideas and can move as we playtest.

1. **Plan.** Read this file, the README and the latest changes. Check whether the first unchecked phase already has a commit or an open pull request. Give the developer one copyable prompt with the goal, limits, acceptance checks and a short playtest.
2. **Implement.** Work on the requested phase only. Add regression tests, update player instructions where needed and tick just that phase in the same change once its checks pass. Leave it open if something essential is missing.
3. **Report.** Return the phase ID, commit or pull request link, tests run, a world number and steps to see the change, plus any limitations. Stop there.
4. **Review.** When the player reports completion, check the change against its goal and the GitHub run. Distinguish a branch preview from a live deployment. If something is missing, give one focused follow-up prompt. Otherwise prepare the next phase using what actually shipped.

**To resume with a new planning assistant**, send this message along with the latest phase report if you have it.

> Continue planning Saltwind from https://github.com/goodjobwebdev-blip/saltwater/blob/main/ROADMAP.md. Review the latest implementation and checks. Give me just the next prompt to pass to my implementation agent. Leave the game code to that agent.

## Playable phases

### v0.3 · Into the Wild

- [x] **P01 · Trails and thickets.** Take the fast winding trail or cut straight through slower jungle. The ground shows how fast a sailor can travel.
- [x] **P02 · Scouts and concealment.** Send one sailor through dense foliage to approach a patrol unseen. Both sides detect nearby opponents, and an exposed approach still triggers the combat pause.
- [x] **P03 · River crossings.** On some islands, choose a guarded bridge or a longer route to a ford. A crew can reach every objective and get back to the beach.

### v0.4 · Steel and Gunpowder

- [x] **P04 · Clear shots.** Rocks and ruin walls interrupt shots for both sides. Show whether a selected shooter has a clear shot and when the pistol will be ready again.
- [x] **P05 · Ambushes.** Give a hold-fire order while paused, move a second group around a patrol and open fire on command. Give defenders a chance to take cover.
- [x] **P06 · Rescue at the outpost.** Get a captive back to the beach by sneaking, bargaining or fighting. Remember the outcome and award the rescue only once.

### v0.5 · Brothers in Arms

- [ ] **P07 · Specialists.** Choose between a scout who spots danger earlier and a medic who can stabilize a downed sailor. Show the difference before hiring.
- [ ] **P08 · Veterans.** Let a sailor earn a choice of field skills through expeditions. Keep that sailor's identity, skills and injuries between port visits and after a reload.

### v0.6 · A Living Archipelago

- [ ] **P09 · A familiar sail.** Give one named rival a route and a destination. Advance the rival on game days, remember meetings and show a believable next sighting.
- [ ] **P10 · Friends and enemies.** Let helping one group change how a later port or patrol treats the captain. Record the cause in the log and offer a way to repair relations.

### v0.7 · Dangerous Waters

- [ ] **P11 · Wind and weather.** Show an approaching squall on the chart. Let a captain steer around it or risk the shortcut, with an escape route for a slow ship.
- [ ] **P12 · The first broadside.** Resolve one encounter with a rival ship by escaping, exchanging fire or boarding. Carry crew health and cargo through the encounter exactly once.

### v0.8 · Gold and Influence

- [ ] **P13 · A port in need.** A shortage increases one town's demand. A rumor points traders there, deliveries lower prices, and the market eventually recovers.
- [ ] **P14 · A fortune worth spending.** Offer a choice between expanding the hold and improving sailing speed. Show costs and trade-offs before purchase and preserve the upgrade on reload.

### v0.9 · Legends of the Archipelago

- [ ] **P15 · The missing ship.** Generate a linked rumor, survivor camp and wreck across islands. Allow the captain to discover the wreck first and still resolve the story.
- [ ] **P16 · The race for silver.** A rival can reach the wreck first. Leave clues and a chance to negotiate or recover the cargo elsewhere. Reflect the outcome in port prices and the log.

## P01 implementation brief

**Player test.** In a fresh local browser profile, start world `374994` and sail northeast to **Briar Cay**. Go ashore. Pause and send one sailor along the path toward camp and another through thick vegetation. Check that neither moves while paused. Resume, compare their progress over equal distances, regroup, reload ashore and continue exploring. Starting a new voyage replaces the active save, so keep this test separate from a real voyage.

**Scope**

- Reuse the winding paths already drawn by `footpaths` in `dist/jungledraw.js`. Make the terrain available to both drawing and gameplay without depending on a canvas. The same island seed, landing beach and saved sites must produce the same terrain. Generate terrain once per landing or restore.
- Distinguish trail, ordinary ground and dense jungle with visible texture and a short in-game hint. Start with speed multipliers of 1.25, 1.0 and 0.7 respectively. Tune if needed. Apply the same rule to crew and enemies while preserving their different base speeds.
- Keep all existing land walkable. Clicking still gives the same direct movement order. Players can follow trail bends with successive clicks. Leave route optimization, concealment, rivers and weapon changes out of P01.
- Check normal landings, revisits and loading an existing shore save. Keep generated terrain out of the save. Preserve site positions, discovered ground, crew orders and the original sea map.

**Acceptance checks**

- In `tools/check.cjs`, verify reproducible terrain after restore and the speed ordering for both sides over equal distances. Check that the existing test worlds still have reachable sites. Keep the existing route, combat and migration checks meaningful.
- Verify on desktop and a phone-sized viewport that trails and thickets are readable through explored areas, hidden sites stay hidden and crew remain easy to select. Report any checks you could not run.

## Checks for every phase

- Keep the static HTML, CSS and JavaScript game in `dist/` usable under `/saltwater/`. Preserve existing browser saves and reproducible world numbers. Test migration when saved data changes.
- Run `node tools/check.cjs` and `node --check` on changed JavaScript files. Use the README's local server for the playtest. Include a reproducible case for the new behavior.
- Keep changes small enough to review independently. Pull requests run tests. A push to `main` runs tests and publishes `dist/` to GitHub Pages on success.
