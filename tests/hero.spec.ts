import { expect, test, type Page } from '@playwright/test';
import { profile } from '../src/data/profile';

// The hero's resume and profile link rows, and the bar's Resume link that leads back to them.

test('the resume links in the hero share one outlined look', async ({ page }) => {
  await page.goto('./');

  const looks = await page.locator('#resume a').evaluateAll((links) =>
    links.map((link) => {
      const style = getComputedStyle(link);
      return {
        border: style.borderTopColor,
        borderWidth: style.borderTopWidth,
        background: style.backgroundColor,
        color: style.color,
        height: link.getBoundingClientRect().height,
      };
    }),
  );

  expect(looks.length).toBeGreaterThan(1);
  for (const look of looks) {
    expect(look).toEqual(looks[0]);
    expect(look.height).toBeGreaterThanOrEqual(44);
  }
  // Equal looks could still all be filled, so the shared background must be transparent.
  expect(looks[0]?.background).toBe('rgba(0, 0, 0, 0)');
  // And equal looks could still all lack the outline.
  expect(Number.parseFloat(looks[0]?.borderWidth ?? '0')).toBeGreaterThan(0);
});

test('the hero names its two link rows Resume (PDF) and Profiles', async ({ page }) => {
  await page.goto('./');

  const resumes = page.locator('#top').getByRole('list', { name: 'Resume (PDF)', exact: true });
  const profiles = page.locator('#top').getByRole('list', { name: 'Profiles', exact: true });

  await expect(resumes.getByRole('link')).toHaveCount(profile.resumes.length);
  await expect(profiles.getByRole('link')).toHaveText([...profile.links.map((link) => link.label), 'Email']);
});

// The label of each hero link row is the element that names the row's list.
const heroRows = (page: Page) =>
  page.locator('#top ul[aria-labelledby]').evaluateAll((lists) =>
    lists.map((list) => {
      const label = document.getElementById(list.getAttribute('aria-labelledby') ?? '')?.getBoundingClientRect();
      const box = list.getBoundingClientRect();
      return {
        listLeft: box.left,
        labelBottom: label?.bottom ?? NaN,
        listTop: box.top,
        labelMiddle: ((label?.top ?? NaN) + (label?.bottom ?? NaN)) / 2,
        listMiddle: (box.top + box.bottom) / 2,
      };
    }),
  );

test('at 1366 px both hero link lists start at the same x and each label is centred on its row', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');

  const rows = await heroRows(page);

  expect(rows).toHaveLength(2);
  expect(rows[1]?.listLeft).toBeCloseTo(rows[0]?.listLeft ?? -1, 0);
  for (const row of rows) expect(row.labelMiddle).toBeCloseTo(row.listMiddle, 0);
});

test('at 375 px each hero link label sits above its list', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');

  const rows = await heroRows(page);

  expect(rows).toHaveLength(2);
  for (const row of rows) expect(row.labelBottom).toBeLessThanOrEqual(row.listTop);
});

const barResume = (page: Page) =>
  page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Resume', exact: true });

const scrollToBottom = (page: Page) =>
  page.evaluate(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
  });

// The smooth scroll is over when the position stops changing.
async function scrollSettled(page: Page) {
  let last = -1;
  await expect
    .poll(async () => {
      const position = await page.evaluate(() => window.scrollY);
      const settled = position === last;
      last = position;
      return settled;
    })
    .toBe(true);
}

const firstResumeRing = (page: Page) =>
  page.locator('#resume a').first().evaluate((link) => getComputedStyle(link, '::after').animationName);
const firstRingTiming = (page: Page) =>
  page.locator('#resume a').first().evaluate((link) => {
    const ring = getComputedStyle(link, '::after');
    return `${ring.animationDuration} x${ring.animationIterationCount}`;
  });

// The first screen's name and portrait must clear the sticky bar after the jump to the top.
async function expectHeroBelowBar(page: Page) {
  const bar = await page.getByRole('banner').boundingBox();
  const barBottom = (bar?.y ?? 0) + (bar?.height ?? 0);
  for (const part of [page.locator('h1'), page.locator('#top img')]) {
    await expect(part).toBeInViewport({ ratio: 1 });
    expect((await part.boundingBox())?.y ?? 0).toBeGreaterThanOrEqual(barBottom);
  }
}

test('at 1366 px the bar\'s Resume link shows the name and portrait, highlights both resume buttons and is never current', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  // The hero is already in view at the top, so start at the bottom to make the click scroll.
  await scrollToBottom(page);

  await barResume(page).click();
  await scrollSettled(page);

  await expectHeroBelowBar(page);
  await expect(page.locator('#resume')).toHaveClass(/\bhighlight\b/);
  await expect.poll(() => firstResumeRing(page)).toBe('resume-pulse');
  // Twice is the requirement; the speed of each pulse is free to change.
  expect(await firstRingTiming(page)).toMatch(/ x2$/);
  await expect(barResume(page)).not.toHaveAttribute('aria-current', /.*/);
});

test('with reduced motion the highlight holds still instead of pulsing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  await scrollToBottom(page);

  await barResume(page).click();
  await scrollSettled(page);

  await expectHeroBelowBar(page);
  await expect.poll(() => firstResumeRing(page)).toBe('resume-hold');
  expect(await firstRingTiming(page)).toBe('1.5s x1');
});

test('each click on the bar\'s Resume link starts the highlight again', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  const starts = await page.locator('#resume').evaluateHandle((list) => {
    const seen = { count: 0 };
    list.addEventListener('animationstart', () => seen.count++);
    return seen;
  });
  const resumeLinks = await page.locator('#resume a').count();
  const count = () => starts.evaluate((seen) => seen.count);

  await barResume(page).click();
  await expect.poll(count).toBe(resumeLinks);
  await barResume(page).click();
  await expect.poll(count).toBe(resumeLinks * 2);
});

test('a click while the page already rests where the Resume link leads starts the highlight at once', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  // Loading with the hash leaves the page scrolled to the link's destination, so the click scrolls nothing.
  await page.goto('./#top');
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

  // A click from script: Playwright's own click produces a scrollend event here, which a visitor's
  // click does not, and that event would hide a highlight that waits for a scroll that never comes.
  await barResume(page).evaluate((link) => {
    (link as HTMLElement).click();
  });

  await expect(page.locator('#resume')).toHaveClass(/\bhighlight\b/, { timeout: 1000 });
});

test('the highlight waits until the scroll to the top has ended', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  await scrollToBottom(page);

  // Read in the same task as the click, before the smooth scroll can end.
  const atClick = await barResume(page).evaluate((link) => {
    (link as HTMLElement).click();
    return document.getElementById('resume')?.classList.contains('highlight');
  });
  await scrollSettled(page);

  expect(atClick).toBe(false);
  await expect(page.locator('#resume')).toHaveClass(/\bhighlight\b/);
});

test('a modified click on the Resume link leaves no highlight waiting for a later scroll', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  await scrollToBottom(page);

  await barResume(page).evaluate((link) => {
    // Stops the browser from opening a tab, while the page's own click listener still runs.
    addEventListener('click', (event) => {
      event.preventDefault();
    }, { capture: true, once: true });
    link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ctrlKey: true }));
  });
  // The visitor's own scroll later on ends with a scrollend event.
  await page.mouse.wheel(0, -400);
  await scrollSettled(page);

  await expect(page.locator('#resume')).not.toHaveClass(/\bhighlight\b/);
});

for (const hash of ['#top', '#resume']) {
  test(`loading the page with ${hash} in the address starts no highlight`, async ({ page }) => {
    await page.setViewportSize({ width: 1366, height: 800 });
    await page.goto(`./${hash}`);
    // Two frames let a highlight started on load show up.
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );

    await expect(page.locator('#resume')).not.toHaveClass(/\bhighlight\b/);
    expect(await firstResumeRing(page)).toBe('none');
  });
}

test('after the bar\'s Resume link the next Tab reaches the first resume button', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');
  await barResume(page).focus();

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');

  await expect(page.locator('#resume a').first()).toBeFocused();
});

test('at 375 x 667 the name stays below the bar after the jump to the top', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('./');
  await scrollToBottom(page);

  // The bar's Resume link is hidden on a phone; its home link leads to the same place.
  await page.getByRole('banner').locator('a[href="#top"]').first().click();
  await scrollSettled(page);

  await expectHeroBelowBar(page);
});
