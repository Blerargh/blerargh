import { expect, test } from '@playwright/test';
import { profile } from '../src/data/profile';

test('the contact section says what the owner is looking for and offers the email in one named list', async ({
  page,
}) => {
  await page.goto('./');
  const contact = page.locator('section[aria-labelledby="contact"]');

  await expect(contact.locator('p')).toContainText(profile.lookingFor);
  await expect(contact.getByRole('link', { name: profile.email })).toHaveAttribute('href', `mailto:${profile.email}`);
  await expect(contact.getByRole('list')).toHaveCount(1);
  await expect(contact.getByRole('list')).toHaveAccessibleName(/\S/);
});

test('the contact links are the email, then each profile link, then each resume, in the data order', async ({
  page,
}) => {
  await page.goto('./');

  const links = page.locator('section[aria-labelledby="contact"] ul > li > a');
  // A resume's address is its file under the site's base path, so only the end is compared.
  const shown = [
    { name: profile.email, href: `mailto:${profile.email}`, exact: true },
    ...profile.links.map((link) => ({ name: link.label, href: link.href, exact: true })),
    ...profile.resumes.map((resume) => ({ name: `${resume.role} resume`, href: resume.file, exact: false })),
  ];

  await expect(links).toHaveCount(shown.length);
  for (const [index, { name, href, exact }] of shown.entries()) {
    const link = links.nth(index);
    await expect(link, name).toHaveText(name);
    const address = (await link.getAttribute('href')) ?? '';
    expect(exact ? address === href : address.endsWith(href), name).toBe(true);
  }
});
