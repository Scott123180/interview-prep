import { CodeSaveRequestSchema, RunRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { CodeRunner } from '../coding/index.ts';
import type { PracticeService } from '../practice/index.ts';
import { body, respond } from './handlers.ts';

/** Coding rounds (021, specs/021-coding-round/contracts/api.md). */
export function codingRoutes(practice: PracticeService, runner: CodeRunner): Hono {
  return new Hono()
    .put('/sessions/:id/code', (c) => respond(c, async () => c.json({ savedAt: await practice.saveCode(c.req.param('id'), await body(c, CodeSaveRequestSchema)) })))
    .post('/sessions/:id/run', (c) => respond(c, async () => c.json(await practice.run(c.req.param('id'), await body(c, RunRequestSchema)))))
    .post('/sessions/:id/hints', (c) => respond(c, async () => c.json(await practice.hint(c.req.param('id')))))
    .post('/sessions/:id/nudge', (c) => respond(c, async () => c.json(await practice.nudge(c.req.param('id')))))
    .get('/coding/runtimes', (c) => respond(c, async () => c.json(await runner.runtimes())));
}
