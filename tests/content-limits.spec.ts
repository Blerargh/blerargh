import { expect, test } from '@playwright/test';

// How the page copes with content that is longer or stranger than the real data.

test.use({ viewport: { width: 320, height: 800 } });

const longWord = 'x'.repeat(60);

const fields = [
  { name: 'hero name', selector: '#top h1' },
  { name: 'project title', selector: '[aria-labelledby="proj"] article h3' },
  { name: 'award result', selector: '[aria-labelledby="skills"] li > p' },
  { name: 'experience bullet', selector: '[aria-labelledby="exp"] article ul > li' },
];

for (const field of fields) {
  test(`a 60-character unbroken word in the ${field.name} neither scrolls the page sideways nor squashes the photo`, async ({
    page,
  }) => {
    await page.goto('./');
    // The check is of a CSS rule over the whole page, so the live text is replaced instead of editing the data.
    await page.locator(field.selector).first().evaluate((element, text) => {
      element.textContent = text;
    }, longWord);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect.soft(overflow).toBeLessThanOrEqual(0);

    const photo = await page.locator('#top img').first().boundingBox();
    expect(photo?.width).toBeCloseTo(photo?.height ?? Number.NaN, 0);
  });
}
