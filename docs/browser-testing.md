# Browser tests for Saltwind

Playwright serves the files in `dist/` at `http://127.0.0.1:4173/saltwater/`, including the GitHub Pages path prefix. Leave port 4173 free. Playwright starts and stops the server. Each test gets a new temporary browser context and enters a world number through **Captain's log → New voyage**. A reload keeps that test's save. Closing the context discards it.

## Run locally

Use Node.js 24 and npm from the repository root. The game itself needs no installation or build.

```sh
npm ci
npx playwright install chromium webkit
npm run test:browser
```

On Linux, use `npx playwright install --with-deps chromium webkit` to install missing system libraries as well. After updating the lockfile, rerun the install commands to get the matching browser binaries.

Each scenario runs in Chromium and WebKit. Desktop uses a mouse at 1280 × 800. Portrait (390 × 844) and landscape (844 × 390) emulate mobile devices with touch input.

| Goal | Command |
| --- | --- |
| Run one project | `npm run test:browser -- --project=chromium-desktop` |
| Watch the landing | `npm run test:browser -- --project=webkit-portrait --headed -g "Briar Cay"` |
| Repeat the river test | `npm run test:browser -- --project=chromium-landscape -g Driftwood --repeat-each=3` |
| Inspect the last report | `npx playwright show-report` |

World **374994** covers the sea controls, a timber purchase at Fairwind and a landing at Briar Cay. The crew test queues an order for Bo and reloads while paused. After resuming, it waits for the chart maker and captures the two trail leads. The [specialist playthrough](../README.md#try-the-specialists-at-briar-cay) hires Mar and Juno, scouts the patrol, then reloads while Juno treats Kit. World **52690** checks the deep-water warning on Driftwood Atoll.

World **941768** also tests the [Turtle Atoll rescue](../README.md#try-the-turtle-atoll-rescue). Bo skirts the patrol, crosses the southern ford twice and reloads with the prisoner on the way back to the beach. Allow several minutes per rescue.

World **941768** includes a [town delivery playtest](../README.md#try-a-delivery-in-world-941768). Run `npm run test:browser -- town.spec.mjs` to check the walk from the quay, changing or cancelling orders, trading, equipment, hiring, dock work, delivery and reloads in Roseport and Brinebay. The tests capture both street plans, a paused route, a purchase and the delivery receipt.

Run `npm run test:browser -- town.spec.mjs -g gate` for the [inland gate](../README.md#walk-between-town-and-jungle) trips. Roseport starts on the quay, visits the jungle and returns through town with a delivery job and a purchase. Brinebay starts on the beach and boards either at the quay or back in the jungle. The second trip sends the captain ahead and calls the others with **Regroup**. The tests check the original beach, saved progress, one expedition day and touch controls. The screenshots include the gate, road, island map and missing sailors.

## Inspect GitHub Actions

Open **Actions → Browser tests** or select **Playwright smoke tests** in a pull request's checks. The workflow runs for pull requests into `main`, pushes to `main` and manual runs. Use **Run workflow** on the Actions page for a manual run once the workflow is on the default branch. The separate Saltwind workflow owns deployment.

Open the job's `npm run test:browser` step to find the failing project and scenario. On the run summary, scroll to **Artifacts** and click an artifact name to download its ZIP. Artifacts are kept for 14 days.

- **browser-screenshots** contains PNGs grouped by test and project. Look in the `views/` folders for the sea, port, shore, island chart and tactical pause. A failed run includes the views reached before failure.
- **playwright-report** contains the HTML report and its attachments. Extract the entire ZIP and run `npx playwright show-report path/to/extracted-folder` from the repository, pointing to the directory containing `index.html`. Open a failed test to inspect the screenshot, trace and any `browser-errors` attachment. The trace shows actions, console messages and network requests.

Local screenshots and failure traces are under `test-results/`. Run `npx playwright show-trace path/to/trace.zip` to inspect a local trace. Copy anything you want to keep before the next test run.

## Add a scenario

Create a `*.spec.mjs` file in `tests/browser/`. Import the shared fixture to check uncaught exceptions, console errors and failed requests from the first navigation. For example, this test checks the starting cargo.

```js
import { test, expect, newVoyage, activate, button } from './fixtures.mjs';

test('a fresh hold is empty', async ({ page }) => {
  await newVoyage(page, 374994);
  await activate(button(page, '0 of 24 cargo spaces used'));
  await expect(page.getByRole('dialog', { name: 'Cargo hold' })).toContainText('0 of 24');
});
```

Use `activate` for clicks and taps. Prefer accessible controls and wait for a visible result with Playwright assertions. For canvas targets, document the world, landmark and relative position. Keep saves read-only and use the UI for orders. To add a reference image, import `capture` and call `await capture(page, 'view-name')` after asserting the view is ready. Run all six projects before submitting.
