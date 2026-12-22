import { PracticeSetupSchema, ScratchpadRequestSchema, TurnRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import type { PracticeService } from '../practice/index.ts';
import { body, ndjson, respond } from './handlers.ts';
import { audioBody, sttFailureResponse } from './stt.ts';

/** Practice sessions (specs/006-text-mock-interview/contracts/api.md). */
export function practiceRoutes(practice: PracticeService): Hono {
  return new Hono()
    .post('/sessions', (c) => respond(c, async () => c.json(await practice.create(await body(c, PracticeSetupSchema)), 201)))
    .get('/sessions/:id', (c) => respond(c, async () => c.json(await practice.get(c.req.param('id')))))
    .post('/sessions/:id/turns', (c) =>
      respond(c, async () => {
        const { answer, recording } = await body(c, TurnRequestSchema);
        // The turn runs to its end on the server whatever happens to this response (research R2).
        return ndjson(c, await practice.turn(c.req.param('id'), answer, recording));
      }),
    )
    .post('/sessions/:id/recordings', (c) =>
      respond(c, async () => {
        const audio = await audioBody(c);
        if ('error' in audio) return audio.error;
        try {
          return c.json(await practice.recordAnswer(c.req.param('id'), audio.audio, c.req.header('content-type') ?? 'audio/webm'));
        } catch (error) {
          return sttFailureResponse(c, error);
        }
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
