import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_22_AA = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const width of [1280, 320]) {
  for (const scheme of ['dark', 'light'] as const) {
    test(`the page has no WCAG 2.2 AA violation at ${String(width)} px in the ${scheme} colour scheme`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('./');

      const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();

      expect(results.violations).toEqual([]);
    });
  }
}

for (const scheme of ['dark', 'light'] as const) {
  test(`the not-found page has no WCAG 2.2 AA violation in the ${scheme} colour scheme`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('missing');

    const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();

    expect(results.violations).toEqual([]);
  });
}
