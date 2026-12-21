import {
  CreateCollectionRequestSchema,
  QuestionDraftSchema,
  UpdateCollectionRequestSchema,
} from '@interview-prep/shared';
import { Hono } from 'hono';
import type { CollectionStore, QuestionWriter } from '../questionBank/index.ts';
import { body, respond } from './handlers.ts';

export interface QuestionBankDeps {
  writer: QuestionWriter;
  collections: CollectionStore;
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
