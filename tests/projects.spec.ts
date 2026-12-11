import { expect, test, type Page } from '@playwright/test';

// The tile is the first child of the row that holds the kind line and the title.
const projectTiles = (page: Page) =>
  page.locator('section[aria-labelledby="proj"] article').evaluateAll((cards) =>
    cards.map((card) => {
      // A missing tile or title throws, which fails the test.
      const tile = card.querySelector(':scope > :first-child > :first-child') as Element;
      const title = card.querySelector('h3') as Element;
      const image = tile.querySelector('img');
      const size = (element: Element) => {
        const { width, height } = element.getBoundingClientRect();
        return [width, height];
      };
      return {
        name: title.textContent.trim(),
        titleLeft: title.getBoundingClientRect().left,
        tileRight: tile.getBoundingClientRect().right,
        tileSize: size(tile),
        cardImages: card.querySelectorAll('img').length,
        alt: image?.getAttribute('alt'),
        imageSize: image && size(image),
        hidden: tile.getAttribute('aria-hidden'),
        text: tile.textContent.trim(),
        background: getComputedStyle(tile).backgroundColor,
      };
    }),
  );

test('every project card has a square tile of the same size beside its title', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');

  const tiles = await projectTiles(page);

  expect(tiles.length).toBeGreaterThan(0);
  for (const tile of tiles) {
    expect(tile.tileSize, tile.name).toEqual(tiles[0]?.tileSize);
    expect(tile.tileSize[0], tile.name).toBe(tile.tileSize[1]);
    expect(tile.tileRight, tile.name).toBeLessThanOrEqual(tile.titleLeft);
  }
});

for (const scheme of ['dark', 'light'] as const) {
  test(`in the ${scheme} theme a project logo is a 44 px decorative image on white and a tile without one shows hidden initials`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('./');

    const tiles = await projectTiles(page);

    // Setup check: both kinds of tile exist, or one branch below would pass without running.
    expect(tiles.some((tile) => tile.imageSize)).toBe(true);
    expect(tiles.some((tile) => !tile.imageSize)).toBe(true);
    for (const tile of tiles) {
      expect(tile.cardImages, tile.name).toBe(tile.imageSize ? 1 : 0);
      if (tile.imageSize) {
        expect(tile.imageSize, tile.name).toEqual([44, 44]);
        expect(tile.alt, tile.name).toBe('');
        // A white tile keeps dark icons visible on the dark theme.
        expect(tile.background, tile.name).toBe('rgb(255, 255, 255)');
      } else {
        expect(tile.hidden, tile.name).toBe('true');
        expect(tile.text, tile.name).toMatch(/^\S{1,2}$/u);
      }
    }
    // The box size comes from the width and height attributes, so check the files really load.
    for (const image of await page.locator('section[aria-labelledby="proj"] article img').all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((img) => (img as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
    }
  });
}

// What each card shows, read from the page: its definition rows and the row of links or note at the bottom.
const projectCards = (page: Page) =>
  page.locator('section[aria-labelledby="proj"] article').evaluateAll((cards) =>
    cards.map((card) => ({
      name: card.querySelector('h3')?.textContent.trim() ?? '',
      rows: [...card.querySelectorAll('dl > dt')].map((term) => ({
        label: term.textContent.trim(),
        value: term.nextElementSibling?.textContent.trim() ?? '',
      })),
      links: card.querySelectorAll('a[href]').length,
      footer: card.lastElementChild?.textContent.trim() ?? '',
    })),
  );

test('every project card shows its role', async ({ page }) => {
  await page.goto('./');

  const cards = await projectCards(page);

  expect(cards.length).toBeGreaterThan(0);
  for (const card of cards) {
    const role = card.rows.find((row) => row.label === 'Role:');
    expect(role?.value, card.name).toMatch(/\S/);
  }
});

test('a project card shows a Built row only when it has text for it', async ({ page }) => {
  await page.goto('./');

  const cards = await projectCards(page);
  const built = (card: (typeof cards)[number]) => card.rows.filter((row) => row.label === 'Built:');

  // Setup check: cards with and without the row exist, or one branch below would pass without running.
  expect(cards.some((card) => built(card).length > 0)).toBe(true);
  expect(cards.some((card) => built(card).length === 0)).toBe(true);
  for (const card of cards) {
    expect(built(card).length, card.name).toBeLessThanOrEqual(1);
    for (const row of built(card)) expect(row.value, card.name).toMatch(/\S/);
  }
});

test('a project card without links shows its note in their place', async ({ page }) => {
  await page.goto('./');

  const cards = await projectCards(page);

  // Setup check: cards with and without links exist, or one branch below would pass without running.
  expect(cards.some((card) => card.links === 0)).toBe(true);
  expect(cards.some((card) => card.links > 0)).toBe(true);
  for (const card of cards.filter((c) => c.links === 0)) expect(card.footer, card.name).toMatch(/\S/);
});
