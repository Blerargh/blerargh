import { expect, test } from '@playwright/test';

test('at 375 x 667 the name and every hero resume link lie inside the first screen', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const bottoms = await page
    .locator('h1, #resume a')
    .evaluateAll((all) => all.map((element) => element.getBoundingClientRect().bottom));

  expect(bottoms.length).toBeGreaterThan(1);
  for (const bottom of bottoms) expect(bottom).toBeLessThanOrEqual(667);
});

test('at 375 px every link and button outside running text is at least 44 px tall', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const short = await page.locator('a[href], button').evaluateAll((controls) =>
    controls
      .filter((control) => {
        const box = control.getBoundingClientRect();
        // Hidden controls have no box; the skip link waits off screen until it is focused.
        if (box.width === 0 || box.height === 0 || box.right <= 0) return false;
        // WCAG 2.5.8 inline exception: a link inside running text is not a target of its own.
        // The listing's section links are inside the figure: their touch area is an overlay, checked by the next test.
        const inRunningText = control.closest('p, figure') !== null;
        const item = control.closest('li');
        const inBullet = item !== null && getComputedStyle(item).listStyleType !== 'none';
        return !inRunningText && !inBullet && box.height < 44;
      })
      .map((control) => `${control.tagName} ${control.textContent.trim()} ${String(control.getBoundingClientRect().height)}`),
  );

  expect(short).toEqual([]);
});

test('at 375 px a tap just above each listing section link still hits that link', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const misses = await page.getByRole('figure').locator('a[href^="#"]').evaluateAll((links) =>
    links.flatMap((link) => {
      link.scrollIntoView({ block: 'center', behavior: 'instant' });
      const box = link.getBoundingClientRect();
      const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2 - 14);
      return link.contains(hit) ? [] : [link.textContent.trim()];
    }),
  );

  expect(await page.getByRole('figure').locator('a[href^="#"]').count()).toBeGreaterThan(0);
  expect(misses).toEqual([]);
});

// 320 px is where the bar has the least room (about 4 px of slack).
for (const width of [320, 375]) {
  test(`at ${String(width)} px consecutive navigation bar controls are at least 8 px apart`, async ({ page }) => {
    await page.setViewportSize({ width, height: 667 });
    await page.goto('./');

    const edges = await page
      .getByRole('banner')
      .locator('a, button')
      .evaluateAll((controls) =>
        controls
          .map((control) => control.getBoundingClientRect())
          .filter((box) => box.width > 0)
          .sort((a, b) => a.left - b.left)
          .map((box) => ({ left: box.left, right: box.right })),
      );

    expect(edges.length).toBeGreaterThan(2);
    for (const [index, edge] of edges.slice(1).entries()) {
      expect(edge.left - (edges[index]?.right ?? 0)).toBeGreaterThanOrEqual(8);
    }
  });
}

for (const width of [375, 1366]) {
  test(`at ${String(width)} px with the root font at 150 % the portrait is as wide as it is tall`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('font-size', '150%', 'important');
    });

    const box = await page.getByRole('img', { name: /\S/ }).boundingBox();

    expect(box).not.toBeNull();
    expect(Math.abs((box?.width ?? 0) - (box?.height ?? 0))).toBeLessThanOrEqual(1);
  });
}

test('at 375 x 667 with the root font at 200 % an anchored heading lands below the navigation bar', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');
  await page.evaluate(() => {
    document.documentElement.style.setProperty('font-size', '200%', 'important');
  });
  const links = page.getByRole('banner').getByRole('list').first().locator('a[href^="#"]').filter({ visible: true });
  const count = await links.count();

  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const link = links.nth(index);
    const hash = (await link.getAttribute('href')) ?? '';
    await link.click();

    const header = await page.getByRole('banner').boundingBox();
    const heading = await page.locator(hash).boundingBox();

    expect(heading?.y ?? 0, hash).toBeGreaterThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
  }
});

// 40 px, not 44: at 320 px a 44 px box would leave less than the 8 px the spacing test asks for.
test('at 375 px the navigation bar home link is at least 40 px wide', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const box = await page.getByRole('banner').locator('a[href="#top"]').first().boundingBox();

  expect(box?.width ?? 0).toBeGreaterThanOrEqual(40);
});

test.describe('a phone held sideways', () => {
  test.use({ viewport: { width: 852, height: 393 }, hasTouch: true, isMobile: true });

  test('every navigation bar link and button is at least 44 px tall', async ({ page }) => {
    await page.goto('./');

    // Setup check: the emulation really is a coarse pointer, or the test proves nothing about touch.
    expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(true);
    const boxes = await page
      .getByRole('banner')
      .locator('a, button')
      .evaluateAll((controls) =>
        controls
          .map((control) => ({ name: control.textContent.trim(), box: control.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 0)
          .map(({ name, box }) => ({ name, height: box.height })),
      );
    const short = boxes.filter(({ height }) => height < 44).map(({ name, height }) => `${name} ${String(height)}`);

    expect(boxes.length).toBeGreaterThan(2);
    expect(short).toEqual([]);
  });
});

test('at 375 px the contact email button has a row to itself, above the other contact links', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const links = page.locator('section[aria-labelledby="contact"] ul a');
  const boxes = await links.evaluateAll((all) => all.map((link) => link.getBoundingClientRect().toJSON() as DOMRect));
  const [email, ...others] = boxes;

  expect(others.length).toBeGreaterThan(0);
  for (const other of others) expect(other.top).toBeGreaterThanOrEqual(email?.bottom ?? Infinity);
});
