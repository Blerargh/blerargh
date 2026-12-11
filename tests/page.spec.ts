import { expect, test } from '@playwright/test';

test('the page loads with one h1', async ({ page }) => {
  const response = await page.goto('./');

  expect(response?.status()).toBe(200);
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/\S/);
});

test('the skip link is the first focusable element', async ({ page }) => {
  await page.goto('./');

  await page.keyboard.press('Tab');

  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
});

test('every section has an accessible name', async ({ page }) => {
  await page.goto('./');

  const sections = await page.locator('section').count();

  expect(sections).toBeGreaterThan(0);
  // A section without a name is not exposed as a region.
  await expect(page.getByRole('region')).toHaveCount(sections);
});

test('the page has one contentinfo landmark and it is outside main', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('contentinfo')).toHaveCount(1);
  await expect(page.getByRole('main').getByRole('contentinfo')).toHaveCount(0);
});
