import { test as base, expect } from '@playwright/test';

export { expect };

export const test = base.extend({
  page: async ({ page }, use, info) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('console', message => {
      if (message.type() === 'error') {
        errors.push(`${message.location().url || page.url()}: ${message.text()}`);
      }
    });
    page.on('requestfailed', request => {
      errors.push(`${request.failure().errorText} ${request.url()}`);
    });
    page.on('response', response => {
      if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
    });

    await use(page);

    if (errors.length) {
      await info.attach('browser-errors', { body: errors.join('\n'), contentType: 'text/plain' });
      expect(errors, 'Browser and network errors').toEqual([]);
    }
  },
});

export function activate(locator, position) {
  return test.info().project.use.hasTouch ? locator.tap({ position }) : locator.click({ position });
}

export function button(page, name) {
  return page.getByRole('button', { name, exact: true });
}

export async function capture(page, name) {
  const info = test.info();
  const path = info.outputPath('views', name + '.png');
  await page.screenshot({ path });
  await info.attach(name, { path, contentType: 'image/png' });
}

export async function newVoyage(page, world) {
  await page.goto('./');
  await activate(button(page, "Captain's log"));
  await expect(page.getByRole('dialog')).toHaveAccessibleName("Captain's log");
  await activate(button(page, 'New voyage'));
  await page.getByLabel('World number').fill(String(world));
  await activate(button(page, 'Set sail'));
  await expect(page.getByRole('dialog')).toBeHidden();
}
