import { SoloCreateRequestSchema, SoloElapsedRequestSchema, SoloRunRequestSchema, SoloSaveRequestSchema, SoloTimerRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { SoloService } from '../solo/index.ts';
import { body, respond } from './handlers.ts';

/** Solo coding practice (036, specs/036-coding-practice-mode/contracts/api.md). */
export function soloRoutes(solo: SoloService): Hono {
  const elapsed = async (c: Parameters<typeof body>[0]) => (await body(c, SoloElapsedRequestSchema)).elapsedMs;
  return new Hono()
    .get('/solo/problems', (c) => respond(c, async () => c.json(await solo.problems())))
    .get('/solo/problems/:id', (c) => respond(c, async () => c.json(await solo.problem(c.req.param('id')))))
    .post('/solo/attempts', (c) => respond(c, async () => c.json(await solo.create(await body(c, SoloCreateRequestSchema)), 201)))
    .get('/solo/attempts/:id', (c) => respond(c, async () => c.json(await solo.attempt(c.req.param('id')))))
    .put('/solo/attempts/:id/code', (c) => respond(c, async () => c.json(await solo.save(c.req.param('id'), await body(c, SoloSaveRequestSchema)))))
    .put('/solo/attempts/:id/timer', (c) => respond(c, async () => c.json(await solo.timer(c.req.param('id'), (await body(c, SoloTimerRequestSchema)).timer))))
    .post('/solo/attempts/:id/run', (c) => respond(c, async () => c.json(await solo.run(c.req.param('id'), await body(c, SoloRunRequestSchema)))))
    .post('/solo/attempts/:id/hints', (c) => respond(c, async () => c.json(await solo.hint(c.req.param('id'), await elapsed(c)))))
    .post('/solo/attempts/:id/approach', (c) => respond(c, async () => c.json(await solo.approach(c.req.param('id'), await elapsed(c)))))
    .post('/solo/attempts/:id/reference', (c) => respond(c, async () => c.json(await solo.reference(c.req.param('id'), await elapsed(c)))))
    .post('/solo/attempts/:id/review', (c) => respond(c, async () => c.json(await solo.review(c.req.param('id')))));
}
