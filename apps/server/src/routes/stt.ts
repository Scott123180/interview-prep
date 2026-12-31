import { MAX_RECORDING_BYTES, SttSettingsPatchSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import { apiError } from '../errors.ts';
import { isSttFailure, type SttRuntime, SttSettingsError } from '../stt/index.ts';

/** The raw audio body, or an error response (400 not audio or empty, 413 too large). */
export async function audioBody(c: Context): Promise<{ audio: Uint8Array } | { error: Response }> {
  // An audio content type also keeps other web pages out: it is not a CORS "simple" request.
  if (!(c.req.header('content-type') ?? '').trim().toLowerCase().startsWith('audio/')) return { error: c.json(apiError('invalid_request', 'Send the recording as audio.'), 400) };
  const declared = Number(c.req.header('content-length') ?? 0);
  if (declared > MAX_RECORDING_BYTES) return { error: c.json(apiError('too_large', 'Recordings are limited to 25 MB (about 10 minutes).'), 413) };
  const audio = new Uint8Array(await c.req.arrayBuffer());
  if (audio.length > MAX_RECORDING_BYTES) return { error: c.json(apiError('too_large', 'Recordings are limited to 25 MB (about 10 minutes).'), 413) };
  if (audio.length === 0) return { error: c.json(apiError('invalid_request', 'The recording is empty.'), 400) };
  return { audio };
}

/** A speech failure as 503 `stt_failed` with its plain message; anything else is rethrown. */
export function sttFailureResponse(c: Context, error: unknown): Response {
  if (isSttFailure(error)) {
    if (error.detail) console.warn(`Speech to text failed (${error.kind}): ${error.detail}`);
    return c.json(apiError('stt_failed', error.message), 503);
  }
  throw error;
}

const UNAVAILABLE = 'Speech to text is not configured in this app.';

/** Settings › Speech to text and the Settings microphone test (specs/016-voice-answers/contracts/api.md). */
export function sttRoutes(stt: SttRuntime | undefined): Hono {
  const app = new Hono();
  app.use('/settings/stt/*', async (c, next) => (stt ? next() : c.json(apiError('stt_failed', UNAVAILABLE), 503)));
  app.use('/settings/stt', async (c, next) => (stt ? next() : c.json(apiError('stt_failed', UNAVAILABLE), 503)));
  app.use('/stt/*', async (c, next) => (stt ? next() : c.json(apiError('stt_failed', UNAVAILABLE), 503)));
  return app
    .get('/settings/stt', async (c) => c.json(await stt!.view()))
    .put('/settings/stt', async (c) => {
      const parsed = SttSettingsPatchSchema.safeParse(await c.req.json().catch(() => undefined));
      if (!parsed.success) return c.json(apiError('invalid_request', 'Send any of model, device, startAtLaunch and keepAudio.'), 400);
      try {
        return c.json(await stt!.save(parsed.data));
      } catch (error) {
        if (error instanceof SttSettingsError) return c.json(apiError('config_invalid', error.message), 409);
        throw error;
      }
    })
    .post('/settings/stt/restore-defaults', async (c) => {
      try {
        return c.json(await stt!.restoreDefaults());
      } catch (error) {
        if (error instanceof SttSettingsError) return c.json(apiError('config_invalid', error.message), 409);
        throw error;
      }
    })
    .post('/settings/stt/restart', async (c) => c.json(await stt!.restart()))
    .post('/settings/stt/download', async (c) => c.json(await stt!.download()))
    .post('/stt/transcribe', async (c) => {
      const body = await audioBody(c);
      if ('error' in body) return body.error;
      try {
        return c.json(await stt!.transcribe(body.audio));
      } catch (error) {
        return sttFailureResponse(c, error);
      }
    });
}
