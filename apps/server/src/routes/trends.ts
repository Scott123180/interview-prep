import { Hono } from 'hono';
import type { TrendsService } from '../trends/index.ts';
import { respond } from './handlers.ts';

/** History's Trends tab (specs/022-trends/contracts/api.md). */
export function trendsRoutes(trends: TrendsService): Hono {
  return new Hono().get('/trends', (c) => respond(c, async () => c.json(await trends.view())));
}
