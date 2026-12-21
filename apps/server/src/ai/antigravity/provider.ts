import { AiFailure } from '../failures.ts';
import { compactJsonSchema, parseStructured } from '../jsonSchema.ts';
import { cliConversation } from '../process/conversation.ts';
import { runToEnd } from '../process/run.ts';
import { type CliSpawner, scrubEnv } from '../process/spawner.ts';
import { openWorkspace, withWorkspace, WORKSPACE_ROOT } from '../process/workspace.ts';
import type { CompleteRequest, ConversationRequest, LlmProvider } from '../provider.ts';
import { agyArgv, agyMessage } from './command.ts';
import { agyResult, AgyStreamReader, isAgyResultLine } from './events.ts';
import { withInstructions } from './prompt.ts';

export interface AntigravityProviderOptions {
  spawner: CliSpawner;
  env: Readonly<Record<string, string | undefined>>;
  workspaceRoot?: string;
  /** The text-only preamble (prompts/system/text-only.md). */
  preamble: () => Promise<string>;
}

/** Gemini through the Antigravity CLI (`agy`), locked down as in open-language (research R3). */
export function createAntigravityProvider({ spawner, env, workspaceRoot = WORKSPACE_ROOT, preamble }: AntigravityProviderOptions): LlmProvider {
  const childEnv = scrubEnv(env);

  async function complete<T>(request: CompleteRequest<T>): Promise<T> {
    const argv = agyArgv(request, compactJsonSchema(request.schema));
    const stdin = agyMessage(withInstructions(await preamble(), request.system, request.prompt));
    const run = await withWorkspace((cwd) => runToEnd(spawner.spawn(argv, { cwd, env: childEnv }), stdin, request.timeoutMs), workspaceRoot);
    if (run.exit.notFound) throw new AiFailure('not_installed', 'antigravity', 'agy was not found on PATH');
    if (run.timedOut) throw new AiFailure('timeout', 'antigravity', `Timed out after ${request.timeoutMs} ms`);
    return parseStructured(request.schema, agyResult(run.lines, request), 'antigravity');
  }

  function openConversation(request: ConversationRequest) {
    const reader = new AgyStreamReader(request);
    let instructions = '';
    return cliConversation({
      source: 'antigravity',
      turnTimeoutMs: request.turnTimeoutMs,
      async start() {
        instructions = await preamble();
        const workspace = await openWorkspace(workspaceRoot);
        return { proc: spawner.spawn(agyArgv(request), { cwd: workspace.dir, env: childEnv }), cleanup: workspace.remove };
      },
      encode: (message, turn) => agyMessage(turn === 0 ? withInstructions(instructions, request.system, message) : message),
      isLast: isAgyResultLine,
      readTurn: (lines) => reader.turn(lines),
    });
  }

  return { id: 'antigravity', complete, openConversation };
}
