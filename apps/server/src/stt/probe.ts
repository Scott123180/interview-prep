import { lstat, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { exists, findUv, hasPackage, list, sidecarPython, UV_INSTALL, uvSyncCommand } from '../sidecar/index.ts';

/** File checks that need no running process (research R3, R4); the uv and venv checks are shared (017). */

export const SIDECAR_DIR = fileURLToPath(new URL('../../../../sidecars/stt', import.meta.url));
export { findUv, sidecarPython, UV_INSTALL };

type Env = Readonly<Record<string, string | undefined>>;

/** The venv's python and its faster_whisper package (a pytest-only venv does not count). */
export const isInstalled = (sidecarDir: string) => hasPackage(sidecarDir, ['faster_whisper']);

export const hasNvidiaDriver = () => exists('/proc/driver/nvidia/version');

export function setupCommand(sidecarDir: string, found: { uv: boolean; nvidia: boolean }): string {
  return uvSyncCommand(sidecarDir, { uv: found.uv, ...(found.nvidia ? { extra: 'cuda' } : {}) });
}

export function hubCacheDir(env: Env, homeDir: string): string {
  if (env.HF_HUB_CACHE) return env.HF_HUB_CACHE;
  if (env.HF_HOME) return join(env.HF_HOME, 'hub');
  return join(env.XDG_CACHE_HOME || join(homeDir, '.cache'), 'huggingface', 'hub');
}

/** faster-whisper's models come from `Systran/faster-whisper-<model>`; a snapshot with model.bin means cached. */
export async function isModelCached(model: string, env: Env, homeDir: string): Promise<boolean> {
  const snapshots = join(hubCacheDir(env, homeDir), `models--Systran--faster-whisper-${model}`, 'snapshots');
  for (const snapshot of await list(snapshots)) {
    if (await exists(join(snapshots, snapshot, 'model.bin'))) return true;
  }
  return false;
}

/** Bytes of the regular files under a folder (symlinks skipped); anything unreadable counts as 0. */
async function folderBytes(dir: string): Promise<number> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  let total = 0;
  for (const entry of entries) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) total += await folderBytes(path);
    else if (entry.isFile()) total += await lstat(path).then((s) => s.size, () => 0);
  }
  return total;
}

/**
 * How much of a model has arrived (025, research R2): huggingface_hub writes the files into the
 * model's `blobs/` (as `.incomplete` while they download), so the folder's size is the progress.
 */
export const downloadedBytes = (model: string, env: Env, homeDir: string) => folderBytes(join(hubCacheDir(env, homeDir), `models--Systran--faster-whisper-${model}`));
