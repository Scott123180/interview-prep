import { AiFailure } from '../failures.ts';
import { compactJsonSchema, parseStructured } from '../jsonSchema.ts';
import { cliConversation } from '../process/conversation.ts';
import { runToEnd } from '../process/run.ts';
import { type CliSpawner, scrubEnv } from '../process/spawner.ts';
import { openWorkspace, withWorkspace, WORKSPACE_ROOT } from '../process/workspace.ts';
import type { CompleteRequest, ConversationRequest, LlmProvider } from '../provider.ts';
import { claudeConversationArgv, claudeOneShotArgv, claudeUserLine } from './command.ts';
import { claudeResult, claudeTurn, isClaudeResultLine } from './events.ts';

export interface CliProviderOptions {
  spawner: CliSpawner;
  env: Readonly<Record<string, string | undefined>>;
  workspaceRoot?: string;
}

/** Claude through the user's signed-in Claude Code CLI (`claude -p`), the default provider. */
export function createClaudeProvider({ spawner, env, workspaceRoot = WORKSPACE_ROOT }: CliProviderOptions): LlmProvider {
  const childEnv = scrubEnv(env);

  async function complete<T>(request: CompleteRequest<T>): Promise<T> {
    const argv = claudeOneShotArgv(request, compactJsonSchema(request.schema));
    const run = await withWorkspace((cwd) => runToEnd(spawner.spawn(argv, { cwd, env: childEnv }), request.prompt, request.timeoutMs), workspaceRoot);
    if (run.exit.notFound) throw new AiFailure('not_installed', 'claude', 'claude was not found on PATH');
    if (run.timedOut) throw new AiFailure('timeout', 'claude', `Timed out after ${request.timeoutMs} ms`);
    return parseStructured(request.schema, claudeResult(run.lines), 'claude');
  }

  function openConversation(request: ConversationRequest) {
    return cliConversation({
      source: 'claude',
      turnTimeoutMs: request.turnTimeoutMs,
      async start() {
        const workspace = await openWorkspace(workspaceRoot);
        return { proc: spawner.spawn(claudeConversationArgv(request), { cwd: workspace.dir, env: childEnv }), cleanup: workspace.remove };
      },
      encode: (message) => claudeUserLine(message),
      isLast: isClaudeResultLine,
      readTurn: claudeTurn,
    });
  }

  return { id: 'claude', complete, openConversation };
}
