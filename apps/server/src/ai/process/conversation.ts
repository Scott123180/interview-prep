import { AiFailure, type FailureSource, isAiFailure } from '../failures.ts';
import type { LlmConversation } from '../provider.ts';
import { LineReader, ProcessTimeout } from './run.ts';
import type { CliProcess } from './spawner.ts';

/** What differs between the CLIs; the turn bookkeeping below is shared (contracts/provider.md). */
export interface ConversationParts {
  source: FailureSource;
  turnTimeoutMs: number;
  /** Start the process (in its own folder); `cleanup` removes the folder. */
  start(): Promise<{ proc: CliProcess; cleanup(): Promise<void> }>;
  /** The stdin line(s) for a user message; `turn` counts from 0. */
  encode(message: string, turn: number): string;
  isLast(line: string): boolean;
  /** One turn's text pieces; returns after the turn's result, throws AiFailure otherwise. */
  readTurn(lines: AsyncIterable<string>): AsyncGenerator<string>;
}

const EXIT_WAIT_MS = 1000;

/** A missing executable shows up as output that ends at once; the exit says which. */
async function classify(error: unknown, proc: CliProcess | undefined, source: FailureSource): Promise<AiFailure> {
  if (error instanceof ProcessTimeout) return new AiFailure('timeout', source, error.message);
  if (isAiFailure(error) && error.kind === 'crashed' && proc) {
    const exit = await Promise.race([proc.exit, new Promise<undefined>((r) => setTimeout(() => r(undefined), EXIT_WAIT_MS).unref())]);
    if (exit?.notFound) return new AiFailure('not_installed', source, 'The executable was not found');
  }
  return isAiFailure(error) ? error : new AiFailure('crashed', source, (error as Error).message);
}

/** A conversation on one long-lived process, started on the first turn. A failed or abandoned turn ends it. */
export function cliConversation(parts: ConversationParts): LlmConversation {
  let running: { proc: CliProcess; cleanup(): Promise<void>; reader: LineReader } | undefined;
  let broken: AiFailure | undefined;
  let closed = false;
  let busy = false;
  let turn = 0;

  async function stop(): Promise<void> {
    running?.proc.kill();
    await running?.cleanup();
  }

  async function* send(message: string, timeoutMs = parts.turnTimeoutMs): AsyncGenerator<string> {
    if (closed) throw new AiFailure('crashed', parts.source, 'The conversation was closed');
    if (broken) throw broken;
    if (busy) throw new Error('Send one message at a time: the previous reply has not finished.');
    busy = true;
    let finished = false;
    try {
      if (!running) {
        const started = await parts.start();
        running = { ...started, reader: new LineReader(started.proc) };
      }
      running.proc.write(parts.encode(message, turn));
      yield* parts.readTurn(running.reader.until((line) => parts.isLast(line), timeoutMs));
      turn += 1;
      finished = true;
    } catch (error) {
      broken = await classify(error, running?.proc, parts.source);
      await stop();
      throw broken;
    } finally {
      busy = false;
      if (!finished && !broken) {
        broken = new AiFailure('crashed', parts.source, 'A reply was abandoned before it finished');
        await stop();
      }
    }
  }

  return {
    send: (message, options) => send(message, options?.timeoutMs),
    async close() {
      if (closed) return;
      closed = true;
      await stop();
    },
  };
}
