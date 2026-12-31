import { AiJobSchema, EffortSchema, JobSettingSchema, ProviderIdSchema } from '@interview-prep/shared';
import { type Context, Hono } from 'hono';
import { z } from 'zod';
import { AiJobSettingError, type AiRuntime, AiSettingsError } from '../ai/index.ts';
import { apiError } from '../errors.ts';

function jobOf(c: Context) {
  const parsed = AiJobSchema.safeParse(c.req.param('job'));
  return parsed.success ? parsed.data : undefined;
}

const unknownJob = (c: Context) => c.json(apiError('not_found', `There is no AI job "${c.req.param('job')}".`), 404);

const BodyShape = z.object({ provider: ProviderIdSchema, model: z.string(), effort: EffortSchema });

/** The body as a setting; a bad model id is a field error (422), anything else a bad request (400). */
async function settingOf(c: Context) {
  const json: unknown = await c.req.json().catch(() => undefined);
  if (!BodyShape.safeParse(json).success) return { error: 'shape' as const };
  const full = JobSettingSchema.safeParse(json);
  return full.success ? { setting: full.data } : { error: 'model' as const, message: full.error.issues[0]?.message ?? 'Invalid model.' };
}

/** Settings › AI, per job (specs/005-llm-providers/contracts/api.md). */
export function aiRoutes(ai: AiRuntime): Hono {
  return new Hono()
    .get('/settings/ai', async (c) => c.json(await ai.view()))
    .post('/settings/ai/refresh', async (c) => c.json(await ai.refresh()))
    .post('/settings/ai/restore-defaults', async (c) => {
      try {
        return c.json(await ai.restoreDefaults());
      } catch (error) {
        if (error instanceof AiSettingsError) return c.json(apiError('config_invalid', error.message), 409);
        throw error;
      }
    })
    .put('/settings/ai/jobs/:job', async (c) => {
      const job = jobOf(c);
      if (!job) return unknownJob(c);
      const body = await settingOf(c);
      if (body.error === 'shape') return c.json(apiError('invalid_request', 'Send a JSON body with provider, model and effort.'), 400);
      if (body.error === 'model') return c.json(apiError('validation_failed', body.message, 'model', [{ field: 'model', message: body.message }]), 422);
      try {
        return c.json(await ai.saveJob(job, body.setting));
      } catch (error) {
        if (error instanceof AiJobSettingError) return c.json(apiError('validation_failed', error.message, error.field, [{ field: error.field, message: error.message }]), 422);
        if (error instanceof AiSettingsError) return c.json(apiError('config_invalid', error.message), 409);
        throw error;
      }
    })
    .post('/settings/ai/jobs/:job/test', async (c) => {
      const job = jobOf(c);
      return job ? c.json(await ai.test(job)) : unknownJob(c);
    });
}
