import { defineConfig } from '@playwright/test';

const baseURL = 'http://127.0.0.1:4173/saltwater/';
const viewports = [
  { name: 'desktop', width: 1280, height: 800, mobile: false },
  { name: 'portrait', width: 390, height: 844, mobile: true },
  { name: 'landscape', width: 844, height: 390, mobile: true },
];

export default defineConfig({
  testDir: './tests/browser',
  forbidOnly: !!process.env.CI,
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  webServer: {
    command: 'node tests/browser/server.mjs',
    url: baseURL,
    reuseExistingServer: false,
  },
  use: {
    baseURL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
  },
  projects: ['chromium', 'webkit'].flatMap(browserName =>
    viewports.map(({ name, width, height, mobile }) => ({
      name: `${browserName}-${name}`,
      use: { browserName, viewport: { width, height }, isMobile: mobile, hasTouch: mobile },
    }))
  ),
});
