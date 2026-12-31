import { CoachHintRequestSchema, DesignSaveRequestSchema, MAX_DESIGN_BODY_BYTES, PhaseRequestSchema, PracticeSetupSchema, ScratchpadRequestSchema, TurnRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { apiError } from '../errors.ts';
import { PracticeError, type PracticeService } from '../practice/index.ts';
import { body, ndjson, respond } from './handlers.ts';
import { audioBody, sttFailureResponse } from './stt.ts';

/** Practice sessions (specs/006-text-mock-interview/contracts/api.md). */
export function practiceRoutes(practice: PracticeService): Hono {
  const designLimit = bodyLimit({ maxSize: MAX_DESIGN_BODY_BYTES, onError: (c) => c.json(apiError('too_large', 'That diagram is too large to save (2 MB).'), 413) });
  return new Hono()
    .post('/sessions', (c) =>
      respond(c, async () => {
        const setup = await body(c, PracticeSetupSchema);
        // Only the loop service links a session to a loop (023, D-385).
        if (setup.loop) throw new PracticeError('validation_failed', 'Loop rounds start from their loop.', 422, 'loop');
        return c.json(await practice.create(setup), 201);
      }),
    )
    .get('/sessions/:id', (c) => respond(c, async () => c.json(await practice.get(c.req.param('id')))))
    .post('/sessions/:id/turns', (c) =>
      respond(c, async () => {
        const { answer, recording, startMs } = await body(c, TurnRequestSchema);
        // The turn runs to its end on the server whatever happens to this response (research R2).
        return ndjson(c, await practice.turn(c.req.param('id'), answer, recording, startMs));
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
    // Coach hints during a live conversation interview (029).
    .post('/sessions/:id/coach-hints', (c) => respond(c, async () => c.json(await practice.coachHint(c.req.param('id'), await body(c, CoachHintRequestSchema)))))
    .post('/sessions/:id/pause', (c) => respond(c, async () => c.json(await practice.pause(c.req.param('id')))))
    .post('/sessions/:id/resume', (c) => respond(c, async () => c.json(await practice.resume(c.req.param('id')))))
    .post('/sessions/:id/end', (c) => respond(c, async () => c.json(await practice.end(c.req.param('id')))))
    // System design rounds (020, specs/020-system-design-round/contracts/api.md).
    .put('/sessions/:id/design', designLimit, (c) => respond(c, async () => c.json(await practice.saveDesign(c.req.param('id'), await body(c, DesignSaveRequestSchema)))))
    .post('/sessions/:id/phase', (c) => respond(c, async () => c.json(await practice.setPhase(c.req.param('id'), (await body(c, PhaseRequestSchema)).phase))))
    .get('/sessions/:id/diagram', (c) => respond(c, async () => c.json(await practice.diagram(c.req.param('id')))))
    .put('/sessions/:id/scratchpad', (c) =>
      respond(c, async () => {
        const { text } = await body(c, ScratchpadRequestSchema);
        return c.json({ savedAt: await practice.saveScratchpad(c.req.param('id'), text) });
      }),
    );
}
