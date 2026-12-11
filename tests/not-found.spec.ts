import { expect, test } from '@playwright/test';
import { BACKGROUNDS, loadWatched } from './support';

// A path with several segments is what GitHub Pages answers with the same 404 page.
for (const path of ['missing', 'a/b/c']) {
  test(`"${path}" answers 404 with a link back to the home page and breaks nothing under the policy`, async ({
    page,
  }) => {
    const { status, errors, origins, violations } = await loadWatched(page, path, 404);

    expect(status).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /home/i })).toHaveAttribute('href', '/blerargh/');
    expect(violations).toEqual([]);
    expect(errors).toEqual([]);
    expect(origins).toEqual([new URL(page.url()).origin]);
    await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS.light);
  });
}
