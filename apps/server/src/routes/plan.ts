import { IntakeInputSchema, ItemStatusInputSchema, RulesInputSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { PlanService } from '../plan/index.ts';
import { formBody, respond } from './handlers.ts';

/** The prep plan (specs/012-prep-plan/contracts/api.md). */
export function planRoutes(plans: PlanService): Hono {
  const id = (c: Context) => c.req.param('id')!;
  return new Hono()
    .get('/plan', (c) => respond(c, async () => c.json(await plans.view())))
    .post('/plan', (c) => respond(c, async () => c.json(await plans.build(await formBody(c, IntakeInputSchema)))))
    .get('/plan/intake', (c) => respond(c, async () => c.json(await plans.intake())))
    .put('/plan/items/:id', (c) => respond(c, async () => c.json(await plans.setStatus(id(c), (await formBody(c, ItemStatusInputSchema)).status))))
    .put('/plan/rules', (c) => respond(c, async () => c.json(await plans.saveRules(await formBody(c, RulesInputSchema)))))
    .post('/plan/changes/:id/undo', (c) => respond(c, async () => c.json(await plans.undo(id(c)))));
}
