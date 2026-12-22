import { readdir } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { useTempDir } from '../../test-helpers.ts';
import { fixtureLines, turnsOf } from '../fixtures/index.ts';
import { fakeSpawner, type FakeProcessScript } from '../process/fakeProcess.ts';
import { isAgyResultLine } from './events.ts';
import { createAntigravityProvider } from './provider.ts';

const tempDir = useTempDir();
const Reply = z.object({ reply: z.string() });
const choice = { model: 'gemini-helium', effort: 'low' as const, webTools: false, promptId: 'system/test', system: 'You check connections.' };
const request = { ...choice, prompt: 'Connection check.', schema: Reply, timeoutMs: 1000 };

async function setup(...scripts: FakeProcessScript[]) {
  const fake = fakeSpawner(...scripts);
  const workspaceRoot = await tempDir();
  const provider = createAntigravityProvider({
    spawner: fake.spawner,
    env: { PATH: '/bin', GEMINI_API_KEY: 'k' },
    workspaceRoot,
    preamble: async () => 'Text only.',
  });
  return { ...fake, provider, workspaceRoot };
}

async function collect(iterable: AsyncIterable<string>): Promise<string> {
  let text = '';
  for await (const piece of iterable) text += piece;
  return text;
}

describe('AntigravityCliProvider.complete', () => {
  it('runs locked down in a fresh folder that is gone afterwards, with the prompt on stdin', async () => {
    const { provider, calls, workspaceRoot } = await setup({ stdout: fixtureLines('agy-schema-ok.ndjson') });
    expect(await provider.complete(request)).toEqual({ reply: 'ok' });
    const [call] = calls;
    expect(call!.argv).toEqual(expect.arrayContaining(['--sandbox', '--model', 'gemini-helium', '--effort', 'low', '--json-schema']));
    expect(call!.argv.join(' ')).not.toContain('Connection check.');
    const sent = JSON.parse(call!.process.stdin[0]!) as { message: { content: string } };
    expect(sent.message.content).toBe('<instructions>\nText only.\n\nYou check connections.\n</instructions>\n\nConnection check.');
    expect(call!.options.cwd.startsWith(workspaceRoot)).toBe(true);
    expect(call!.options.env).toEqual({ PATH: '/bin' });
    expect(await readdir(workspaceRoot)).toEqual([]);
  });

  it('removes the folder when the call fails too', async () => {
    const { provider, workspaceRoot } = await setup({ stdout: fixtureLines('agy-not-signed-in.ndjson') });
    await expect(provider.complete(request)).rejects.toMatchObject({ kind: 'not_signed_in', source: 'antigravity' });
    expect(await readdir(workspaceRoot)).toEqual([]);
  });

  it('rejects structured output that does not match the schema', async () => {
    const lines = fixtureLines('agy-schema-ok.ndjson').map((l) => l.replace('"structured_output":{"reply":"ok"}', '"structured_output":{"other":1}'));
    const { provider } = await setup({ stdout: lines });
    await expect(provider.complete(request)).rejects.toMatchObject({ kind: 'invalid_output' });
  });

  it('reports a missing CLI and a timeout', async () => {
    await expect((await setup({ notFound: true })).provider.complete(request)).rejects.toMatchObject({ kind: 'not_installed' });
    await expect((await setup({ hang: true })).provider.complete({ ...request, timeoutMs: 20 })).rejects.toMatchObject({ kind: 'timeout' });
  });
});

describe('AntigravityCliProvider.openConversation', () => {
  const turns = turnsOf(fixtureLines('agy-session-two-turns.ndjson'), isAgyResultLine);
  const conversationRequest = { ...choice, turnTimeoutMs: 1000 };

  it('keeps one process and folder, sends the instructions only with the first message', async () => {
    const { provider, calls, workspaceRoot } = await setup({ turns });
    const conversation = provider.openConversation(conversationRequest);
    expect(await collect(conversation.send('Say: hello there'))).toBe('hello there');
    expect(await collect(conversation.send('Say: second turn'))).toBe('second turn');
    expect(calls).toHaveLength(1);
    expect(calls[0]!.argv).not.toContain('--json-schema');
    const contents = calls[0]!.process.stdin.map((line) => (JSON.parse(line) as { message: { content: string } }).message.content);
    expect(contents[0]).toContain('<instructions>');
    expect(contents[1]).toBe('Say: second turn');
    expect(await readdir(workspaceRoot)).toHaveLength(1);
    await conversation.close();
    expect(calls[0]!.process.killed).toBe(true);
    expect(await readdir(workspaceRoot)).toEqual([]);
  });

  it('times out a turn', async () => {
    const { provider } = await setup({ hang: true });
    await expect(collect(provider.openConversation({ ...conversationRequest, turnTimeoutMs: 20 }).send('hi'))).rejects.toMatchObject({ kind: 'timeout' });
  });
});
