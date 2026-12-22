import { Hono } from 'hono';
import type { TodayService } from '../today/index.ts';
import { respond } from './handlers.ts';

/** Today (specs/013-today-and-picks/contracts/api.md). */
export function todayRoutes(today: TodayService): Hono {
  return new Hono().get('/today', (c) => respond(c, async () => c.json(await today.view())));
}
