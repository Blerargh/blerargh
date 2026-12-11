import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:4322/blerargh/';

// Tests run against the production build, in the installed Chrome.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  reporter: 'list',
  use: { baseURL, channel: 'chrome' },
  projects: [{ name: 'functional' }],
  webServer: {
    command: 'npm run build && npm run preview',
    url: baseURL,
    timeout: 120_000,
  },
});
