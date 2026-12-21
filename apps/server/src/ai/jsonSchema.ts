import { z } from 'zod';
import { AiFailure, type FailureSource } from './failures.ts';

/** The schema as compact JSON text, for `--json-schema` (research R2, R3). */
export function compactJsonSchema(schema: z.ZodType): string {
  const { $schema: _ignored, ...json } = z.toJSONSchema(schema) as Record<string, unknown>;
  return JSON.stringify(json);
}

/** The structured answer checked again with zod (constitution V); a mismatch is an unusable answer. */
export function parseStructured<T>(schema: z.ZodType<T>, value: unknown, source: FailureSource): T {
  const parsed = schema.safeParse(value);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  throw new AiFailure('invalid_output', source, `Structured output did not match the schema at ${issue?.path.join('.') || '(root)'}: ${issue?.message ?? ''}`);
}
