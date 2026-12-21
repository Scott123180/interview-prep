import type { ProviderStatus } from '@interview-prep/shared';
import { execCli, type StatusCheckOptions, versionOf } from '../process/exec.ts';
import { scrubEnv } from '../process/spawner.ts';
import { WORKSPACE_ROOT } from '../process/workspace.ts';
import { TIME_LIMITS } from '../provider.ts';
import { claudeAuthStatusArgv, claudeVersionArgv } from './command.ts';

const NOT_INSTALLED = 'Not installed. Install Claude Code (`claude`), then press Refresh status.';
const NOT_SIGNED_IN = 'Not signed in. Run `claude` in a terminal and sign in, then press Refresh status.';

/** Only `loggedIn` is read; account details in the output are dropped here and never kept. */
function loggedIn(lines: string[]): boolean {
  try {
    return (JSON.parse(lines.join('\n')) as { loggedIn?: unknown }).loggedIn === true;
  } catch {
    return false;
  }
}

/** Installed, version and signed in, from `claude --version` and `claude auth status --json`: no model call (D-069). */
export async function checkClaude({ spawner, env, workspaceRoot = WORKSPACE_ROOT, now = () => new Date() }: StatusCheckOptions): Promise<ProviderStatus> {
  const base = { provider: 'claude' as const, models: null, checkedAt: now().toISOString() };
  const childEnv = scrubEnv(env);
  const version = await execCli(spawner, claudeVersionArgv(), childEnv, TIME_LIMITS.statusMs, workspaceRoot);
  if (version.exit.notFound) return { ...base, installed: false, version: null, signedIn: false, problem: 'not_installed', message: NOT_INSTALLED };
  const number = versionOf(version.lines);
  const auth = await execCli(spawner, claudeAuthStatusArgv(), childEnv, TIME_LIMITS.statusMs, workspaceRoot);
  if (!loggedIn(auth.lines)) return { ...base, installed: true, version: number, signedIn: false, problem: 'not_signed_in', message: NOT_SIGNED_IN };
  return { ...base, installed: true, version: number, signedIn: true, problem: null, message: `Signed in · ${number ?? 'unknown version'}` };
}
