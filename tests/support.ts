import type { Page } from '@playwright/test';

export const BACKGROUNDS = { dark: 'rgb(15, 23, 42)', light: 'rgb(251, 250, 247)' } as const;

/**
 * Loads a path under a dark system setting with a saved light theme and reports what went wrong:
 * console errors, requests to other origins and policy violations.
 */
export async function loadWatched(page: Page, path: string, expectedStatus: number) {
  const errors: string[] = [];
  const origins = new Set<string>();
  page.on('console', (message) => {
    // Chrome reports a non-200 document as a console error; that one is the expected outcome.
    const documentStatus =
      expectedStatus !== 200 &&
      message.location().url === page.url() &&
      message.text().startsWith('Failed to load resource');
    if (message.type() === 'error' && !documentStatus) errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('request', (request) => origins.add(new URL(request.url()).origin));
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    localStorage.setItem('theme', 'light');
    const seen: string[] = [];
    Object.assign(window, { violations: seen });
    document.addEventListener('securitypolicyviolation', (event) => {
      seen.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  const response = await page.goto(path, { waitUntil: 'networkidle' });
  const violations = await page.evaluate(() => (window as unknown as { violations: string[] }).violations);
  return { status: response?.status(), errors, origins: [...origins], violations };
}
