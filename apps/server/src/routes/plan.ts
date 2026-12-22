import { IntakeInputSchema, ItemStatusInputSchema, ReplanApplySchema, ReplanInputSchema, RulesInputSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { PlanService } from '../plan/index.ts';
import { BankError } from '../questionBank/index.ts';
import { formBody, respond } from './handlers.ts';

/** `?week=n` of the catch-up screen, when given. */
function weekQuery(c: Context): number | undefined {
  const raw = c.req.query('week');
  if (raw === undefined) return undefined;
  const week = Number(raw);
  if (Number.isInteger(week) && week >= 1) return week;
  const message = 'Pick a week of the plan.';
  throw new BankError('validation_failed', message, 422, [{ field: 'week', message }]);
}

/** The prep plan (specs/012-prep-plan/contracts/api.md) and its re-plan (specs/014-replan/contracts/api.md). */
export function planRoutes(plans: PlanService): Hono {
  const id = (c: Context) => c.req.param('id')!;
  return new Hono()
    .get('/plan', (c) => respond(c, async () => c.json(await plans.view())))
    .post('/plan', (c) => respond(c, async () => c.json(await plans.build(await formBody(c, IntakeInputSchema)))))
    .get('/plan/intake', (c) => respond(c, async () => c.json(await plans.intake())))
    .put('/plan/items/:id', (c) => respond(c, async () => c.json(await plans.setStatus(id(c), (await formBody(c, ItemStatusInputSchema)).status))))
    .put('/plan/rules', (c) => respond(c, async () => c.json(await plans.saveRules(await formBody(c, RulesInputSchema)))))
    .post('/plan/changes/:id/undo', (c) => respond(c, async () => c.json(await plans.undo(id(c)))))
    .get('/plan/catch-up', (c) => respond(c, async () => c.json(await plans.catchUp(weekQuery(c)))))
    .post('/plan/catch-up/preview', (c) => respond(c, async () => c.json(await plans.preview(await formBody(c, ReplanInputSchema)))))
    .post('/plan/catch-up/apply', (c) => respond(c, async () => c.json(await plans.apply(await formBody(c, ReplanApplySchema)))));
}
