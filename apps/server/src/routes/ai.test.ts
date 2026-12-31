import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { AiSettingsViewSchema, AiTestResultSchema, ApiErrorSchema } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { createAiRuntime, type FakeScript } from '../ai/index.ts';
import { createApp } from '../app.ts';
import { emptyContent, useTempDir } from '../test-helpers.ts';

const tempDir = useTempDir();

async function setup(fakeScript?: FakeScript) {
  const dir = await tempDir();
  const personalFile = join(dir, 'ai.yaml');
  const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile, ...(fakeScript ? { fakeScript } : {}) });
  const app = createApp({ env: {}, homeDir: dir, content: await emptyContent(), ai });
  const send = (path: string, method = 'GET', body?: unknown) =>
    app.request(`/api/settings/ai${path}`, body === undefined ? { method } : { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return { app, send, personalFile };
}

describe('GET /api/settings/ai', () => {
  it('returns the settings view', async () => {
    const { send, personalFile } = await setup();
    const response = await send('');
    expect(response.status).toBe(200);
    const view = AiSettingsViewSchema.parse(await response.json());
    expect(view).toMatchObject({ testMode: true, personalFile, configErrors: [] });
    expect(view.jobs).toHaveLength(7);
    expect(view.providers.map((p) => p.provider)).toEqual(['claude', 'antigravity']);
  });

  it('reports config errors naming file and field', async () => {
    const { send, personalFile } = await setup();
    await writeFile(personalFile, 'jobs:\n  grader: { effort: extreme }\n');
    const view = AiSettingsViewSchema.parse(await (await send('')).json());
    expect(view.configErrors).toEqual([expect.objectContaining({ file: personalFile, field: 'jobs.grader.effort' })]);
  });
});

describe('POST /api/settings/ai/restore-defaults (025)', () => {
  it('removes the job overrides and returns the view', async () => {
    const { send, personalFile } = await setup();
    await writeFile(personalFile, 'jobs:\n  grader: { model: claude-sonnet-5-5 }\n');
    const response = await send('/restore-defaults', 'POST');
    expect(response.status).toBe(200);
    const view = AiSettingsViewSchema.parse(await response.json());
    expect(view.jobs[2]!.setting.model).toBe('claude-opus-5-5');
    expect(await readFile(personalFile, 'utf8')).not.toContain('grader');
  });

  it('answers 409 config_invalid when the personal file is not valid YAML', async () => {
    const { send, personalFile } = await setup();
    await writeFile(personalFile, 'jobs: [\n');
    const response = await send('/restore-defaults', 'POST');
    expect(response.status).toBe(409);
    expect(ApiErrorSchema.parse(await response.json()).error.code).toBe('config_invalid');
  });
});

describe('POST /api/settings/ai/refresh', () => {
  it('re-checks and returns the view', async () => {
    const { send } = await setup();
    const response = await send('/refresh', 'POST');
    expect(response.status).toBe(200);
    expect(AiSettingsViewSchema.parse(await response.json()).providers).toHaveLength(2);
  });
});

describe('PUT /api/settings/ai/jobs/:job', () => {
  it('saves the job setting to the personal file and returns the view', async () => {
    const { send, personalFile } = await setup();
    const response = await send('/jobs/grader', 'PUT', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'high' });
    expect(response.status).toBe(200);
    expect(AiSettingsViewSchema.parse(await response.json()).jobs[2]!.setting.model).toBe('claude-sonnet-5-5');
    expect(await readFile(personalFile, 'utf8')).toContain('grader: { provider: claude, model: claude-sonnet-5-5, effort: high }');
  });

  it('answers 404 for an unknown job', async () => {
    const { send } = await setup();
    const response = await send('/jobs/poet', 'PUT', { provider: 'claude', model: 'claude-opus-5-5', effort: 'low' });
    expect(response.status).toBe(404);
  });

  it('answers 400 for a body that is not a setting', async () => {
    const { send } = await setup();
    expect((await send('/jobs/grader', 'PUT', { provider: 'claude' })).status).toBe(400);
  });

  it('answers 422 naming the field for Gemini on research and a bad model', async () => {
    const { send } = await setup();
    const research = await send('/jobs/research', 'PUT', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' });
    expect(research.status).toBe(422);
    expect(ApiErrorSchema.parse(await research.json()).error).toMatchObject({ code: 'validation_failed', fields: [{ field: 'provider', message: expect.stringContaining('web access') }] });
    const model = await send('/jobs/grader', 'PUT', { provider: 'claude', model: '--bare', effort: 'low' });
    expect(model.status).toBe(422);
    expect(ApiErrorSchema.parse(await model.json()).error.fields?.[0]?.field).toBe('model');
  });

  it('answers 409 when the personal file is not valid YAML, leaving it untouched', async () => {
    const { send, personalFile } = await setup();
    await writeFile(personalFile, 'jobs: [\n');
    const response = await send('/jobs/grader', 'PUT', { provider: 'claude', model: 'claude-opus-5-5', effort: 'high' });
    expect(response.status).toBe(409);
    expect(ApiErrorSchema.parse(await response.json()).error.code).toBe('config_invalid');
    expect(await readFile(personalFile, 'utf8')).toBe('jobs: [\n');
  });
});

describe('POST /api/settings/ai/jobs/:job/test', () => {
  it('returns the test result', async () => {
    const { send } = await setup();
    const result = AiTestResultSchema.parse(await (await send('/jobs/coach/test', 'POST')).json());
    expect(result).toMatchObject({ job: 'coach', ok: true, failure: null });
  });

  it('returns a failed test as a result, not an error', async () => {
    const { send } = await setup({ complete: { 'system/test': { fail: 'not_signed_in' } } });
    const response = await send('/jobs/grader/test', 'POST');
    expect(response.status).toBe(200);
    expect(AiTestResultSchema.parse(await response.json())).toMatchObject({ ok: false, failure: 'not_signed_in' });
  });

  it('answers 404 for an unknown job', async () => {
    const { send } = await setup();
    expect((await send('/jobs/poet/test', 'POST')).status).toBe(404);
  });
});
