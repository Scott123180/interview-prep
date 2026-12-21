import { PracticeSetupSchema, ScratchpadRequestSchema, TurnRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import { stream } from 'hono/streaming';
import type { PracticeService } from '../practice/index.ts';
import { body, respond } from './handlers.ts';

/** Practice sessions (specs/006-text-mock-interview/contracts/api.md). */
export function practiceRoutes(practice: PracticeService): Hono {
  return new Hono()
    .post('/sessions', (c) => respond(c, async () => c.json(await practice.create(await body(c, PracticeSetupSchema)), 201)))
    .get('/sessions/:id', (c) => respond(c, async () => c.json(await practice.get(c.req.param('id')))))
    .post('/sessions/:id/turns', (c) =>
      respond(c, async () => {
        const { answer } = await body(c, TurnRequestSchema);
        const events = await practice.turn(c.req.param('id'), answer);
        c.header('Content-Type', 'application/x-ndjson; charset=utf-8');
        c.header('Cache-Control', 'no-store');
        // The turn runs to its end on the server whatever happens to this response (research R2).
        return stream(c, async (out) => {
          for await (const event of events) {
            if (out.aborted) break;
            await out.write(`${JSON.stringify(event)}\n`);
          }
        });
      }),
    )
    .post('/sessions/:id/pause', (c) => respond(c, async () => c.json(await practice.pause(c.req.param('id')))))
    .post('/sessions/:id/resume', (c) => respond(c, async () => c.json(await practice.resume(c.req.param('id')))))
    .post('/sessions/:id/end', (c) => respond(c, async () => c.json(await practice.end(c.req.param('id')))))
    .put('/sessions/:id/scratchpad', (c) =>
      respond(c, async () => {
        const { text } = await body(c, ScratchpadRequestSchema);
        return c.json({ savedAt: await practice.saveScratchpad(c.req.param('id'), text) });
      }),
    );
}
