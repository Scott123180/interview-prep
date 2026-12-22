import { AddItemRequestSchema, ApplyRequestSchema, DismissedRequestSchema, ImportedRequestSchema, SetRoleRequestSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { apiError } from '../errors.ts';
import type { Inbox } from '../inbox/index.ts';
import { body, respond } from './handlers.ts';

/** A 1 MB file sent as base64 is about 1.4 MB. */
const MAX_ADD_BYTES = 2_000_000;

/** The inbox (specs/010-context-inbox/contracts/api.md). */
export function inboxRoutes(inbox: Inbox): Hono {
  const id = (c: Context) => c.req.param('id')!;
  const sid = (c: Context) => c.req.param('sid')!;
  const limit = bodyLimit({ maxSize: MAX_ADD_BYTES, onError: (c) => c.json(apiError('too_large', 'That is too large for the inbox (1 MB files, 200,000 characters of text).'), 413) });
  const suggestion = '/inbox/items/:id/suggestions/:sid';
  return new Hono()
    .get('/inbox', (c) => respond(c, async () => c.json(await inbox.view())))
    .post('/inbox/items', limit, (c) => respond(c, async () => c.json(await inbox.add(await body(c, AddItemRequestSchema, 422)), 201)))
    .post('/inbox/items/:id/extract', (c) => respond(c, async () => c.json(await inbox.extract(id(c)))))
    .put('/inbox/items/:id/role', (c) => respond(c, async () => c.json(await inbox.setRole(id(c), (await body(c, SetRoleRequestSchema, 422)).role))))
    .put('/inbox/items/:id/dismissed', (c) => respond(c, async () => c.json(await inbox.setDismissed(id(c), (await body(c, DismissedRequestSchema, 422)).dismissed))))
    .post(`${suggestion}/apply`, (c) => respond(c, async () => c.json(await inbox.apply(id(c), sid(c), (await body(c, ApplyRequestSchema, 422)).edit))))
    .post(`${suggestion}/dismiss`, (c) => respond(c, async () => c.json(await inbox.dismiss(id(c), sid(c)))))
    .post(`${suggestion}/restore`, (c) => respond(c, async () => c.json(await inbox.restore(id(c), sid(c)))))
    .get(`${suggestion}/preview`, (c) => respond(c, async () => c.json(await inbox.questionsPreview(id(c), sid(c)))))
    .post(`${suggestion}/imported`, (c) => respond(c, async () => c.json(await inbox.markImported(id(c), sid(c), (await body(c, ImportedRequestSchema, 422)).collection))))
    .post('/inbox/changes/:change/undo', (c) => respond(c, async () => c.json(await inbox.undo(c.req.param('change')!))));
}
