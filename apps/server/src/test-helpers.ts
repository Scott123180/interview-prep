import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach } from 'vitest';
import { type AiRuntime, createAiRuntime } from './ai/index.ts';
import { type ContentLibrary, createContentLibrary } from './content/index.ts';

/** A fresh temporary folder per call, removed after the test. */
export function useTempDir(): () => Promise<string> {
  const dirs: string[] = [];
  afterEach(async () => {
    await Promise.all(dirs.splice(0).map((d) => rm(d, { recursive: true, force: true })));
  });
  return async () => {
    const dir = await mkdtemp(join(tmpdir(), 'interview-prep-test-'));
    dirs.push(dir);
    return dir;
  };
}

/** A content library with no built-in content and no library, for tests that do not read content. */
export async function emptyContent(): Promise<ContentLibrary> {
  return createContentLibrary({ builtInDir: join(tmpdir(), 'interview-prep-no-content') });
}

/** The AI layer in test mode (fake provider); its personal settings file is only created if a test saves. */
export async function fakeAi(personalFile = join(tmpdir(), 'interview-prep-no-ai', 'ai.yaml')): Promise<AiRuntime> {
  return createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile });
}
