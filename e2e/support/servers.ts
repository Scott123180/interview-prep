import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PlaywrightTestConfig } from '@playwright/test';

export interface E2eEnvironment {
  tmpDir: string;
  configFile: string;
  libraryDir: string;
}

/**
 * One temporary folder per run, holding the app config and the library.
 * Playwright loads the config in the runner and in each worker; the folder path is kept in an
 * environment variable so workers (which inherit it) reuse the runner's folder.
 */
export function e2eEnvironment(name: string): E2eEnvironment {
  const key = `INTERVIEW_PREP_E2E_TMP_${name.toUpperCase()}`;
  const existing = process.env[key];
  const tmpDir = existing ?? mkdtempSync(join(tmpdir(), `interview-prep-${name}-`));
  const env = { tmpDir, configFile: join(tmpDir, 'config.yaml'), libraryDir: join(tmpDir, 'library') };
  if (!existing) {
    process.env[key] = tmpDir;
    mkdirSync(env.libraryDir);
    writeFileSync(env.configFile, `library: ${env.libraryDir}\n`);
  }
  return env;
}

/** The real server (fake AI, temp config) and the Vite web app, on ports that never clash with `npm run dev`. */
export function webServers(opts: { apiPort: number; webPort: number; configFile: string }): PlaywrightTestConfig['webServer'] {
  return [
    {
      command: 'node_modules/.bin/tsx apps/server/src/index.ts',
      url: `http://127.0.0.1:${opts.apiPort}/api/health`,
      env: { PORT: String(opts.apiPort), AI_PROVIDER: 'fake', AI_FAKE_SCRIPT: 'e2e/fixtures/ai-script.yaml', INTERVIEW_PREP_CONFIG: opts.configFile },
      reuseExistingServer: false,
      stdout: 'ignore',
    },
    {
      // --bypass-lock: E2E uses its own ports, so it may run while `npm run dev` is open (Vite 8 locks one dev server per project).
      command: 'node_modules/.bin/vite apps/web --logLevel warn --bypass-lock',
      url: `http://127.0.0.1:${opts.webPort}`,
      env: { WEB_PORT: String(opts.webPort), API_PORT: String(opts.apiPort) },
      reuseExistingServer: false,
    },
  ];
}
