import { test as base } from '@playwright/test';

/**
 * The gate screenshot run's fixed "now" (031, D-494): Wednesday 2026-12-30, 09:00 in New York, the
 * day the approved M8 screenshots were taken. Every screenshot fixture is dated around it (offers
 * and priorities up to 2026-12-28; Kestrel's screen 2027-01-06; Northwind's onsite 2027-01-14).
 * Time flows from this instant on both sides, so live timers still run (D-496).
 */
export const SCREENSHOT_NOW = '2026-12-30T09:00:00-05:00';

/** One time zone for the screenshot server and browser, so local days and times never depend on the machine. */
export const SCREENSHOT_TIME_ZONE = 'America/New_York';

/** The screenshot server's environment: its fixed clock (honoured only with the fake provider, D-497) and zone. */
export const screenshotServerEnv: Record<string, string> = { INTERVIEW_PREP_FIXED_NOW: SCREENSHOT_NOW, TZ: SCREENSHOT_TIME_ZONE };

/** Playwright's `test` for screenshots: each page's clock is installed at the fixed instant before the test uses it. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.clock.install({ time: SCREENSHOT_NOW });
    await use(page);
  },
});

export { expect } from '@playwright/test';
