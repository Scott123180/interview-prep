import { HistoryQuerySchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { HistoryService } from '../history/index.ts';
import { respond } from './handlers.ts';

/** The session record (specs/008-history/contracts/api.md). */
export function historyRoutes(history: HistoryService): Hono {
  return new Hono()
    .get('/history', (c) => respond(c, async () => c.json(await history.record(HistoryQuerySchema.safeParse(c.req.query()).data ?? {}))))
    .get('/questions/:id/attempts', (c) => respond(c, async () => c.json(await history.attempts(c.req.param('id')))))
    .delete('/sessions/:id', (c) => respond(c, async () => c.json(await history.remove(c.req.param('id')))));
}
