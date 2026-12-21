import { runToEnd, type RunResult } from './run.ts';
import type { CliSpawner } from './spawner.ts';
import { withWorkspace } from './workspace.ts';

/** Run a short CLI command (version, auth status, models, usage) in a fresh folder, with no stdin. */
export function execCli(spawner: CliSpawner, argv: string[], env: Record<string, string>, timeoutMs: number, workspaceRoot: string): Promise<RunResult> {
  return withWorkspace((cwd) => runToEnd(spawner.spawn(argv, { cwd, env }), '', timeoutMs), workspaceRoot);
}

/** `2.1.353 (Claude Code)` → `2.1.353`. */
export function versionOf(lines: string[]): string | null {
  return lines.join(' ').match(/\d+\.\d+\.\d+/)?.[0] ?? null;
}

/** What a CLI status check needs (claude/status.ts, antigravity/status.ts). */
export interface StatusCheckOptions {
  spawner: CliSpawner;
  env: Readonly<Record<string, string | undefined>>;
  workspaceRoot?: string;
  now?: () => Date;
}
