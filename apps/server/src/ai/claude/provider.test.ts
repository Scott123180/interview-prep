import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { fixtureLines, turnsOf } from '../fixtures/index.ts';
import { fakeSpawner } from '../process/fakeProcess.ts';
import { useTempDir } from '../../test-helpers.ts';
import { isClaudeResultLine } from './events.ts';
import { createClaudeProvider } from './provider.ts';
import { readdir } from 'node:fs/promises';

const tempDir = useTempDir();
const Reply = z.object({ reply: z.string() });
const choice = { model: 'claude-haiku-5-5', effort: 'low' as const, webTools: false, promptId: 'system/test', system: 'You check connections.' };
const request = { ...choice, prompt: 'Connection check.', schema: Reply, timeoutMs: 1000 };

async function setup(...scripts: Parameters<typeof fakeSpawner>) {
  const fake = fakeSpawner(...scripts);
  const workspaceRoot = await tempDir();
  const provider = createClaudeProvider({ spawner: fake.spawner, env: { PATH: '/bin', ANTHROPIC_API_KEY: 'k' }, workspaceRoot });
  return { ...fake, provider, workspaceRoot };
}

async function collect(iterable: AsyncIterable<string>): Promise<string> {
  let text = '';
  for await (const piece of iterable) text += piece;
  return text;
}

describe('ClaudeCliProvider.complete', () => {
  it('sends the prompt on stdin, runs in a private folder and returns the validated answer', async () => {
    const { provider, calls, workspaceRoot } = await setup({ stdout: fixtureLines('claude-schema-ok.json') });
    expect(await provider.complete(request)).toEqual({ reply: 'ok' });
    const [call] = calls;
    expect(call!.process.stdin).toEqual(['Connection check.']);
    expect(call!.argv).not.toContain('Connection check.');
    expect(call!.argv).toContain('--json-schema');
    expect(call!.options.cwd.startsWith(workspaceRoot)).toBe(true);
    expect(call!.options.env).toEqual({ PATH: '/bin' });
    expect(await readdir(workspaceRoot)).toEqual([]);
  });

  it('rejects an answer that does not match the schema', async () => {
    const { provider } = await setup({ stdout: ['{"type":"result","is_error":false,"structured_output":{"answer":1}}'] });
    await expect(provider.complete(request)).rejects.toMatchObject({ kind: 'invalid_output', source: 'claude' });
  });

  it('reports a missing CLI as not installed', async () => {
    const { provider } = await setup({ notFound: true });
    await expect(provider.complete(request)).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('kills a call that runs past its time limit and reports a timeout', async () => {
    const { provider, calls } = await setup({ hang: true });
    await expect(provider.complete({ ...request, timeoutMs: 20 })).rejects.toMatchObject({ kind: 'timeout' });
    expect(calls[0]!.process.killed).toBe(true);
  });

  it('passes a usage-limit failure through without trying anything else', async () => {
    const { provider, calls } = await setup({ stdout: fixtureLines('claude-rate-limit-rejected.ndjson') });
    await expect(provider.complete(request)).rejects.toMatchObject({ kind: 'usage_limit' });
    expect(calls).toHaveLength(1);
  });
});

describe('ClaudeCliProvider.openConversation', () => {
  const turns = turnsOf(fixtureLines('claude-session-two-turns.ndjson'), isClaudeResultLine);
  const conversationRequest = { ...choice, turnTimeoutMs: 1000 };

  it('keeps one process for the whole conversation and streams each reply', async () => {
    const { provider, calls } = await setup({ turns });
    const conversation = provider.openConversation(conversationRequest);
    expect(await collect(conversation.send('Say: hello there'))).toBe('hello there');
    expect(await collect(conversation.send('Say: second turn'))).toBe('second turn');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.argv).toContain('--include-partial-messages');
    expect(calls[0]!.process.stdin.map((line) => JSON.parse(line).message.content)).toEqual(['Say: hello there', 'Say: second turn']);
    await conversation.close();
    expect(calls[0]!.process.killed).toBe(true);
  });

  it('removes the conversation folder on close', async () => {
    const { provider, workspaceRoot } = await setup({ turns });
    const conversation = provider.openConversation(conversationRequest);
    await collect(conversation.send('hi'));
    expect(await readdir(workspaceRoot)).toHaveLength(1);
    await conversation.close();
    expect(await readdir(workspaceRoot)).toEqual([]);
  });

  it('reports a process that ends mid-conversation as crashed, and keeps failing', async () => {
    const { provider } = await setup({ turns: [turns[0]!] });
    const conversation = provider.openConversation(conversationRequest);
    await collect(conversation.send('one'));
    await expect(collect(conversation.send('two'))).rejects.toMatchObject({ kind: 'crashed' });
    await expect(collect(conversation.send('three'))).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('reports a missing CLI as not installed', async () => {
    const { provider } = await setup({ notFound: true });
    await expect(collect(provider.openConversation(conversationRequest).send('hi'))).rejects.toMatchObject({ kind: 'not_installed' });
  });

  it('times out a turn and stops the process', async () => {
    const { provider, calls } = await setup({ hang: true });
    const conversation = provider.openConversation({ ...conversationRequest, turnTimeoutMs: 20 });
    await expect(collect(conversation.send('hi'))).rejects.toMatchObject({ kind: 'timeout' });
    expect(calls[0]!.process.killed).toBe(true);
  });

  it('ends the conversation when a reader stops before the reply finishes', async () => {
    const { provider, calls } = await setup({ turns });
    const conversation = provider.openConversation(conversationRequest);
    for await (const piece of conversation.send('hi')) {
      void piece;
      break;
    }
    expect(calls[0]!.process.killed).toBe(true);
    await expect(collect(conversation.send('again'))).rejects.toMatchObject({ kind: 'crashed' });
  });
});
