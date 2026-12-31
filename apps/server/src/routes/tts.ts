import { DownloadVoiceRequestSchema, SpeakRequestSchema, TtsSettingsPatchSchema, type TtsView } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import { apiError } from '../errors.ts';
import { DownloadRunningError, isTtsFailure, type TtsRuntime, TtsSettingsError } from '../tts/index.ts';

const UNAVAILABLE = 'Voices are not configured in this app.';

/** A voice failure: bad text is the request's fault (400), anything else 503 `tts_failed`. */
function ttsFailureResponse(c: Context, error: unknown): Response {
  if (!isTtsFailure(error)) throw error;
  if (error.kind === 'bad_text') return c.json(apiError('invalid_request', error.message), 400);
  if (error.detail) console.warn(`Text to speech failed (${error.kind}): ${error.detail}`);
  return c.json(apiError('tts_failed', error.message), 503);
}

/** A settings write: an unreadable personal file is 409 `config_invalid`, a second download 409 `download_running`. */
async function settingsChange(c: Context, run: () => Promise<TtsView>): Promise<Response> {
  try {
    return c.json(await run());
  } catch (error) {
    if (error instanceof TtsSettingsError) return c.json(apiError('config_invalid', error.message), 409);
    if (error instanceof DownloadRunningError) return c.json(apiError('download_running', error.message), 409);
    throw error;
  }
}

const parse = async <T>(c: Context, schema: { safeParse(v: unknown): { success: true; data: T } | { success: false } }) => {
  const parsed = schema.safeParse(await c.req.json().catch(() => undefined));
  return parsed.success ? parsed.data : undefined;
};

/** Settings › Voices and speaking (specs/017-spoken-voice/contracts/api.md). */
export function ttsRoutes(tts: TtsRuntime | undefined): Hono {
  const app = new Hono();
  for (const path of ['/settings/tts', '/settings/tts/*', '/tts/*']) app.use(path, async (c, next) => (tts ? next() : c.json(apiError('tts_failed', UNAVAILABLE), 503)));
  return app
    .get('/settings/tts', async (c) => c.json(await tts!.view()))
    .put('/settings/tts', async (c) => {
      const patch = await parse(c, TtsSettingsPatchSchema);
      if (!patch) return c.json(apiError('invalid_request', 'Send voice settings: interviewerVoice, coachVoice, speed (0.7-1.3), voicesDir or startAtLaunch.'), 400);
      return settingsChange(c, () => tts!.save(patch));
    })
    .post('/settings/tts/restore-defaults', async (c) => settingsChange(c, () => tts!.restoreDefaults()))
    .post('/settings/tts/restart', async (c) => c.json(await tts!.restart()))
    .post('/settings/tts/download', async (c) => {
      const body = await parse(c, DownloadVoiceRequestSchema);
      if (!body) return c.json(apiError('invalid_request', 'Choose one of the offered voices.'), 400);
      return c.json(await tts!.download(body.voice));
    })
    .post('/tts/speak', async (c) => {
      const body = await parse(c, SpeakRequestSchema);
      if (!body) return c.json(apiError('invalid_request', 'Send text (up to 1000 characters) and a role: interviewer or coach.'), 400);
      try {
        const audio = await tts!.speak(body);
        return c.body(audio as Uint8Array<ArrayBuffer>, 200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' });
      } catch (error) {
        return ttsFailureResponse(c, error);
      }
    });
}
