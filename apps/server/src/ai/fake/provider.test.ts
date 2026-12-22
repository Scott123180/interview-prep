import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { useTempDir } from '../../test-helpers.ts';
import { createFakeProvider, loadFakeScript } from './provider.ts';

const tempDir = useTempDir();
const Reply = z.object({ reply: z.string() });
const choice = { model: 'claude-opus-5-5', effort: 'low' as const, webTools: false, system: 'sys' };

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const piece of iterable) out.push(piece);
  return out;
}

describe('FakeProvider', () => {
  it('answers the Test prompt by default', async () => {
    const fake = createFakeProvider();
    expect(await fake.complete({ ...choice, promptId: 'system/test', prompt: 'p', schema: Reply, timeoutMs: 10 })).toEqual({ reply: 'ok' });
  });

  it('answers from its script by prompt id, checked by the schema', async () => {
    const fake = createFakeProvider({ complete: { 'grading/answer': { reply: 'graded' }, 'grading/bad': { nope: 1 } } });
    expect(await fake.complete({ ...choice, promptId: 'grading/answer', prompt: 'p', schema: Reply, timeoutMs: 10 })).toEqual({ reply: 'graded' });
    await expect(fake.complete({ ...choice, promptId: 'grading/bad', prompt: 'p', schema: Reply, timeoutMs: 10 })).rejects.toMatchObject({ kind: 'invalid_output' });
  });

  it('produces a scripted failure', async () => {
    const fake = createFakeProvider({ complete: { 'system/test': { fail: 'usage_limit' } } });
    await expect(fake.complete({ ...choice, promptId: 'system/test', prompt: 'p', schema: Reply, timeoutMs: 10 })).rejects.toMatchObject({ kind: 'usage_limit', source: 'fake' });
  });

  it('answers with the first case whose text occurs in the prompt', async () => {
    const fake = createFakeProvider({ complete: { 'x/y': { cases: [{ when: 'Larkspur', answer: { reply: 'email' } }, { when: 'Kestrel', answer: { reply: 'posting' } }] } } });
    const ask = (prompt: string) => fake.complete({ ...choice, promptId: 'x/y', prompt, schema: Reply, timeoutMs: 10 });
    expect(await ask('A Kestrel job posting')).toEqual({ reply: 'posting' });
    expect(await ask('Larkspur and Kestrel')).toEqual({ reply: 'email' });
    await expect(ask('Something else')).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('fails as crashed when nothing is scripted for the prompt', async () => {
    await expect(createFakeProvider({}).complete({ ...choice, promptId: 'x/y', prompt: 'p', schema: Reply, timeoutMs: 10 })).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('streams scripted conversation replies word by word, in order', async () => {
    const fake = createFakeProvider({ conversation: { 'interview/behavioral': ['Tell me more.', 'Thanks.'] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'interview/behavioral', turnTimeoutMs: 10 });
    expect(await collect(conversation.send('Hi'))).toEqual(['Tell ', 'me ', 'more.']);
    expect((await collect(conversation.send('Done'))).join('')).toBe('Thanks.');
    await expect(collect(conversation.send('More?'))).rejects.toMatchObject({ kind: 'crashed' });
    await conversation.close();
  });

  it('echoes the rest of a message line into a reply with {{line:<prefix>}} (020)', async () => {
    const fake = createFakeProvider({ conversation: { 'interviewer/system-design': ['I see {{line:Components:}}; and {{line:Missing:}}.'] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'interviewer/system-design', turnTimeoutMs: 10 });
    expect((await collect(conversation.send('Answer.\n  Components: Client; API server\nConnections: Client → API server'))).join('')).toBe('I see Client; API server; and (none).');
  });

  it('records the system prompt a conversation was opened with', () => {
    const fake = createFakeProvider();
    fake.openConversation({ ...choice, promptId: 'interviewer/system', system: 'You are the interviewer.', turnTimeoutMs: 10 });
    expect(fake.calls[0]).toMatchObject({ kind: 'conversation', promptId: 'interviewer/system', system: 'You are the interviewer.' });
  });

  it('records every request', async () => {
    const fake = createFakeProvider();
    await fake.complete({ ...choice, promptId: 'system/test', prompt: 'Connection check.', schema: Reply, timeoutMs: 10 });
    expect(fake.calls).toEqual([expect.objectContaining({ kind: 'complete', promptId: 'system/test', prompt: 'Connection check.', model: 'claude-opus-5-5' })]);
  });

  it('loads a YAML script on top of the default one', async () => {
    const file = join(await tempDir(), 'fake.yaml');
    await writeFile(file, 'complete:\n  grading/answer: { reply: graded }\nconversation:\n  interview/x: [Hello.]\n');
    const script = await loadFakeScript(file);
    expect(script.complete).toEqual({ 'system/test': { reply: 'ok' }, 'grading/answer': { reply: 'graded' } });
    expect(script.conversation).toEqual({ 'interview/x': ['Hello.'] });
  });

  it('records each conversation message it is sent', async () => {
    const fake = createFakeProvider({ conversation: { 'interview/x': ['One.'] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'interview/x', turnTimeoutMs: 10 });
    await collect(conversation.send('My answer'));
    expect(fake.calls.at(-1)).toEqual(expect.objectContaining({ kind: 'send', promptId: 'interview/x', prompt: 'My answer' }));
  });

  it('fails a conversation turn scripted as a failure with that kind, then plays the next item', async () => {
    const fake = createFakeProvider({ conversation: { 'interview/x': [{ fail: 'timeout' }, 'After.'] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'interview/x', turnTimeoutMs: 10 });
    await expect(collect(conversation.send('Hi'))).rejects.toMatchObject({ kind: 'timeout', source: 'fake' });
    expect((await collect(conversation.send('Again'))).join('')).toBe('After.');
  });
  it('streams the scripted text, then fails, for a mid-stream failure item', async () => {
    const fake = createFakeProvider({ conversation: { 'coach/ask': [{ text: 'Half a reply', fail: 'crashed' }] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'coach/ask', turnTimeoutMs: 10 });
    const pieces: string[] = [];
    await expect((async () => { for await (const p of conversation.send('Hi')) pieces.push(p); })()).rejects.toMatchObject({ kind: 'crashed', source: 'fake' });
    expect(pieces.join('')).toBe('Half a reply');
  });

  it('chooses a conversation reply by text in the message', async () => {
    const fake = createFakeProvider({ conversation: { 'coach/ask': [{ cases: [{ when: 'split', reply: 'Split it.' }, { when: 'again', reply: { fail: 'timeout' } }] }] } });
    const ask = (message: string) => collect(fake.openConversation({ ...choice, promptId: 'coach/ask', turnTimeoutMs: 10 }).send(message));
    expect((await ask('How do I split my time?')).join('')).toBe('Split it.');
    await expect(ask('Try again')).rejects.toMatchObject({ kind: 'timeout' });
    await expect(ask('Nothing matches')).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('keeps using the last cases item for later turns of a conversation', async () => {
    const fake = createFakeProvider({ conversation: { 'coach/ask': [{ cases: [{ when: '', reply: 'Any.' }] }] } });
    const conversation = fake.openConversation({ ...choice, promptId: 'coach/ask', turnTimeoutMs: 10 });
    expect((await collect(conversation.send('One'))).join('')).toBe('Any.');
    expect((await collect(conversation.send('Two'))).join('')).toBe('Any.');
  });
});
