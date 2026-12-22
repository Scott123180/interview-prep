import { defineConfig, devices } from '@playwright/test';
import { e2eEnvironment, FAKE_MEDIA_ARGS, FIXTURE_LIBRARY, webServers } from './e2e/support/servers.ts';

// Constitution III: always headless, never takes focus. No headed, UI or debug modes anywhere.
const API_PORT = 4417;
const WEB_PORT = 5273;
const env = e2eEnvironment('e2e', { seed: FIXTURE_LIBRARY });

export default defineConfig({
  testDir: 'e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  globalTeardown: './e2e/support/teardown.ts',
  use: {
    ...devices['Desktop Chrome'],
    headless: true,
    launchOptions: { args: FAKE_MEDIA_ARGS },
    permissions: ['microphone'],
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    trace: 'retain-on-failure',
  },
  // The settings journey switches the shared library folder, so it runs after every other spec (D-044).
  projects: [
    { name: 'main', testIgnore: 'settings.spec.ts' },
    { name: 'settings', testMatch: 'settings.spec.ts', dependencies: ['main'] },
  ],
  webServer: webServers({ apiPort: API_PORT, webPort: WEB_PORT, configFile: env.configFile, cacheDir: env.cacheDir }),
});
