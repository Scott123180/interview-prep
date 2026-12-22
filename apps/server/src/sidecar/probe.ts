import { constants } from 'node:fs';
import { access, readdir } from 'node:fs/promises';
import { delimiter, join } from 'node:path';

/** File checks for a uv-managed Python sidecar that need no running process (016 research R3). */

export const UV_INSTALL = 'curl -LsSf https://astral.sh/uv/install.sh | sh';

type Env = Readonly<Record<string, string | undefined>>;

export const exists = (path: string, mode = constants.F_OK) => access(path, mode).then(() => true, () => false);
export const list = (dir: string) => readdir(dir).catch(() => [] as string[]);

export const sidecarPython = (sidecarDir: string) => join(sidecarDir, '.venv', 'bin', 'python');

/** The venv's python and one of the packages in its site-packages (a pytest-only venv does not count). */
export async function hasPackage(sidecarDir: string, packages: readonly string[]): Promise<boolean> {
  if (!(await exists(sidecarPython(sidecarDir)))) return false;
  const lib = join(sidecarDir, '.venv', 'lib');
  for (const python of await list(lib)) {
    for (const name of packages) if (await exists(join(lib, python, 'site-packages', name))) return true;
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

/** `uv sync` for the sidecar, preceded by the uv install command when uv is missing. */
export function uvSyncCommand(sidecarDir: string, found: { uv: boolean; extra?: string }): string {
  const sync = `uv sync --project ${sidecarDir}${found.extra ? ` --extra ${found.extra}` : ''}`;
  return found.uv ? sync : `${UV_INSTALL} && ${sync}`;
}
