import { ConfirmRequestSchema, IMPORT_LIMITS, PasteRequestSchema, PreviewRequestSchema } from '@interview-prep/shared';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { apiError } from '../errors.ts';
import type { Importer } from '../questionImport/index.ts';
import { body, respond } from './handlers.ts';

/** Uploaded files are untrusted: bodies are bounded before they are read (research R2). */
const MAX_BODY_BYTES = 6_000_000;

const tooManyFiles = { key: 'files', max: IMPORT_LIMITS.maxFiles, message: 'Choose at most 200 files for one import.' };
const tooManyItems = { key: 'items', max: IMPORT_LIMITS.maxQuestions, message: 'One import takes at most 1,000 questions.' };

/** Import routes (specs/004-question-import/contracts/api.md). */
export function importRoutes(importer: Importer): Hono {
  const limit = bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json(apiError('too_large', 'These files are too large to import at once (6 MB at most). Import them in smaller groups.'), 413),
  });
  return new Hono()
    .post('/import/preview', limit, (c) => respond(c, async () => c.json(importer.preview(await body(c, PreviewRequestSchema, 400, tooManyFiles)))))
    .get('/import/paste', (c) => respond(c, async () => c.json(await importer.pasteInfo())))
    .post('/import/paste', limit, (c) => respond(c, async () => c.json(await importer.previewPasted((await body(c, PasteRequestSchema, 422)).text))))
    .post('/import', limit, (c) => respond(c, async () => c.json(await importer.confirm(await body(c, ConfirmRequestSchema, 400, tooManyItems)), 201)));
}
