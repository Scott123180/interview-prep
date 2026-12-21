import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { AiFailure } from './failures.ts';
import { compactJsonSchema, parseStructured } from './jsonSchema.ts';

const Reply = z.object({ reply: z.string() });

describe('compactJsonSchema', () => {
  it('turns a zod schema into compact JSON Schema text for --json-schema', () => {
    const schema = JSON.parse(compactJsonSchema(Reply)) as Record<string, unknown>;
    expect(schema).toMatchObject({ type: 'object', properties: { reply: { type: 'string' } }, required: ['reply'] });
    expect(compactJsonSchema(Reply)).not.toContain(' ');
  });
});

describe('parseStructured', () => {
  it('returns the value when it matches the schema', () => {
    expect(parseStructured(Reply, { reply: 'ok' }, 'claude')).toEqual({ reply: 'ok' });
  });

  it('throws invalid_output naming the provider when it does not', () => {
    const attempt = () => parseStructured(Reply, { answer: 'ok' }, 'antigravity');
    expect(attempt).toThrow(AiFailure);
    try {
      attempt();
    } catch (error) {
      expect(error).toMatchObject({ kind: 'invalid_output', source: 'antigravity' });
    }
  });
});
