import { defineConfig, devices } from '@playwright/test';
import { e2eEnvironment, FIXTURE_LIBRARY, webServers } from './e2e/support/servers.ts';

// Headless only (constitution III). Run through `npm run screenshots -- M<n>`.
const API_PORT = 4418;
const WEB_PORT = 5274;
const env = e2eEnvironment('shots', { seed: FIXTURE_LIBRARY });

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
    viewport: { width: 1280, height: 800 },
    colorScheme: 'light',
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
  },
  webServer: webServers({ apiPort: API_PORT, webPort: WEB_PORT, configFile: env.configFile }),
});
