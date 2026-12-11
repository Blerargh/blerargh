import { expect, test } from '@playwright/test';

test('the Email link carries a mailto address', async ({ page }) => {
  await page.goto('./');

  await expect(page.getByRole('link', { name: 'Email', exact: true })).toHaveAttribute(
    'href',
    /^mailto:\S+@\S+$/,
  );
});

test('the profile links point at the approved addresses', async ({ page }) => {
  await page.goto('./');

  // The hero and the contact section each offer both links, and every one must point at the same address.
  const addresses = (name: string) =>
    page
      .getByRole('link', { name, exact: true })
      .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute('href')))]);

  expect(await addresses('GitHub')).toEqual(['https://github.com/Blerargh']);
  expect(await addresses('LinkedIn')).toEqual(['https://www.linkedin.com/in/terry-si/']);
});

test('every resume link serves a PDF, names itself a resume and carries the name on the page in its file name', async ({
  page,
  request,
}) => {
  await page.goto('./');

  const name = (await page.getByRole('heading', { level: 1 }).innerText()).trim().toLowerCase().replaceAll(' ', '-');
  const links = await page.locator('a[href$=".pdf"]').all();

  expect(links.length).toBeGreaterThan(0);
  for (const link of links) {
    const href = (await link.getAttribute('href')) ?? '';
    const response = await request.get(href);

    expect(response.status(), href).toBe(200);
    expect(response.headers()['content-type'], href).toContain('application/pdf');
    await expect(link).toHaveAccessibleName(/resume/i);
    expect(decodeURIComponent(href.split('/').pop() ?? '').toLowerCase(), href).toContain(name);
  }
});

test('every link to another origin carries noopener and noreferrer', async ({ page }) => {
  await page.goto('./');

  const rels = await page.locator('a[href]').evaluateAll((links) =>
    (links as HTMLAnchorElement[])
      .filter((link) => link.protocol.startsWith('http') && link.origin !== location.origin)
      .map((link) => link.relList.contains('noopener') && link.relList.contains('noreferrer')),
  );

  expect(rels.length).toBeGreaterThan(0);
  expect(rels).not.toContain(false);
});
