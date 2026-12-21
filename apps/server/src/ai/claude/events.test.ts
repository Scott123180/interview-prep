import { describe, expect, it } from 'vitest';
import { AiFailure } from '../failures.ts';
import { fixtureLines, turnsOf } from '../fixtures/index.ts';
import { claudeResult, claudeTurn, isClaudeResultLine } from './events.ts';

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const piece of iterable) out.push(piece);
  return out;
}

async function* from(lines: string[]): AsyncGenerator<string> {
  yield* lines;
}

function failureOf(run: () => unknown): AiFailure {
  try {
    run();
  } catch (error) {
    if (error instanceof AiFailure) return error;
  }
  throw new Error('expected an AiFailure');
}

describe('claudeResult (one-shot)', () => {
  it('reads the structured output of a recorded schema call', () => {
    expect(claudeResult(fixtureLines('claude-schema-ok.json'))).toEqual({ reply: 'ok' });
  });

  it('falls back to result text that is JSON when there is no structured output', () => {
    expect(claudeResult(['{"type":"result","is_error":false,"result":"{\\"reply\\":\\"ok\\"}"}'])).toEqual({ reply: 'ok' });
  });

  it('reads a pretty-printed result object', () => {
    expect(claudeResult(['{', '  "type": "result",', '  "is_error": false,', '  "structured_output": { "reply": "ok" }', '}'])).toEqual({ reply: 'ok' });
  });

  it('treats a result that is not JSON as an unusable answer', () => {
    expect(failureOf(() => claudeResult(['{"type":"result","is_error":false,"result":"sure!"}'])).kind).toBe('invalid_output');
  });

  it.each([
    ['claude-auth-failed.ndjson', 'not_signed_in'],
    ['claude-rate-limit-rejected.ndjson', 'usage_limit'],
    ['claude-model-404.ndjson', 'model_not_offered'],
    ['claude-garbage.ndjson', 'crashed'],
  ])('classifies %s as %s', (fixture, kind) => {
    expect(failureOf(() => claudeResult(fixtureLines(fixture))).kind).toBe(kind);
  });

  it('treats an unclassified error result as a crash and keeps its text as detail', () => {
    const failure = failureOf(() => claudeResult(['{"type":"result","is_error":true,"result":"Overloaded"}']));
    expect(failure).toMatchObject({ kind: 'crashed', detail: expect.stringContaining('Overloaded') });
  });

  it('reads sign-in and usage-limit wording from an error result', () => {
    expect(failureOf(() => claudeResult(['{"type":"result","is_error":true,"result":"Not logged in · Please run /login"}'])).kind).toBe('not_signed_in');
    expect(failureOf(() => claudeResult(['{"type":"result","is_error":true,"result":"Claude AI usage limit reached"}'])).kind).toBe('usage_limit');
  });
});

describe('claudeTurn (conversation)', () => {
  const turns = turnsOf(fixtureLines('claude-session-two-turns.ndjson'), isClaudeResultLine);

  it('streams each recorded turn as its text pieces', async () => {
    expect(turns).toHaveLength(2);
    expect(await collect(claudeTurn(from(turns[0]!)))).toEqual(['hello there']);
    expect(await collect(claudeTurn(from(turns[1]!)))).toEqual(['second turn']);
  });

  it('ignores thinking deltas and unknown events', async () => {
    const lines = [
      '{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"thinking_delta","thinking":"hmm"}}}',
      '{"type":"brand_new_event"}',
      'not json',
      '{"type":"stream_event","event":{"type":"content_block_delta","delta":{"type":"text_delta","text":"Hi"}}}',
      '{"type":"result","is_error":false,"result":"Hi"}',
    ];
    expect(await collect(claudeTurn(from(lines)))).toEqual(['Hi']);
  });

  it('fails as crashed when the output ends without a result', async () => {
    await expect(collect(claudeTurn(from(turns[0]!.slice(0, -1))))).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('fails with the classified kind on a failure event', async () => {
    await expect(collect(claudeTurn(from(fixtureLines('claude-auth-failed.ndjson'))))).rejects.toMatchObject({ kind: 'not_signed_in' });
  });
});
