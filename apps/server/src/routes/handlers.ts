import { type Context } from 'hono';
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

/** Run a handler, turning expected write failures into ApiError responses. */
export async function respond(c: Context, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (!(error instanceof BankError)) throw error;
    return c.json(apiError(error.code, error.message, undefined, error.fields), error.status);
  }
}
