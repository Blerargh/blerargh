import { expect, test } from '@playwright/test';
import { BACKGROUNDS } from './support';

for (const scheme of ['dark', 'light'] as const) {
  test(`the ${scheme} colour scheme paints its own background`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./');

    await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS[scheme]);
  });
}

test('the theme button switches the colour and the choice survives a reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('./');

  await page.getByRole('button', { name: 'Switch colour theme' }).click();
  await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS.light);

  await page.reload();
  await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS.light);
});

test('a saved theme is applied before the body exists, so the wrong theme never paints', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'light');
    const observer = new MutationObserver(() => {
      if (!document.querySelector('body')) return;
      Object.assign(window, { themeAtBody: document.documentElement.dataset['theme'] });
      observer.disconnect();
    });
    // The init script runs before the parser has created <html>, so it watches the document.
    observer.observe(document, { childList: true, subtree: true });
  });
  await page.goto('./');

  const themeAtBody = await page.evaluate(() => (window as unknown as { themeAtBody?: string }).themeAtBody);

  expect(themeAtBody).toBe('light');
});
