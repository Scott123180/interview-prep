import { describe, expect, it } from 'vitest';
import { fixtureLines, turnsOf } from '../fixtures/index.ts';
import { agyResult, AgyStreamReader, isAgyResultLine } from './events.ts';

const helium = { model: 'gemini-helium', effort: 'low' as const };
const flash = { model: 'gemini-3.8-flash', effort: 'low' as const };

async function* from(lines: string[]): AsyncGenerator<string> {
  yield* lines;
}

async function collect(iterable: AsyncIterable<string>): Promise<string[]> {
  const out: string[] = [];
  for await (const piece of iterable) out.push(piece);
  return out;
}

function kindOf(run: () => unknown): string | undefined {
  try {
    run();
  } catch (error) {
    return (error as { kind?: string }).kind;
  }
  return undefined;
}

describe('agyResult (one-shot)', () => {
  it('reads the structured output of a recorded schema call', () => {
    expect(agyResult(fixtureLines('agy-schema-ok.ndjson'), helium)).toEqual({ reply: 'ok' });
  });

  it('accepts an init that names the model family rather than the listed entry', () => {
    const lines = fixtureLines('agy-schema-ok.ndjson').map((l) => l.replace('"model":"gemini-helium-low"', '"model":"gemini-helium"'));
    expect(agyResult(lines, helium)).toEqual({ reply: 'ok' });
  });

  it('refuses an answer from another model', () => {
    expect(kindOf(() => agyResult(fixtureLines('agy-schema-ok.ndjson'), { model: 'gemini-4-hydrogen', effort: 'low' }))).toBe('invalid_output');
  });

  it('refuses an answer that used a tool, even a denied one', () => {
    expect(kindOf(() => agyResult(fixtureLines('agy-tool-denied.ndjson'), flash))).toBe('invalid_output');
  });

  it.each([
    ['agy-not-signed-in.ndjson', 'not_signed_in'],
    ['agy-unknown-model.ndjson', 'model_not_offered'],
    ['agy-effort-not-offered.ndjson', 'model_not_offered'],
    ['agy-usage-limit.ndjson', 'usage_limit'],
    ['agy-unreachable.ndjson', 'crashed'],
    ['agy-provider-error.ndjson', 'crashed'],
    ['agy-family-init-no-result.ndjson', 'crashed'],
  ])('classifies %s as %s', (fixture, kind) => {
    expect(kindOf(() => agyResult(fixtureLines(fixture), fixture.includes('family') ? helium : flash))).toBe(kind);
  });

  it('keeps the first error line as the detail', () => {
    try {
      agyResult(fixtureLines('agy-unreachable.ndjson'), flash);
    } catch (error) {
      expect((error as { detail: string }).detail).toContain('connection reset by peer');
    }
  });

  it('treats a result without structured output or JSON text as unusable', () => {
    const lines = ['{"event":"init","init":{"model":"gemini-helium-low"}}', '{"event":"result","result":{"status":"SUCCESS","response":"sure\\n"}}'];
    expect(kindOf(() => agyResult(lines, helium))).toBe('invalid_output');
  });
});

describe('AgyStreamReader (conversation)', () => {
  const turns = turnsOf(fixtureLines('agy-session-two-turns.ndjson'), isAgyResultLine);

  it('streams both recorded turns, needing the init only once', async () => {
    const reader = new AgyStreamReader(helium);
    expect(turns).toHaveLength(2);
    expect((await collect(reader.turn(from(turns[0]!)))).join('')).toBe('hello there');
    expect((await collect(reader.turn(from(turns[1]!)))).join('')).toBe('second turn');
  });

  it('holds back trailing newlines until more text follows', async () => {
    const lines = [
      '{"event":"init","init":{"model":"gemini-helium"}}',
      '{"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"One.\\n"}}',
      '{"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"Two."}}',
      '{"event":"step_update","step_update":{"step_type":"agent_response","text_delta":"\\n"}}',
      '{"event":"result","result":{"status":"SUCCESS","response":"One.\\nTwo.\\n"}}',
    ];
    expect(await collect(new AgyStreamReader(helium).turn(from(lines)))).toEqual(['One.', '\nTwo.']);
  });

  it('refuses answer text that arrives before any init', async () => {
    const reader = new AgyStreamReader(helium);
    await expect(collect(reader.turn(from(turns[1]!)))).rejects.toMatchObject({ kind: 'invalid_output' });
  });

  it('fails a turn whose output ends without a result', async () => {
    await expect(collect(new AgyStreamReader(helium).turn(from(turns[0]!.slice(0, -1))))).rejects.toMatchObject({ kind: 'crashed' });
  });

  it('fails an empty answer as unusable', async () => {
    const lines = ['{"event":"init","init":{"model":"gemini-helium"}}', '{"event":"result","result":{"status":"SUCCESS","response":""}}'];
    await expect(collect(new AgyStreamReader(helium).turn(from(lines)))).rejects.toMatchObject({ kind: 'invalid_output' });
  });
});
