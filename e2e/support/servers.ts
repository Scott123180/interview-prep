import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { PlaywrightTestConfig } from '@playwright/test';

export interface E2eEnvironment {
  tmpDir: string;
  configFile: string;
  libraryDir: string;
  /** The speech cache of the run (017), never the user's. */
  cacheDir: string;
}

/** Fixture sessions with reports (specs/008-history/contracts/files.md), copied into each run's library. */
export const FIXTURE_LIBRARY = 'e2e/fixtures/library';

/** The screenshot fixture plan (012), laid over the fixture library for the gate screenshots only. */
export const FIXTURE_PLAN_LIBRARY = 'e2e/fixtures/plan-library';

/** The screenshot fixture stories and a graded rehearsal (019, D-313), for the gate screenshots only. */
export const FIXTURE_STORY_LIBRARY = 'e2e/fixtures/story-library';

/** Two screenshot fixture offers and priorities (024), for the gate screenshots only: the E2E journey types its own. */
export const FIXTURE_OFFER_LIBRARY = 'e2e/fixtures/offer-library';

/**
 * One temporary folder per run, holding the app config and the library (seeded from `seed`, in order).
 * Playwright loads the config in the runner and in each worker; the folder path is kept in an
 * environment variable so workers (which inherit it) reuse the runner's folder.
 */
export function e2eEnvironment(name: string, options: { seed?: string | string[] } = {}): E2eEnvironment {
  const key = `INTERVIEW_PREP_E2E_TMP_${name.toUpperCase()}`;
  const existing = process.env[key];
  const tmpDir = existing ?? mkdtempSync(join(tmpdir(), `interview-prep-${name}-`));
  const env = { tmpDir, configFile: join(tmpDir, 'config.yaml'), libraryDir: join(tmpDir, 'library'), cacheDir: join(tmpDir, 'cache') };
  if (!existing) {
    process.env[key] = tmpDir;
    mkdirSync(env.libraryDir);
    for (const seed of [options.seed ?? []].flat()) cpSync(seed, env.libraryDir, { recursive: true });
    writeFileSync(env.configFile, `library: ${env.libraryDir}\n`);
  }
  return env;
}

/** The real server (fake AI, temp config) and the Vite web app, on ports that never clash with `npm run dev`. */
export function webServers(opts: { apiPort: number; webPort: number; configFile: string; cacheDir: string; serverEnv?: Record<string, string> }): PlaywrightTestConfig['webServer'] {
  return [
    {
      command: 'node_modules/.bin/tsx apps/server/src/index.ts',
      url: `http://127.0.0.1:${opts.apiPort}/api/health`,
      env: {
        PORT: String(opts.apiPort),
        AI_PROVIDER: 'fake',
        AI_FAKE_SCRIPT: 'e2e/fixtures/ai-script.yaml',
        // Speech to text is the fake too: no sidecar, no model, no microphone (016, D-252).
        STT_PROVIDER: 'fake',
        STT_FAKE_SCRIPT: 'e2e/fixtures/stt-script.yaml',
        // Voices are the fake too: silent WAVs, no Piper; the speech cache goes to the run's folder (017).
        TTS_PROVIDER: 'fake',
        TTS_FAKE_SCRIPT: 'e2e/fixtures/tts-script.yaml',
        XDG_CACHE_HOME: opts.cacheDir,
        INTERVIEW_PREP_CONFIG: opts.configFile,
        // The screenshot run's fixed clock and time zone (031); E2E journeys pass none and keep the real clock.
        ...opts.serverEnv,
      },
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

/**
 * Chromium's fake microphone (a tone) with the permission granted, so voice answers record in
 * headless runs without a real device or a prompt (016, D-252); spoken turns may play without a
 * click, as in an interview that was started by pressing Start (017, D-269).
 */
export const FAKE_MEDIA_ARGS = ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required'];
