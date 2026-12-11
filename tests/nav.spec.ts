import { expect, test, type Page } from '@playwright/test';

const barLinks = (page: Page) =>
  page.getByRole('navigation', { name: 'Sections' }).locator('ul a[href^="#"]');

const everyBarHash = (page: Page) =>
  barLinks(page).evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).hash));

// A section link targets a section heading; the "Resume" link targets the top of the page (#top).
const navigationHashes = (page: Page) =>
  barLinks(page).evaluateAll((links) =>
    links
      .map((link) => (link as HTMLAnchorElement).hash)
      .filter((hash) => document.querySelector(`main section[aria-labelledby] > h2${hash}`) !== null),
  );

test('every link in the navigation bar that stays on the page points at an element on it', async ({
  page,
}) => {
  await page.goto('./');

  const hashes = await everyBarHash(page);
  const missing = await page.evaluate(
    (ids) => ids.filter((hash) => document.getElementById(hash.slice(1)) === null),
    hashes,
  );

  expect(hashes.length).toBeGreaterThan(0);
  expect(missing).toEqual([]);
});

const currentLinks = (page: Page) =>
  page
    .getByRole('navigation', { name: 'Sections' })
    .locator('a[aria-current]')
    .evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).hash));

test('after scrolling a section heading to the top only its navigation link is current', async ({
  page,
}) => {
  // A short window lets even the last heading come to the top, or the page end first.
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto('./');
  const hashes = await navigationHashes(page);
  const sectionCount = await page.locator('main section[aria-labelledby]').count();

  expect(sectionCount).toBeGreaterThan(0);
  expect(hashes).toHaveLength(sectionCount);
  for (const hash of hashes) {
    await page.locator(hash).evaluate((heading) => {
      heading.scrollIntoView({ behavior: 'instant', block: 'start' });
    });

    await expect.poll(() => currentLinks(page), { message: hash }).toEqual([hash]);
  }
});

test('at the bottom of the page only the last section link is current', async ({ page }) => {
  await page.goto('./');
  const lastHash = (await navigationHashes(page)).at(-1);

  await page.evaluate(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });

  await expect.poll(() => currentLinks(page)).toEqual([lastHash]);
});

test('at the top of the page no navigation link is current', async ({ page }) => {
  await page.goto('./');

  await expect(page.locator('main section[aria-labelledby]').first()).toBeAttached();
  expect(await currentLinks(page)).toEqual([]);
});

test('at 1366 px the section number is part of the heading and link names', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');

  const headings = await page.locator('main section[aria-labelledby] h2').all();
  const links = (await navigationHashes(page)).map((hash) =>
    barLinks(page).and(page.locator(`[href="${hash}"]`)),
  );

  expect(headings.length).toBeGreaterThan(0);
  expect(links.length).toBeGreaterThan(0);
  for (const element of [...headings, ...links]) {
    await expect(element).toHaveAccessibleName(/^§\d+ \S/);
  }
});

test('on a page that cannot scroll the last section link is not current', async ({ page }) => {
  await page.goto('./');
  const lastHash = (await navigationHashes(page)).at(-1) ?? '';
  const pageHeight = await page.evaluate(() => document.documentElement.scrollHeight);
  await page.setViewportSize({ width: 1280, height: pageHeight + 200 });
  await page.reload();

  const lastHeading = await page.locator(lastHash).boundingBox();
  // Setup check: the last heading is below the reading line, so only the bottom-of-page rule could mark it.
  expect(lastHeading?.y ?? 0).toBeGreaterThan((pageHeight + 200) * 0.35);
  expect(await currentLinks(page)).not.toContain(lastHash);
});
