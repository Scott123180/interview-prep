import { defineConfig, devices } from '@playwright/test';
import { SCREENSHOT_TIME_ZONE, screenshotServerEnv } from './e2e/support/clock.ts';
import { e2eEnvironment, FAKE_MEDIA_ARGS, FIXTURE_LIBRARY, FIXTURE_OFFER_LIBRARY, FIXTURE_PLAN_LIBRARY, FIXTURE_STORY_LIBRARY, webServers } from './e2e/support/servers.ts';

// Headless only (constitution III). Run through `npm run screenshots -- M<n>`.
const API_PORT = 4418;
const WEB_PORT = 5274;
// The fixture plan is seeded here only: the E2E journeys build their own plan (D-184).
const env = e2eEnvironment('shots', { seed: [FIXTURE_LIBRARY, FIXTURE_PLAN_LIBRARY, FIXTURE_STORY_LIBRARY, FIXTURE_OFFER_LIBRARY] });

export default defineConfig({
  testDir: 'e2e/screenshots',
  testMatch: '**/*.screenshot.ts',
  fullyParallel: true,
  forbidOnly: true,
  reporter: [['list']],
  globalTeardown: './e2e/support/teardown.ts',
  use: {
    ...devices['Desktop Chrome'],
    headless: true,
    launchOptions: { args: FAKE_MEDIA_ARGS },
    permissions: ['microphone'],
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
    // One fixed zone (031); each page's clock starts at the fixed instant (e2e/support/clock.ts).
    timezoneId: SCREENSHOT_TIME_ZONE,
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
  },
  projects: [
    { name: 'main', testIgnore: '**/behind.screenshot.ts' },
    // The behind-schedule shots rewrite the fixture plan, so they run after every other shot (014).
    { name: 'behind', testMatch: '**/behind.screenshot.ts', dependencies: ['main'] },
  ],
  webServer: webServers({ apiPort: API_PORT, webPort: WEB_PORT, configFile: env.configFile, cacheDir: env.cacheDir, serverEnv: screenshotServerEnv }),
});
