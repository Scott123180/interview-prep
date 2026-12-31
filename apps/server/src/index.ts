import { homedir } from 'node:os';
import { serve } from '@hono/node-server';
import { createAiRuntime, personalAiFile } from './ai/index.ts';
import { createApp } from './app.ts';
import { appClock } from './clock.ts';
import { createCodingService, loadCodingConfig, loadCodingImages } from './coding/index.ts';
import { inboxWatchSource } from './inbox/index.ts';
import { resolveConfigPath } from './config/appConfig.ts';
import { BUILT_IN_CONTENT_DIR, chokidarWatchSource, createContentLibrary } from './content/index.ts';
import { currentLibraryDir } from './library/currentLibrary.ts';
import { createSttRuntime, personalSttFile } from './stt/index.ts';
import { createTtsRuntime, personalTtsFile } from './tts/index.ts';

const HOST = '127.0.0.1';
const port = Number(process.env.PORT ?? 4317);
const env = process.env;
const homeDir = homedir();

const content = await createContentLibrary({
  builtInDir: BUILT_IN_CONTENT_DIR,
  libraryDir: await currentLibraryDir(env, homeDir),
  watchSource: chokidarWatchSource,
});
const { questions, issues } = content.snapshot();
console.log(`Content: ${questions.length} questions loaded, ${issues.length} issue(s) (see /api/content/issues)`);

const ai = await createAiRuntime({ env, personalFile: personalAiFile(resolveConfigPath(env, homeDir)) });
const stt = await createSttRuntime({ env, homeDir, personalFile: personalSttFile(resolveConfigPath(env, homeDir)) });
const tts = await createTtsRuntime({ env, homeDir, personalFile: personalTtsFile(resolveConfigPath(env, homeDir)) });
const codingConfig = await loadCodingConfig();
// Code runs in containers (033): leftovers of an earlier server are removed in the background.
const coding = createCodingService({ config: codingConfig, images: await loadCodingImages() });
void coding.cleanup().then((n) => n > 0 && console.log(`Removed ${n} leftover code-run container(s)`), () => undefined);
// The real clock, or the screenshot run's fixed one (fake provider only, 031).
const { now } = appClock({ env, testMode: ai.testMode });
const app = createApp({
  env, homeDir, content, ai, stt, tts, coding: { config: codingConfig, service: coding },
  practice: { now }, roles: { now }, plan: { now }, coach: { now }, inbox: { now, watchSource: inboxWatchSource },
});

// The speech sidecars also exit on their own when this process's pipes to them close (D-245).
void stt.startIfWanted().catch((error: unknown) => console.error('Starting speech to text failed', error));
void tts.startIfWanted().catch((error: unknown) => console.error('Starting the voice engine failed', error));
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => void Promise.allSettled([stt.close(), tts.close()]).finally(() => process.exit(0)));
}

serve({ fetch: app.fetch, hostname: HOST, port }, (info) => {
  console.log(`Interview Prep server on http://${HOST}:${info.port} (${ai.testMode ? 'AI: fake provider (test mode)' : 'AI: per job, see Settings'})`);
});
