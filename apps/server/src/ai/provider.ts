import type { Effort } from '@interview-prep/shared';
import type { z } from 'zod';
import type { FailureSource } from './failures.ts';

/** Time limits (D-066). */
export const TIME_LIMITS = { testMs: 60_000, completeMs: 180_000, turnMs: 120_000, statusMs: 10_000 } as const;

interface ModelChoice {
  model: string;
  effort: Effort;
  /** Web search and fetch (research only, Claude only). */
  webTools: boolean;
  /** The prompt file the system prompt came from, e.g. `system/test`; the fake provider scripts by it. */
  promptId: string;
  /** The rendered system prompt (from a file in prompts/). */
  system: string;
}

export interface CompleteRequest<T> extends ModelChoice {
  /** The user content; sent on stdin, never in argv. */
  prompt: string;
  schema: z.ZodType<T>;
  timeoutMs: number;
}

export interface ConversationRequest extends ModelChoice {
  turnTimeoutMs: number;
}

/** A multi-turn conversation on one long-lived process (contracts/provider.md). */
export interface LlmConversation {
  /** Stream the reply to one user message as text pieces. One turn at a time. Throws AiFailure. */
  send(message: string, options?: { timeoutMs?: number }): AsyncIterable<string>;
  /** Stop the process and remove its folder. Safe to call more than once. */
  close(): Promise<void>;
}

/** A concrete provider. Only `forJob` (runtime.ts) calls these; feature code never does. */
export interface LlmProvider {
  readonly id: FailureSource;
  complete<T>(request: CompleteRequest<T>): Promise<T>;
  openConversation(request: ConversationRequest): LlmConversation;
}
