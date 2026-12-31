import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DEFAULT_JOB_SETTINGS } from '@interview-prep/shared';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { useTempDir } from '../test-helpers.ts';
import { fixtureLines } from './fixtures/index.ts';
import { fakeSpawner, type FakeProcessScript } from './process/fakeProcess.ts';
import { AiJobSettingError, createAiRuntime, type AiRuntimeOptions } from './runtime.ts';
import { AiSettingsError } from './settings.ts';

const tempDir = useTempDir();
const Reply = z.object({ reply: z.string() });

async function runtime(options: Partial<AiRuntimeOptions> = {}) {
  const dir = await tempDir();
  return createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile: join(dir, 'ai.yaml'), workspaceRoot: dir, ...options });
}

async function realRuntime(...scripts: FakeProcessScript[]) {
  const fake = fakeSpawner(...scripts);
  const dir = await tempDir();
  const ai = await createAiRuntime({ env: {}, personalFile: join(dir, 'ai.yaml'), spawner: fake.spawner, workspaceRoot: dir });
  return { ai, ...fake };
}

describe('forJob', () => {
  it('runs a one-shot call with the job model and effort from the settings at call time', async () => {
    const ai = await runtime({ fakeScript: { complete: { 'grading/answer': { reply: 'graded' } } } });
    const request = { promptId: 'grading/answer', system: 'Grade.', prompt: 'My answer', schema: Reply };
    expect(await ai.forJob('grader').complete(request)).toEqual({ reply: 'graded' });
    await ai.saveJob('grader', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'xhigh' });
    await ai.forJob('grader').complete(request);
    expect(ai.fake!.calls.map((c) => [c.model, c.effort])).toEqual([['claude-opus-5-5', 'high'], ['claude-sonnet-5-5', 'xhigh']]);
  });

  it('routes every job to the fake provider in test mode, even one set to Gemini', async () => {
    const dir = await tempDir();
    const personalFile = join(dir, 'ai.yaml');
    await writeFile(personalFile, 'jobs:\n  interviewer: { provider: antigravity, model: gemini-helium, effort: low }\n');
    const { spawner, calls } = fakeSpawner({});
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile, spawner, fakeScript: { conversation: { 'interview/x': ['Hello there.'] } } });
    const conversation = ai.forJob('interviewer').openConversation({ promptId: 'interview/x', system: 'Interview.' });
    let text = '';
    for await (const piece of conversation.send('Hi')) text += piece;
    expect(text).toBe('Hello there.');
    expect(calls).toEqual([]);
    expect(ai.fake!.calls[0]).toMatchObject({ kind: 'conversation', model: 'gemini-helium' });
  });

  it('reports the provider, model and effort a job uses: the fake provider in test mode', async () => {
    const ai = await runtime();
    await ai.saveJob('interviewer', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'medium' });
    expect(await ai.forJob('interviewer').setting()).toEqual({ provider: 'fake', model: 'claude-sonnet-5-5', effort: 'medium' });
  });

  it('reports the configured provider outside test mode', async () => {
    const { ai } = await realRuntime();
    expect(await ai.forJob('interviewer').setting()).toEqual({ provider: 'claude', model: 'claude-opus-5-5', effort: 'low' });
  });

  it('uses the Claude CLI for a Claude job, with web tools only for research', async () => {
    const { ai, calls } = await realRuntime({ stdout: fixtureLines('claude-schema-ok.json') });
    await ai.forJob('research').complete({ promptId: 'system/test', system: 's', prompt: 'p', schema: Reply });
    expect(calls[0]!.argv[0]).toBe('claude');
    expect(calls[0]!.argv).toContain('WebSearch,WebFetch');
  });

  it('refuses to send on a conversation that was closed before its first message, without starting a process', async () => {
    const { ai, calls } = await realRuntime();
    const conversation = ai.forJob('interviewer').openConversation({ promptId: 'interview/x', system: 'Interview.' });
    await conversation.close();
    const drain = async () => { for await (const _ of conversation.send('Hello')) void _; };
    await expect(drain()).rejects.toThrow('closed');
    expect(calls).toHaveLength(0);
  });

  it('throws the provider failure as it is, without trying another provider', async () => {
    const { ai, calls } = await realRuntime({ stdout: fixtureLines('claude-rate-limit-rejected.ndjson') });
    await expect(ai.forJob('grader').complete({ promptId: 'system/test', system: 's', prompt: 'p', schema: Reply })).rejects.toMatchObject({ kind: 'usage_limit', source: 'claude' });
    expect(calls).toHaveLength(1);
  });
});

describe('view and refresh', () => {
  it('shows test mode, fake statuses, a ready row per job and the settings files', async () => {
    const ai = await runtime();
    const view = await ai.view();
    expect(view.testMode).toBe(true);
    expect(view.providers.map((p) => p.provider)).toEqual(['claude', 'antigravity']);
    expect(view.jobs.map((j) => j.status.state)).toEqual(Array(7).fill('ready'));
    expect(view.personalFile.endsWith('ai.yaml')).toBe(true);
    expect(view.claudeModels).toHaveLength(4);
  });

  it('checks the real CLIs once and again only on refresh', async () => {
    const { ai, calls } = await realRuntime({ notFound: true });
    const view = await ai.view();
    expect(view.testMode).toBe(false);
    expect(view.jobs[0]!.status.state).toBe('not_installed');
    const checks = calls.length;
    await ai.view();
    expect(calls).toHaveLength(checks);
    await ai.refresh();
    expect(calls.length).toBeGreaterThan(checks);
  });
});

describe('saveJob', () => {
  it('saves a setting and returns the new view', async () => {
    const ai = await runtime();
    const view = await ai.saveJob('interviewer', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' });
    expect(view.jobs[0]!.setting).toEqual({ provider: 'antigravity', model: 'gemini-helium', effort: 'low' });
    expect(view.jobs[1]!.setting).toEqual(DEFAULT_JOB_SETTINGS.coach);
  });

  it('refuses Gemini for research, naming the field', async () => {
    const ai = await runtime();
    await expect(ai.saveJob('research', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' })).rejects.toMatchObject({ field: 'provider' });
    await expect(ai.saveJob('research', { provider: 'antigravity', model: 'gemini-helium', effort: 'low' })).rejects.toBeInstanceOf(AiJobSettingError);
  });

  it('refuses to overwrite a personal file that is not valid YAML', async () => {
    const dir = await tempDir();
    const personalFile = join(dir, 'ai.yaml');
    await writeFile(personalFile, 'jobs: [\n');
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile });
    await expect(ai.saveJob('grader', DEFAULT_JOB_SETTINGS.grader)).rejects.toBeInstanceOf(AiSettingsError);
  });
});

describe('restoreDefaults (025)', () => {
  it('puts every job back to its default and returns the new view', async () => {
    const ai = await runtime();
    await ai.saveJob('grader', { provider: 'claude', model: 'claude-sonnet-5-5', effort: 'low' });
    const view = await ai.restoreDefaults();
    expect(view.jobs.map((j) => j.setting)).toEqual(view.jobs.map((j) => j.defaultSetting));
    expect(view.jobs[2]!.setting).toEqual(DEFAULT_JOB_SETTINGS.grader);
  });

  it('refuses a personal file that is not valid YAML', async () => {
    const dir = await tempDir();
    const personalFile = join(dir, 'ai.yaml');
    await writeFile(personalFile, 'jobs: [\n');
    const ai = await createAiRuntime({ env: { AI_PROVIDER: 'fake' }, personalFile });
    await expect(ai.restoreDefaults()).rejects.toBeInstanceOf(AiSettingsError);
  });
});

describe('test', () => {
  it('sends the connection check with the test prompt and reports how long it took', async () => {
    const ai = await runtime();
    const result = await ai.test('grader');
    expect(result).toMatchObject({ job: 'grader', ok: true, failure: null, message: 'Works.' });
    expect(result.durationMs).toBeGreaterThanOrEqual(0);
    expect(ai.fake!.calls[0]).toMatchObject({ promptId: 'system/test', prompt: 'Connection check.' });
  });

  it('reports a failure with its kind and plain message', async () => {
    const ai = await runtime({ fakeScript: { complete: { 'system/test': { fail: 'usage_limit' } } } });
    const result = await ai.test('coach');
    expect(result).toMatchObject({ job: 'coach', ok: false, failure: 'usage_limit', message: expect.stringContaining('usage limit') });
  });
});
