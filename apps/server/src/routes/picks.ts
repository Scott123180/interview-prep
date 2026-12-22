import { NotTodayInputSchema, RefreshInputSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { PickService } from '../picks/index.ts';
import { body, respond } from './handlers.ts';

/** The coach's pick (specs/013-today-and-picks/contracts/api.md). */
export function pickRoutes(picks: PickService): Hono {
  return new Hono()
    .get('/picks', (c) => respond(c, async () => c.json(await picks.view())))
    .post('/picks/refresh', (c) => respond(c, async () => c.json(await picks.refresh(await body(c, RefreshInputSchema)))))
    .post('/picks/not-today', (c) => respond(c, async () => c.json(await picks.notToday((await body(c, NotTodayInputSchema)).key))));
}
