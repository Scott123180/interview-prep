import type { ProviderStatus } from '@interview-prep/shared';
import { execCli, type StatusCheckOptions, versionOf } from '../process/exec.ts';
import { scrubEnv } from '../process/spawner.ts';
import { WORKSPACE_ROOT } from '../process/workspace.ts';
import { TIME_LIMITS } from '../provider.ts';
import { agyModelsArgv, agyUsageArgv, agyVersionArgv } from './command.ts';
import { parseModelList, parseUsage } from './models.ts';

const NOT_INSTALLED = 'Not installed. Install the Antigravity CLI (`agy`) to use Gemini, then press Refresh status.';
const NOT_SIGNED_IN = 'Not signed in. Run `agy` in a terminal and sign in, then press Refresh status.';

/** Installed, version, signed in, quota and models from `agy --version`, `agy usage` and `agy models`: no model call (D-069). */
export async function checkAntigravity({ spawner, env, workspaceRoot = WORKSPACE_ROOT, now = () => new Date() }: StatusCheckOptions): Promise<ProviderStatus> {
  const base = { provider: 'antigravity' as const, checkedAt: now().toISOString() };
  const run = (argv: string[]) => execCli(spawner, argv, scrubEnv(env), TIME_LIMITS.statusMs, workspaceRoot);
  const version = await run(agyVersionArgv());
  if (version.exit.notFound) return { ...base, installed: false, version: null, signedIn: false, problem: 'not_installed', message: NOT_INSTALLED, models: null };
  const number = versionOf(version.lines);
  const usage = await run(agyUsageArgv());
  const { signedIn, limitedUntil } = usage.exit.code === 0 ? parseUsage(usage.lines) : { signedIn: false, limitedUntil: null };
  if (!signedIn) return { ...base, installed: true, version: number, signedIn: false, problem: 'not_signed_in', message: NOT_SIGNED_IN, models: null };
  const listing = await run(agyModelsArgv());
  const models = listing.exit.code === 0 ? parseModelList(listing.lines) : [];
  const listed = models.length > 0 ? models : null;
  const signedInLine = `Signed in · ${number ?? 'unknown version'}`;
  if (limitedUntil !== null) {
    return { ...base, installed: true, version: number, signedIn: true, problem: 'usage_limit', models: listed, message: `${signedInLine}. A usage limit is used up; it resets ${limitedUntil || 'later'}.` };
  }
  const message = listed ? signedInLine : `${signedInLine}. Its model list could not be read; press Refresh status to try again.`;
  return { ...base, installed: true, version: number, signedIn: true, problem: null, models: listed, message };
}
