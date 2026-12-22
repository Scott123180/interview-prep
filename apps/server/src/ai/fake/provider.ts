import { readFile } from 'node:fs/promises';
import { type Effort, FailureKindSchema, type GeminiModel } from '@interview-prep/shared';
import { parse } from 'yaml';
import { z } from 'zod';
import { AiFailure } from '../failures.ts';
import { parseStructured } from '../jsonSchema.ts';
import type { CompleteRequest, ConversationRequest, LlmConversation, LlmProvider } from '../provider.ts';

/** Scripted answers by prompt id (research R10). `{ fail: <kind> }` makes that call fail with the kind. */
const ReplySchema = z.union([z.string(), z.object({ fail: FailureKindSchema, text: z.string().optional() }).strict()]);
/** A conversation item: a reply, a failure (after `text` when given: a mid-stream failure), or replies chosen by text in the message (D-231). */
const ConversationItemSchema = z.union([ReplySchema, z.object({ cases: z.array(z.object({ when: z.string(), reply: ReplySchema }).strict()) }).strict()]);
export const FakeScriptSchema = z.object({
  complete: z.record(z.string(), z.unknown()).optional(),
  conversation: z.record(z.string(), z.array(ConversationItemSchema)).optional(),
});
export type FakeScript = z.infer<typeof FakeScriptSchema>;

export const DEFAULT_FAKE_SCRIPT: FakeScript = { complete: { 'system/test': { reply: 'ok' } }, conversation: {} };

/** The Gemini models the fake Antigravity CLI "lists" in test mode. */
const FAKE_EFFORTS: Effort[] = ['low', 'medium', 'high', 'xhigh'];
export const FAKE_GEMINI_MODELS: GeminiModel[] = [
  { id: 'gemini-4-hydrogen', label: 'Gemini Hydrogen', efforts: FAKE_EFFORTS },
  { id: 'gemini-helium', label: 'Gemini Helium', efforts: FAKE_EFFORTS },
];

/** One call the fake received; `system` is kept for conversations so tests can check what an interviewer was told (011). */
export type FakeCall = { kind: 'complete' | 'conversation' | 'send'; promptId: string; model: string; effort: Effort; prompt?: string; system?: string };

const FailSchema = z.object({ fail: FailureKindSchema }).strict();
/** Several answers for one prompt id, chosen by text in the prompt (D-143). */
const CasesSchema = z.object({ cases: z.array(z.object({ when: z.string(), answer: z.unknown() })) }).strict();

function entryFor(script: FakeScript, promptId: string, prompt: string): unknown {
  const entry = script.complete?.[promptId];
  const cases = CasesSchema.safeParse(entry);
  return cases.success ? cases.data.cases.find((c) => prompt.includes(c.when))?.answer : entry;
}

function answer(script: FakeScript, promptId: string, prompt: string): unknown {
  const entry = entryFor(script, promptId, prompt);
  if (entry === undefined) throw new AiFailure('crashed', 'fake', `No scripted answer for ${promptId}`);
  const fail = FailSchema.safeParse(entry);
  if (fail.success) throw new AiFailure(fail.data.fail, 'fake', `Scripted ${fail.data.fail}`);
  return entry;
}

type ScriptedItem = NonNullable<FakeScript['conversation']>[string][number];
type ScriptedReply = z.infer<typeof ReplySchema>;

/** The item for a turn; a trailing `cases` item answers every later turn too. */
function itemFor(items: ScriptedItem[] | undefined, turn: number): ScriptedItem | undefined {
  const last = items?.at(-1);
  return items?.[turn] ?? (last !== undefined && typeof last === 'object' && 'cases' in last ? last : undefined);
}

function replyFor(item: ScriptedItem | undefined, message: string): ScriptedReply | undefined {
  if (item === undefined || typeof item === 'string' || !('cases' in item)) return item;
  return item.cases.find((c) => message.includes(c.when))?.reply;
}

/** `{{line:<prefix>}}` in a reply becomes the rest of the message's first line starting with that prefix (020): an echo for tests. */
function echo(reply: string, message: string): string {
  return reply.replace(/\{\{line:([^}]+)\}\}/g, (_, prefix: string) => {
    const line = message.split('\n').find((l) => l.trimStart().startsWith(prefix));
    return line === undefined ? '(none)' : line.trimStart().slice(prefix.length).trim();
  });
}

const words = (text: string) => text.match(/\S+\s*/g) ?? [];

function fakeConversation(items: ScriptedItem[] | undefined, promptId: string, record: (message: string) => void): LlmConversation {
  let turn = 0;
  async function* send(message: string): AsyncGenerator<string> {
    record(message);
    const reply = replyFor(itemFor(items, turn), message);
    turn += 1;
    if (reply === undefined) throw new AiFailure('crashed', 'fake', `No scripted reply ${turn} for ${promptId}`);
    if (typeof reply === 'string') return yield* words(echo(reply, message));
    yield* words(reply.text ?? '');
    throw new AiFailure(reply.fail, 'fake', `Scripted ${reply.fail}`);
  }
  return { send: (message) => send(message), close: async () => undefined };
}

/** The fake provider: tests and `AI_PROVIDER=fake` (constitution II, III). Never starts a process. */
export function createFakeProvider(script: FakeScript = DEFAULT_FAKE_SCRIPT): LlmProvider & { calls: FakeCall[] } {
  const calls: FakeCall[] = [];
  return {
    id: 'fake',
    calls,
    async complete<T>(request: CompleteRequest<T>): Promise<T> {
      calls.push({ kind: 'complete', promptId: request.promptId, model: request.model, effort: request.effort, prompt: request.prompt });
      return parseStructured(request.schema, answer(script, request.promptId, request.prompt), 'fake');
    },
    openConversation(request: ConversationRequest): LlmConversation {
      const call = { promptId: request.promptId, model: request.model, effort: request.effort };
      calls.push({ kind: 'conversation', ...call, system: request.system });
      return fakeConversation(script.conversation?.[request.promptId], request.promptId, (prompt) => calls.push({ kind: 'send', ...call, prompt }));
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
