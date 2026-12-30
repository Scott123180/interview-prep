import { LoopRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { LoopService } from '../loops/index.ts';
import { body, respond } from './handlers.ts';

/** Full loops (specs/023-full-loop/contracts/api.md). */
export function loopRoutes(loops: LoopService): Hono {
  return new Hono()
    .post('/loops', (c) => respond(c, async () => c.json(await loops.create(await body(c, LoopRequestSchema)), 201)))
    .get('/loops/:id', (c) => respond(c, async () => c.json(await loops.get(c.req.param('id')))))
    .post('/loops/:id/next', (c) => respond(c, async () => c.json(await loops.next(c.req.param('id')), 201)));
}
