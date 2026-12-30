import { OfferInputSchema, OfferStatusRequestSchema, PrioritiesRequestSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import type { OfferService } from '../offers/index.ts';
import { body, formBody, respond } from './handlers.ts';

/** Offers and priorities (specs/024-offers/contracts/api.md). `:role` is the role's slug. */
export function offerRoutes(offers: OfferService): Hono {
  const role = (c: Context) => c.req.param('role')!;
  return new Hono()
    .get('/offers', (c) => respond(c, async () => c.json(await offers.view())))
    .get('/offers/:role', (c) => respond(c, async () => c.json(await offers.form(role(c)))))
    .put('/offers/:role', (c) =>
      respond(c, async () => {
        const saved = await offers.save(role(c), await formBody(c, OfferInputSchema));
        return c.json(saved.offer, saved.created ? 201 : 200);
      }),
    )
    .put('/offers/:role/status', (c) => respond(c, async () => c.json(await offers.setStatus(role(c), (await body(c, OfferStatusRequestSchema, 422)).status))))
    .delete('/offers/:role', (c) => respond(c, async () => c.json(await offers.remove(role(c)))))
    .put('/priorities', (c) => respond(c, async () => c.json(await offers.setPriorities((await body(c, PrioritiesRequestSchema, 422)).priorities))));
}
