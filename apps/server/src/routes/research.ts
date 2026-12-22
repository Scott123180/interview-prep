import { FindingActionRequestSchema, FindingKindSchema, ResearchQuestionsConfirmSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import { BankError } from '../questionBank/index.ts';
import type { ResearchService } from '../research/index.ts';
import { body, ndjson, respond } from './handlers.ts';

const kindOf = (c: Context) => {
  const kind = FindingKindSchema.safeParse(c.req.param('kind'));
  if (!kind.success) throw new BankError('invalid_request', 'Pick values, persona, questions, level or process.', 400);
  return kind.data;
};

/** Company research for a role (specs/018-company-research/contracts/api.md). */
export function researchRoutes(research: ResearchService): Hono {
  const slug = (c: Context) => c.req.param('slug')!;
  return new Hono()
    .get('/roles/:slug/research', (c) => respond(c, async () => c.json(await research.view(slug(c)))))
    .post('/roles/:slug/research', (c) => respond(c, async () => ndjson(c, await research.run(slug(c)))))
    .put('/roles/:slug/research/suggestions/:kind', (c) =>
      respond(c, async () => {
        const kind = kindOf(c);
        const { action } = await body(c, FindingActionRequestSchema);
        return c.json(await research.act(slug(c), kind, action));
      }),
    )
    .get('/roles/:slug/research/questions', (c) => respond(c, async () => c.json(await research.questionsPreview(slug(c)))))
    .post('/roles/:slug/research/questions', (c) =>
      respond(c, async () => c.json(await research.confirmQuestions(slug(c), (await body(c, ResearchQuestionsConfirmSchema)).items), 201)),
    );
}
