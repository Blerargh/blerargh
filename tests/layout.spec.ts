import { expect, test, type Page } from '@playwright/test';

for (const width of [320, 375, 1366]) {
  test(`the page does not scroll sideways at ${String(width)} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );

    expect(overflow).toBeLessThanOrEqual(0);
  });
}

test('the navigation bar stays in view after scrolling to the bottom', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 400 });
  await page.goto('./');

  await page.evaluate(() => {
    // The page scrolls smoothly by default, so the assertion would run before the page had moved.
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });

  await expect(page.getByRole('banner')).toBeInViewport();
});

test('the navigation bar stays on one row at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('./');

  const box = await page.getByRole('banner').boundingBox();

  expect(box?.height).toBeLessThanOrEqual(72);
});

// The right edge of the column the page's content sits in, taken from the first section heading.
const contentRightEdge = async (page: Page) =>
  (await page.locator('main section[aria-labelledby] h2').first().evaluate((h) => h.getBoundingClientRect().right));

test('at 1366 px the last skill group and the last award reach the right edge of the content column', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  const skillsSection = page.locator('section[aria-labelledby="skills"]');

  const edge = await contentRightEdge(page);

  for (const container of [skillsSection.locator(':scope > dl'), skillsSection.locator(':scope > ul')]) {
    const last = await container.locator('xpath=./*[last()]').evaluate((child) => child.getBoundingClientRect().right);
    expect(last).toBeCloseTo(edge, 0);
  }
});

test('at 1366 px the last project card reaches the right edge of the grid', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');

  const last = page.locator('section[aria-labelledby="proj"]').getByRole('article').last();
  const card = await last.boundingBox();
  const grid = await last.locator('xpath=..').boundingBox();

  expect(card).not.toBeNull();
  expect(grid).not.toBeNull();
  expect((card?.x ?? 0) + (card?.width ?? 0)).toBeCloseTo((grid?.x ?? -1) + (grid?.width ?? 0), 0);
});
