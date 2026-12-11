import { expect, test, type Page } from '@playwright/test';
import { about } from '../src/data/about';
import { profile } from '../src/data/profile';

test('the portrait is an image with an accessible name', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('img', { name: /\S/ })).toBeVisible();
});

test('the introduction listing is a figure of ordered lines that shows the study, the years and the work', async ({
  page,
}) => {
  await page.goto('./');

  const listing = page.getByRole('figure');

  await expect(listing.locator('ol > li').first()).toBeVisible();
  for (const text of [...Object.values(profile.introduce), ...profile.links.map((link) => link.label)])
    await expect(listing).toContainText(text);
});

test('the arrows in the listing have real spaces around them in the text a reader copies', async ({ page }) => {
  await page.goto('./');

  const text = await page.getByRole('figure').evaluate((figure) => figure.textContent);

  expect(text).toContain('study ← ');
  expect(text).toContain('work ← ');
});

const afterListing = (page: Page) => page.getByRole('figure').locator('xpath=following-sibling::*');

test('after the listing the introduction holds only the goal, and the About paragraphs follow the award cards', async ({
  page,
}) => {
  await page.goto('./');

  expect(await afterListing(page).evaluateAll((all) => all.map((element) => element.tagName))).toEqual(['P']);
  await expect(afterListing(page)).toHaveText(profile.goal);
  const skills = page.locator('section[aria-labelledby="skills"]');
  const lastAward = about.awards.at(-1);
  if (!lastAward) throw new Error('about.awards is empty');
  const lastAwardCard = skills.getByRole('listitem').filter({ hasText: lastAward.name });
  for (const paragraph of about.paragraphs) {
    const text = skills.getByText(paragraph, { exact: true });
    await expect(text).toBeVisible();
    const followsAwardCards = await lastAwardCard.evaluate(
      (card, element) => (card.compareDocumentPosition(element as Node) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
      await text.elementHandle(),
    );
    expect(followsAwardCards, paragraph).toBe(true);
  }
});

test('each listing section link is named by its number and its section title', async ({ page }) => {
  await page.goto('./');

  const links = page.getByRole('figure').locator('a[href^="#"]');
  const count = await links.count();

  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index++) {
    const link = links.nth(index);
    const { visible, title } = await link.evaluate((anchor) => {
      const shown = anchor.cloneNode(true) as HTMLElement;
      shown.querySelectorAll('.sr-only').forEach((hidden) => { hidden.remove(); });
      const heading = document.querySelector(anchor.getAttribute('href') ?? '')?.cloneNode(true) as HTMLElement;
      heading.querySelector('i')?.remove();
      return { visible: shown.textContent.trim(), title: heading.textContent.trim() };
    });
    const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

    await expect(link).toHaveAccessibleName(new RegExp(`^${escape(visible)}.*${escape(title)}`));
  }
});
