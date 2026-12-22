import { homedir } from 'node:os';
import { serve } from '@hono/node-server';
import { createAiRuntime, personalAiFile } from './ai/index.ts';
import { createApp } from './app.ts';
import { inboxWatchSource } from './inbox/index.ts';
import { resolveConfigPath } from './config/appConfig.ts';
import { BUILT_IN_CONTENT_DIR, chokidarWatchSource, createContentLibrary } from './content/index.ts';
import { currentLibraryDir } from './library/currentLibrary.ts';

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
const app = createApp({ env, homeDir, content, ai, inbox: { watchSource: inboxWatchSource } });

serve({ fetch: app.fetch, hostname: HOST, port }, (info) => {
  console.log(`Interview Prep server on http://${HOST}:${info.port} (${ai.testMode ? 'AI: fake provider (test mode)' : 'AI: per job, see Settings'})`);
});
