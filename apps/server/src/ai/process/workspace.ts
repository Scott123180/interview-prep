import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Where per-request folders are made; under the system temp folder, never a folder of the CLIs or the repo. */
export const WORKSPACE_ROOT = join(tmpdir(), 'interview-prep-ai');

export interface Workspace {
  dir: string;
  remove(): Promise<void>;
}

/** A fresh, empty, private (0700) folder; `remove` deletes it and anything written in it. */
export async function openWorkspace(root = WORKSPACE_ROOT): Promise<Workspace> {
  await mkdir(root, { recursive: true, mode: 0o700 });
  const dir = await mkdtemp(join(root, 'request-'));
  return { dir, remove: () => rm(dir, { recursive: true, force: true }) };
}

/** Run `task` in a fresh workspace that is removed however the task ends. */
export async function withWorkspace<T>(task: (dir: string) => Promise<T>, root = WORKSPACE_ROOT): Promise<T> {
  const workspace = await openWorkspace(root);
  try {
    return await task(workspace.dir);
  } finally {
    await workspace.remove();
  }
}
