import { execFile } from 'node:child_process';
import { access, constants } from 'node:fs/promises';
import { delimiter, isAbsolute, join } from 'node:path';

/** A usable Python interpreter (research R10). */
export interface PythonInfo {
  path: string;
  version: string;
}

export const PYTHON_MISSING =
  'Python not found. Install Python 3.8 or newer (python3 on your PATH) or set INTERVIEW_PREP_PYTHON to its path, then restart the app. TypeScript works without it.';

const MIN_MINOR = 8;

async function executable(file: string): Promise<boolean> {
  return access(file, constants.X_OK).then(() => true, () => false);
}

/** The absolute path of a command: as given when it has a folder, else the first match on PATH. */
async function resolveCommand(command: string, path: string): Promise<string | undefined> {
  if (isAbsolute(command)) return (await executable(command)) ? command : undefined;
  for (const dir of path.split(delimiter).filter(Boolean)) {
    const file = join(dir, command);
    if (await executable(file)) return file;
  }
  return undefined;
}

function versionOf(file: string): Promise<string | undefined> {
  return new Promise((resolve) => {
    execFile(file, ['--version'], { timeout: 5000, env: { PATH: '/usr/bin:/bin' } }, (error, stdout, stderr) => {
      const match = /Python (3)\.(\d+)\.(\d+)/.exec(`${stdout}${stderr}`);
      resolve(!error && match && Number(match[2]) >= MIN_MINOR ? `${match[1]}.${match[2]}.${match[3]}` : undefined);
    });
  });
}

/** `INTERVIEW_PREP_PYTHON` when set (and nothing else), else python3, then python on PATH. */
export async function findPython(env: Readonly<Record<string, string | undefined>>): Promise<PythonInfo | undefined> {
  const path = env.PATH ?? process.env.PATH ?? '';
  const candidates = env.INTERVIEW_PREP_PYTHON ? [env.INTERVIEW_PREP_PYTHON] : ['python3', 'python'];
  for (const candidate of candidates) {
    const file = await resolveCommand(candidate, path);
    const version = file ? await versionOf(file) : undefined;
    if (file && version) return { path: file, version };
  }
  return undefined;
}

/** Looks Python up once and remembers the answer for the life of the server. */
export function cachedPython(env: Readonly<Record<string, string | undefined>>): () => Promise<PythonInfo | undefined> {
  let found: Promise<PythonInfo | undefined> | undefined;
  return () => (found ??= findPython(env));
}
