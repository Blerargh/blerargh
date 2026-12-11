import { expect, test, type Page } from '@playwright/test';
import { BACKGROUNDS, loadWatched } from './support';

test('the head carries a description and the Open Graph card', async ({ page, request }) => {
  await page.goto('./');

  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'profile');
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', /\S/);
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', /\S/);
  const image = new URL((await page.locator('meta[property="og:image"]').getAttribute('content')) ?? '');
  expect(image.origin).toBe('https://blerargh.github.io');
  expect(image.pathname).toBe('/blerargh/og.png');

  // The public host is not served here; the same path on the preview server must answer.
  const served = await request.get(new URL(image.pathname, page.url()).href);

  expect(served.status()).toBe(200);
  expect(served.headers()['content-type']).toContain('image/png');
});

test('the page names one canonical URL and the Open Graph card and structured data repeat it', async ({
  page,
}) => {
  await page.goto('./');

  const canonical = new URL((await page.locator('link[rel="canonical"]').getAttribute('href')) ?? '');
  const person = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) ?? '',
  ) as Record<string, unknown>;

  expect(canonical.protocol).toBe('https:');
  expect(canonical.pathname).toBe(new URL(page.url()).pathname);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical.href);
  expect(person['url']).toBe(canonical.href);
});

test('the structured data describes the person', async ({ page }) => {
  await page.goto('./');

  const text = await page.locator('script[type="application/ld+json"]').textContent();
  const person = JSON.parse(text ?? '') as Record<string, unknown>;

  expect(person['@type']).toBe('Person');
  expect(person['name']).toBe(await page.getByRole('heading', { level: 1 }).textContent());
  const profiles = person['sameAs'] as string[];
  expect(profiles.length).toBeGreaterThan(0);
  expect(profiles.filter((url) => !url.startsWith('https://'))).toEqual([]);
  expect((person['affiliation'] as Record<string, unknown>)['name']).toMatch(/\S/);
});

test('the head sets the referrer policy', async ({ page }) => {
  await page.goto('./');

  await expect(page.locator('meta[name="referrer"]')).toHaveAttribute(
    'content',
    'strict-origin-when-cross-origin',
  );
});

const policyDirectives = async (page: Page) => {
  const policy = await page
    .locator('meta[http-equiv="content-security-policy"]')
    .getAttribute('content');
  return (policy ?? '').split(';').map((directive) => directive.trim());
};

/** The sources of one directive, without its name. */
const sourcesOf = (directives: string[], name: string) =>
  (directives.find((directive) => directive.startsWith(`${name} `)) ?? '').split(/\s+/).slice(1);

const HASH_SOURCE = /^'sha256-[A-Za-z0-9+/]+={0,2}'$/;

test('the content security policy allows scripts and styles only from the page and by hash', async ({
  page,
}) => {
  await page.goto('./');

  const directives = await policyDirectives(page);

  expect(directives).toContain("default-src 'self'");
  expect(directives).toContain("img-src 'self'");
  expect(directives).toContain("object-src 'none'");
  expect(directives).toContain("base-uri 'none'");
  expect(directives).toContain("form-action 'none'");
  for (const name of ['script-src', 'style-src']) {
    const sources = sourcesOf(directives, name);

    expect(sources, name).toContain("'self'");
    expect(sources.filter((source) => source !== "'self'" && !HASH_SOURCE.test(source)), name).toEqual([]);
    expect(sources.some((source) => HASH_SOURCE.test(source)), name).toBe(true);
  }
});

test('every inline script that runs and every inline style is allowed by a hash in the policy', async ({
  page,
}) => {
  await page.goto('./');

  const inline = await page.evaluate(() => ({
    scripts: [...document.querySelectorAll('script:not([src])')]
      .filter((script) => ['', 'module'].includes(script.getAttribute('type') ?? ''))
      .map((script) => script.textContent),
    styles: [...document.querySelectorAll('style')].map((style) => style.textContent),
  }));
  const directives = await policyDirectives(page);
  const sha256 = async (text: string) => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`;
  };

  expect(inline.scripts.length).toBeGreaterThan(0);
  expect(inline.styles.length).toBeGreaterThan(0);
  for (const [name, texts] of [
    ['script-src', inline.scripts],
    ['style-src', inline.styles],
  ] as const) {
    for (const text of texts) {
      expect(sourcesOf(directives, name), `${name}: ${text.slice(0, 40)}`).toContain(
        await sha256(text),
      );
    }
  }
});

test("loading the home page under the policy breaks nothing and stays on the page's origin", async ({
  page,
}) => {
  const { errors, origins, violations } = await loadWatched(page, './', 200);

  expect(violations).toEqual([]);
  expect(errors).toEqual([]);
  expect(origins).toEqual([new URL(page.url()).origin]);
  await expect(page.locator('body')).toHaveCSS('background-color', BACKGROUNDS.light);
});

test('the policy blocks an inline script that the page did not ship', async ({ page }) => {
  await page.goto('./');

  const violated = await page.evaluate(
    () =>
      new Promise<string | null>((resolve) => {
        document.addEventListener(
          'securitypolicyviolation',
          (event) => {
            resolve(event.violatedDirective);
          },
          { once: true },
        );
        setTimeout(() => {
          resolve(null);
        }, 5000);
        const script = document.createElement('script');
        script.textContent = 'window.injected = true;';
        document.head.append(script);
      }),
  );

  expect(violated).toMatch(/script-src/);
  expect(await page.evaluate(() => 'injected' in window)).toBe(false);
});
