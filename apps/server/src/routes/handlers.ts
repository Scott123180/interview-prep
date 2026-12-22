import { type Context } from 'hono';
import { stream } from 'hono/streaming';
import type { z } from 'zod';
import { apiError } from '../errors.ts';
import { BankError } from '../questionBank/index.ts';

/** A list in the body that may not be longer than `max` (413 `too_large` with `message` otherwise). */
export interface ListLimit {
  key: string;
  max: number;
  message: string;
}

function checkListLimit(json: unknown, limit: ListLimit | undefined): void {
  const list = limit && json !== null && typeof json === 'object' ? (json as Record<string, unknown>)[limit.key] : undefined;
  if (limit && Array.isArray(list) && list.length > limit.max) throw new BankError('too_large', limit.message, 413);
}

/** The JSON body checked with `schema`; a BankError naming the problem otherwise. */
export async function body<S extends z.ZodType>(c: Context, schema: S, status: 400 | 422 = 400, limit?: ListLimit): Promise<z.output<S>> {
  const json: unknown = await c.req.json().catch(() => undefined);
  checkListLimit(json, limit);
  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const field = issue?.path.length ? String(issue.path[0]) : 'form';
  const message = json === undefined ? 'Send a JSON body.' : `Invalid value for "${field}": ${issue?.message ?? 'unexpected body'}`;
  throw status === 400 ? new BankError('invalid_request', message, 400) : new BankError('validation_failed', message, 422, [{ field, message: issue?.message ?? message }]);
}

/** A whole form checked at once, so every invalid field is named (contracts/api.md). */
export async function formBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  const json: unknown = await c.req.json().catch(() => undefined);
  if (json === undefined) throw new BankError('invalid_request', 'Send a JSON body.', 400);
  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;
  const seen = new Set<string>();
  const fields = parsed.error.issues
    .map((i) => ({ field: i.path.map(String).join('.') || 'form', message: i.message }))
    .filter((f) => !seen.has(f.field) && seen.add(f.field));
  throw new BankError('validation_failed', 'Fix the highlighted fields; nothing was saved.', 422, fields);
}

/** Run a handler, turning expected write failures into ApiError responses. */
export async function respond(c: Context, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (!(error instanceof BankError)) throw error;
    return c.json(apiError(error.code, error.message, undefined, error.fields), error.status);
  }
}

/** Write each event as one NDJSON line; the producer keeps running if the client goes away (D-080, D-097). */
export function ndjson(c: Context, events: AsyncIterable<unknown>): Response {
  c.header('Content-Type', 'application/x-ndjson; charset=utf-8');
  c.header('Cache-Control', 'no-store');
  return stream(c, async (out) => {
    for await (const event of events) {
      if (out.aborted) break;
      await out.write(`${JSON.stringify(event)}\n`);
    }
  });
}
