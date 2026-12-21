import { readFile } from 'node:fs/promises';
import { type Effort, FailureKindSchema, type GeminiModel } from '@interview-prep/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { AiFailure } from '../failures.ts';
import { parseStructured } from '../jsonSchema.ts';
import type { CompleteRequest, ConversationRequest, LlmConversation, LlmProvider } from '../provider.ts';

/** Scripted answers by prompt id (research R10). `{ fail: <kind> }` makes that call fail with the kind. */
export const FakeScriptSchema = z.object({
  complete: z.record(z.string(), z.unknown()).optional(),
  conversation: z.record(z.string(), z.array(z.string())).optional(),
});
export type FakeScript = z.infer<typeof FakeScriptSchema>;

export const DEFAULT_FAKE_SCRIPT: FakeScript = { complete: { 'system/test': { reply: 'ok' } }, conversation: {} };

/** The Gemini models the fake Antigravity CLI "lists" in test mode. */
const FAKE_EFFORTS: Effort[] = ['low', 'medium', 'high', 'xhigh'];
export const FAKE_GEMINI_MODELS: GeminiModel[] = [
  { id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen', efforts: FAKE_EFFORTS },
  { id: 'gemini-helium', label: 'Gemini Helium', efforts: FAKE_EFFORTS },
];

export type FakeCall = { kind: 'complete' | 'conversation'; promptId: string; model: string; effort: Effort; prompt?: string };

const FailSchema = z.object({ fail: FailureKindSchema }).strict();

function answer(script: FakeScript, promptId: string): unknown {
  const entry = script.complete?.[promptId];
  if (entry === undefined) throw new AiFailure('crashed', 'fake', `No scripted answer for ${promptId}`);
  const fail = FailSchema.safeParse(entry);
  if (fail.success) throw new AiFailure(fail.data.fail, 'fake', `Scripted ${fail.data.fail}`);
  return entry;
}

function fakeConversation(replies: string[] | undefined, promptId: string): LlmConversation {
  let turn = 0;
  async function* send(): AsyncGenerator<string> {
    const reply = replies?.[turn];
    turn += 1;
    if (reply === undefined) throw new AiFailure('crashed', 'fake', `No scripted reply ${turn} for ${promptId}`);
    yield* reply.match(/\S+\s*/g) ?? [];
  }
  return { send: () => send(), close: async () => undefined };
}

/** The fake provider: tests and `AI_PROVIDER=fake` (constitution II, III). Never starts a process. */
export function createFakeProvider(script: FakeScript = DEFAULT_FAKE_SCRIPT): LlmProvider & { calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  return {
    id: 'fake',
    calls,
    async complete<T>(request: CompleteRequest<T>): Promise<T> {
      calls.push({ kind: 'complete', promptId: request.promptId, model: request.model, effort: request.effort, prompt: request.prompt });
      return parseStructured(request.schema, answer(script, request.promptId), 'fake');
    },
    openConversation(request: ConversationRequest): LlmConversation {
      calls.push({ kind: 'conversation', promptId: request.promptId, model: request.model, effort: request.effort });
      return fakeConversation(script.conversation?.[request.promptId], request.promptId);
    },
  };
}

/** A YAML script file (`AI_FAKE_SCRIPT`) layered over the default script. */
export async function loadFakeScript(file: string): Promise<FakeScript> {
  const script = FakeScriptSchema.parse(parse(await readFile(file, 'utf8')) ?? {});
  return {
    complete: { ...DEFAULT_FAKE_SCRIPT.complete, ...script.complete },
    conversation: { ...DEFAULT_FAKE_SCRIPT.conversation, ...script.conversation },
  };
}
