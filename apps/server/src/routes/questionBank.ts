import {
  CreateCollectionRequestSchema,
  QuestionDraftSchema,
  UpdateCollectionRequestSchema,
} from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { z } from 'zod';
import { apiError } from '../errors.ts';
import { BankError, type CollectionStore, type QuestionWriter } from '../questionBank/index.ts';

export interface QuestionBankDeps {
  writer: QuestionWriter;
  collections: CollectionStore;
}

/** The JSON body checked with `schema`; a BankError naming the problem otherwise. */
async function body<S extends z.ZodType>(c: Context, schema: S, status: 400 | 422 = 400): Promise<z.output<S>> {
  const json: unknown = await c.req.json().catch(() => undefined);
  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const field = issue?.path.length ? String(issue.path[0]) : 'form';
  const message = json === undefined ? 'Send a JSON body.' : `Invalid value for "${field}": ${issue?.message ?? 'unexpected body'}`;
  throw status === 400 ? new BankError('invalid_request', message, 400) : new BankError('validation_failed', message, 422, [{ field, message: issue?.message ?? message }]);
}

/** Run a handler, turning expected write failures into ApiError responses. */
async function respond(c: Context, handler: () => Promise<Response>): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (!(error instanceof BankError)) throw error;
    return c.json(apiError(error.code, error.message, undefined, error.fields), error.status);
  }
}

/** Write routes for questions and collections (specs/003-question-bank/contracts/api.md). */
export function questionBankRoutes({ writer, collections }: QuestionBankDeps): Hono {
  return new Hono()
    .post('/questions', (c) =>
      respond(c, async () => {
        const question = await writer.create(await body(c, QuestionDraftSchema));
        c.header('Location', `/api/questions/${question.id}`);
        return c.json(question, 201);
      }),
    )
    .put('/questions/:id', (c) => respond(c, async () => c.json(await writer.update(c.req.param('id'), await body(c, QuestionDraftSchema)))))
    .delete('/questions/:id', (c) => respond(c, async () => c.json(await writer.remove(c.req.param('id')))))
    .get('/collections', async (c) => c.json({ collections: await collections.list() }))
    .post('/collections', (c) => respond(c, async () => c.json(await collections.create((await body(c, CreateCollectionRequestSchema, 422)).name), 201)))
    .patch('/collections/:id', (c) => respond(c, async () => c.json(await collections.update(c.req.param('id'), await body(c, UpdateCollectionRequestSchema, 422)))))
    .delete('/collections/:id', (c) => respond(c, async () => c.json(await collections.remove(c.req.param('id')))));
}
