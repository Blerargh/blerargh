import { expect, test, type Browser } from '@playwright/test';

// Core Web Vitals "good" thresholds (web.dev/articles/vitals); the lab budget of the plan.
const LCP_MS = 2500;
const CLS = 0.1;
// Total blocking time is not a field vital; 200 ms is the Lighthouse "good" band.
const TBT_MS = 200;
const LONG_TASK_MS = 50;

// Lighthouse-style mobile lab profile: 4x slower CPU, slow 4G.
const CPU_SLOWDOWN = 4;
const SLOW_4G = {
  offline: false,
  downloadThroughput: 1_600_000 / 8,
  uploadThroughput: 750_000 / 8,
  latency: 150,
};
const LOADS = 3;

interface Sample {
  lcp: number;
  cls: number;
  tbt: number;
}

interface Recorded {
  lcp: number[];
  shifts: number[];
  longTasks: number[];
}

const median = (values: number[]) => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN;

/**
 * Loads the page once in a fresh, throttled browser context and reads the lab metrics.
 * With `html`, the URL is answered with that page instead of the server's.
 */
async function measureLoad(browser: Browser, url: string, html?: string): Promise<Sample> {
  const context = await browser.newContext();
  try {
    if (html !== undefined) {
      await context.route(url, (route) => route.fulfill({ contentType: 'text/html', body: html }));
    }
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', SLOW_4G);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: CPU_SLOWDOWN });
    await page.addInitScript(() => {
      const recorded: Recorded = { lcp: [], shifts: [], longTasks: [] };
      Object.assign(window, { recorded });
      const observe = (type: string, onEntry: (entry: PerformanceEntry) => void) => {
        new PerformanceObserver((list) => {
          list.getEntries().forEach(onEntry);
        }).observe({ type, buffered: true });
      };
      observe('largest-contentful-paint', (entry) => recorded.lcp.push(entry.startTime));
      observe('layout-shift', (entry) => {
        const shift = entry as PerformanceEntry & { value: number; hadRecentInput: boolean };
        if (!shift.hadRecentInput) recorded.shifts.push(shift.value);
      });
      observe('longtask', (entry) => recorded.longTasks.push(entry.duration));
    });

    await page.goto(url, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle');
    const recorded = await page.evaluate(() => (window as unknown as { recorded: Recorded }).recorded);

    return {
      lcp: recorded.lcp.at(-1) ?? Infinity,
      cls: recorded.shifts.reduce((sum, value) => sum + value, 0),
      tbt: recorded.longTasks.reduce((sum, ms) => sum + Math.max(0, ms - LONG_TASK_MS), 0),
    };
  } finally {
    await context.close();
  }
}

// One load at a time: parallel loads would compete for the throttled CPU and network.
test.describe.configure({ mode: 'serial' });

// A page that blocks the main thread for 200 ms and, after load, inserts content above what is
// already painted.
const CONTROL_PAGE = `<!doctype html>
<title>Measurement control</title>
<p style="height: 300px">Existing content</p>
<script>
  const end = performance.now() + 200;
  while (performance.now() < end);
  addEventListener('load', () => {
    setTimeout(() => {
      const banner = document.createElement('p');
      banner.style.height = '120px';
      banner.textContent = 'Late content';
      document.body.prepend(banner);
    }, 100);
  });
</script>`;

test('the measurement reports a long task and a layout shift when a page has them', async ({
  browser,
  baseURL,
}) => {
  const sample = await measureLoad(browser, new URL('measurement-control', baseURL).href, CONTROL_PAGE);

  expect(sample.tbt).toBeGreaterThan(0);
  expect(sample.cls).toBeGreaterThan(0);
});

test.describe('lab performance, median of three loads on a throttled mobile profile', () => {
  let samples: Sample[] = [];

  test.beforeAll(async ({ browser, baseURL }) => {
    test.setTimeout(180_000);
    samples = [];
    for (let load = 0; load < LOADS; load++) {
      samples.push(await measureLoad(browser, baseURL ?? ''));
    }
    console.log(`perf samples: ${JSON.stringify(samples)}`);
  });

  test(`largest contentful paint is at most ${String(LCP_MS)} ms`, () => {
    const lcp = median(samples.map((sample) => sample.lcp));
    console.log(`LCP median ${lcp.toFixed(0)} ms`);

    expect(lcp).toBeLessThanOrEqual(LCP_MS);
  });

  test(`cumulative layout shift is at most ${String(CLS)}`, () => {
    const cls = median(samples.map((sample) => sample.cls));
    console.log(`CLS median ${cls.toFixed(4)}`);

    expect(cls).toBeLessThanOrEqual(CLS);
  });

  test(`total blocking time is at most ${String(TBT_MS)} ms`, () => {
    const tbt = median(samples.map((sample) => sample.tbt));
    console.log(`TBT median ${tbt.toFixed(0)} ms`);

    expect(tbt).toBeLessThanOrEqual(TBT_MS);
  });
});
