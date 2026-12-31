import { AnswerNoteRequestSchema, GradeRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { FeedbackService } from '../feedback/index.ts';
import { body, ndjson, respond } from './handlers.ts';

/** Feedback reports (specs/007-feedback-report/contracts/api.md). */
export function feedbackRoutes(feedback: FeedbackService): Hono {
  return new Hono()
    .get('/sessions/:id/feedback', (c) => respond(c, async () => c.json(await feedback.view(c.req.param('id')))))
    .post('/sessions/:id/feedback', (c) =>
      respond(c, async () => {
        const { replace } = await body(c, GradeRequestSchema);
        return ndjson(c, await feedback.grade(c.req.param('id'), replace ?? false));
      }),
    )
    // A note after each answer (029).
    .post('/sessions/:id/answer-notes', (c) => respond(c, async () => c.json(await feedback.note(c.req.param('id'), (await body(c, AnswerNoteRequestSchema)).answer))));
}
