import { ArchivedRequestSchema, ConfirmLevelRequestSchema, NoteRequestSchema, type RoleInput, RoleInputSchema, StageRequestSchema, type ThemesInput, ThemesInputSchema } from '@interview-prep/shared';
import type { z } from 'zod';
import { type Context, Hono } from 'hono';
import { BankError } from '../questionBank/index.ts';
import type { RoleService } from '../roles/index.ts';
import { body, respond } from './handlers.ts';

/** A whole form checked at once, so every invalid field is named (contracts/api.md). */
async function formBody<T>(c: Context, schema: z.ZodType<T>): Promise<T> {
  const json: unknown = await c.req.json().catch(() => undefined);
  if (json === undefined) throw new BankError('invalid_request', 'Send a JSON body.', 400);
  const parsed = schema.safeParse(json);
  if (parsed.success) return parsed.data;
  const seen = new Set<string>();
  const fields = parsed.error.issues
    .map((i) => ({ field: i.path.map(String).join('.') || 'form', message: i.message }))
    .filter((f) => !seen.has(f.field) && seen.add(f.field));
  throw new BankError('validation_failed', 'Fix the highlighted fields; nothing was saved.', 422, fields);
}

const roleInput = (c: Context): Promise<RoleInput> => formBody(c, RoleInputSchema);
const themesInput = (c: Context): Promise<ThemesInput> => formBody(c, ThemesInputSchema);

/** Roles (specs/009-roles-pipeline/contracts/api.md) and their themes (specs/011-practice-for-role/contracts/api.md). */
export function roleRoutes(roles: RoleService): Hono {
  const slug = (c: Context) => c.req.param('slug')!;
  return new Hono()
    .get('/roles', (c) => respond(c, async () => c.json(await roles.list())))
    .post('/roles', (c) => respond(c, async () => c.json(await roles.create(await roleInput(c)), 201)))
    .get('/roles/:slug', (c) => respond(c, async () => c.json(await roles.get(slug(c)))))
    .put('/roles/:slug', (c) => respond(c, async () => c.json(await roles.update(slug(c), await roleInput(c)))))
    .put('/roles/:slug/stage', (c) => respond(c, async () => c.json(await roles.setStage(slug(c), (await body(c, StageRequestSchema, 422)).stage))))
    .post('/roles/:slug/notes', (c) => respond(c, async () => c.json(await roles.addNote(slug(c), (await body(c, NoteRequestSchema, 422)).text))))
    .put('/roles/:slug/archived', (c) => respond(c, async () => c.json(await roles.setArchived(slug(c), (await body(c, ArchivedRequestSchema, 422)).archived))))
    .post('/roles/:slug/level/suggest', (c) => respond(c, async () => c.json(await roles.suggestLevel(slug(c)))))
    .put('/roles/:slug/level', (c) => respond(c, async () => c.json(await roles.confirmLevel(slug(c), (await body(c, ConfirmLevelRequestSchema, 422)).level))))
    .post('/roles/:slug/themes/extract', (c) => respond(c, async () => c.json(await roles.extractThemes(slug(c)))))
    .put('/roles/:slug/themes', (c) => respond(c, async () => c.json(await roles.saveThemes(slug(c), await themesInput(c)))));
}
