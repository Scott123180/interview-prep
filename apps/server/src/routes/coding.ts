import { CodeSaveRequestSchema, RunRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { CodingService } from '../coding/index.ts';
import type { PracticeService } from '../practice/index.ts';
import { apiError } from '../errors.ts';
import { body, respond } from './handlers.ts';

/** Coding rounds (021) and the code runner's status and setup (033, specs/033-container-runner-and-languages/contracts/api.md). */
export function codingRoutes(practice: PracticeService, coding: CodingService): Hono {
  return new Hono()
    .put('/sessions/:id/code', (c) => respond(c, async () => c.json({ savedAt: await practice.saveCode(c.req.param('id'), await body(c, CodeSaveRequestSchema)) })))
    .post('/sessions/:id/run', (c) => respond(c, async () => c.json(await practice.run(c.req.param('id'), await body(c, RunRequestSchema)))))
    .post('/sessions/:id/hints', (c) => respond(c, async () => c.json(await practice.hint(c.req.param('id')))))
    .post('/sessions/:id/nudge', (c) => respond(c, async () => c.json(await practice.nudge(c.req.param('id')))))
    .get('/coding/runtimes', (c) => respond(c, async () => c.json(await coding.view())))
    .post('/coding/check', (c) => respond(c, async () => c.json(await coding.check())))
    .post('/coding/setup', (c) =>
      respond(c, async () => {
        const result = await coding.setup();
        if ('noRuntime' in result) return c.json(apiError('no_runtime', result.view.runtime.message), 409);
        return c.json(result.view, result.started ? 202 : 200);
      }),
    );
}
