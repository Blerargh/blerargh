import { expect, test } from '@playwright/test';

// The expectations come from the page itself: the order of the section headings is the order the numbers must follow.
test('the bar, the headings and the listing show the same section numbers, 1 to n, in page order', async ({
  page,
}) => {
  // The bar shows its numbers only on a wide screen.
  await page.setViewportSize({ width: 1366, height: 800 });
  await page.goto('./');

  const { headings, bar, listing } = await page.evaluate(() => {
    const numberIn = (element: Element) => {
      const shown = element.cloneNode(true) as HTMLElement;
      shown.querySelectorAll('.sr-only').forEach((hidden) => { hidden.remove(); });
      return shown.querySelector('i')?.textContent.trim() ?? shown.textContent.trim();
    };
    const sections = [...document.querySelectorAll('main section[aria-labelledby] > h2')];
    const ids = new Set(sections.map((heading) => heading.id));
    const toTarget = (link: Element) => ({ id: link.getAttribute('href')?.slice(1) ?? '', number: numberIn(link) });
    return {
      headings: sections.map((heading) => ({ id: heading.id, number: numberIn(heading) })),
      bar: [...document.querySelectorAll('nav[aria-label="Sections"] ul a[href^="#"]')]
        .filter((link) => ids.has(link.getAttribute('href')?.slice(1) ?? ''))
        .map(toTarget),
      listing: [...document.querySelectorAll('figure a[href^="#"]')].map(toTarget),
    };
  });

  const expected = headings.map((heading, index) => ({ id: heading.id, number: `§${String(index + 1)}` }));

  expect(headings.length).toBeGreaterThan(0);
  expect(headings).toEqual(expected);
  expect(bar).toEqual(expected);
  expect(listing.length).toBeGreaterThan(0);
  for (const link of listing)
    expect(link, link.id).toEqual(expected.find((section) => section.id === link.id));
});
