import { constants } from 'node:fs';
import { access, readdir } from 'node:fs/promises';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** File checks that need no running process (research R3, R4). */

export const SIDECAR_DIR = fileURLToPath(new URL('../../../../sidecars/stt', import.meta.url));
export const UV_INSTALL = 'curl -LsSf https://astral.sh/uv/install.sh | sh';

type Env = Readonly<Record<string, string | undefined>>;

const exists = (path: string, mode = constants.F_OK) => access(path, mode).then(() => true, () => false);
const list = (dir: string) => readdir(dir).catch(() => [] as string[]);

export const sidecarPython = (sidecarDir: string) => join(sidecarDir, '.venv', 'bin', 'python');

/** The venv's python and its faster_whisper package (a pytest-only venv does not count). */
export async function isInstalled(sidecarDir: string): Promise<boolean> {
  if (!(await exists(sidecarPython(sidecarDir)))) return false;
  const lib = join(sidecarDir, '.venv', 'lib');
  for (const python of await list(lib)) {
    if (await exists(join(lib, python, 'site-packages', 'faster_whisper'))) return true;
  }
  return false;
}

export async function findUv(env: Env, homeDir: string): Promise<string | undefined> {
  const dirs = [...(env.PATH ?? '').split(delimiter).filter(Boolean), join(homeDir, '.local', 'bin'), join(homeDir, '.cargo', 'bin')];
  for (const dir of dirs) {
    if (await exists(join(dir, 'uv'), constants.X_OK)) return join(dir, 'uv');
  }
  return undefined;
}

export const hasNvidiaDriver = () => exists('/proc/driver/nvidia/version');

export function setupCommand(sidecarDir: string, found: { uv: boolean; nvidia: boolean }): string {
  const sync = `uv sync --project ${sidecarDir}${found.nvidia ? ' --extra cuda' : ''}`;
  return found.uv ? sync : `${UV_INSTALL} && ${sync}`;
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
