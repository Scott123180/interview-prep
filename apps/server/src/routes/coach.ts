import { CoachApplySchema, CoachContextRequestSchema, CoachSendSchema, CoachStartSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { CoachService } from '../coach/index.ts';
import { body, formBody, ndjson, respond } from './handlers.ts';

/** Coach chat (specs/015-coach-chat/contracts/api.md). */
export function coachRoutes(coach: CoachService): Hono {
  const id = (c: Context) => c.req.param('id')!;
  const pid = (c: Context) => c.req.param('pid')!;
  return new Hono()
    .get('/coach', (c) => respond(c, async () => c.json(await coach.home())))
    .post('/coach/context', (c) => respond(c, async () => c.json(await coach.context(await formBody(c, CoachContextRequestSchema)))))
    .post('/coach/conversations', (c) => respond(c, async () => ndjson(c, (await coach.start(await body(c, CoachStartSchema, 422))).events)))
    .get('/coach/conversations/:id', (c) => respond(c, async () => c.json(await coach.get(id(c)))))
    .delete('/coach/conversations/:id', (c) => respond(c, async () => c.json(await coach.remove(id(c)))))
    .post('/coach/conversations/:id/messages', (c) => respond(c, async () => ndjson(c, await coach.send(id(c), await body(c, CoachSendSchema, 422)))))
    .post('/coach/conversations/:id/retry', (c) => respond(c, async () => ndjson(c, await coach.retry(id(c)))))
    .post('/coach/conversations/:id/stop', (c) => respond(c, async () => c.json(coach.stop(id(c)))))
    .post('/coach/conversations/:id/proposals/:pid/apply', (c) => respond(c, async () => c.json(await coach.apply(id(c), pid(c), (await formBody(c, CoachApplySchema)).basis))))
    .post('/coach/conversations/:id/proposals/:pid/dismiss', (c) => respond(c, async () => c.json(await coach.dismiss(id(c), pid(c)))))
    .post('/coach/conversations/:id/proposals/:pid/undo', (c) => respond(c, async () => c.json(await coach.undo(id(c), pid(c)))));
}
